import {
  REQUIRED_COLUMNS,
  SalesRecord,
  ValidationIssue,
  ValidationSummary,
} from "./types";

const MAX_ISSUE_SAMPLE = 200;

/** Parse a flag-like value into 0/1. Accepts 1/0, true/false, yes/no. */
function parseFlag(raw: string): number | null {
  const v = raw.trim().toLowerCase();
  if (["1", "true", "yes", "y"].includes(v)) return 1;
  if (["0", "false", "no", "n", ""].includes(v)) return 0;
  const n = Number(v);
  if (n === 1) return 1;
  if (n === 0) return 0;
  return null;
}

function parseNumber(raw: string): number | null {
  if (raw == null) return null;
  const v = raw.trim();
  if (v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/** Normalise a date string to ISO YYYY-MM-DD, or null if unparseable. */
function parseDate(raw: string): string | null {
  const v = (raw || "").trim();
  if (!v) return null;
  // Accept YYYY-MM-DD, YYYY/MM/DD, MM/DD/YYYY, DD-MM-YYYY (best effort).
  const iso = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/;
  const m = v.match(iso);
  let y: number, mo: number, d: number;
  if (m) {
    y = +m[1];
    mo = +m[2];
    d = +m[3];
  } else {
    const t = Date.parse(v);
    if (Number.isNaN(t)) return null;
    const dt = new Date(t);
    y = dt.getUTCFullYear();
    mo = dt.getUTCMonth() + 1;
    d = dt.getUTCDate();
  }
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  const pad = (x: number) => String(x).padStart(2, "0");
  return `${y}-${pad(mo)}-${pad(d)}`;
}

export interface ValidationResult {
  records: SalesRecord[];
  summary: ValidationSummary;
}

/**
 * Validate and normalise parsed CSV rows into clean SalesRecords.
 * - Checks required columns exist.
 * - Coerces/validates each cell, collecting issues.
 * - Drops exact duplicate (date, product) rows, keeping the first.
 * Rows with any error are excluded from the returned records.
 */
export function validateDataset(
  rows: Record<string, string>[],
  headers: string[]
): ValidationResult {
  const issues: ValidationIssue[] = [];
  const addIssue = (i: ValidationIssue) => {
    if (issues.length < MAX_ISSUE_SAMPLE) issues.push(i);
  };

  const normalizedHeaders = headers.map((h) => h.trim().toLowerCase());

  // File-level: required columns present?
  const missingCols = REQUIRED_COLUMNS.filter(
    (c) => !normalizedHeaders.includes(c)
  );
  for (const col of missingCols) {
    addIssue({
      row: 0,
      column: col,
      code: "missing_column",
      message: `Required column "${col}" is missing from the file.`,
      severity: "error",
    });
  }

  let errorCount = missingCols.length;
  let warningCount = 0;

  if (missingCols.length > 0) {
    return {
      records: [],
      summary: {
        totalRows: rows.length,
        validRows: 0,
        errorCount,
        warningCount,
        duplicatesRemoved: 0,
        issues,
      },
    };
  }

  const records: SalesRecord[] = [];
  const seen = new Set<string>();
  let duplicatesRemoved = 0;

  rows.forEach((raw, idx) => {
    const rowNum = idx + 1;
    let rowHasError = false;

    const get = (col: string) => {
      // headers may have different casing; find matching original key
      const key = Object.keys(raw).find(
        (k) => k.trim().toLowerCase() === col
      );
      return key != null ? raw[key] : "";
    };

    const dateRaw = get("date");
    const productRaw = (get("product") || "").trim();
    const salesRaw = get("sales");
    const priceRaw = get("price");
    const promoRaw = get("promotion");
    const holidayRaw = get("holiday");

    const date = parseDate(dateRaw);
    if (!date) {
      addIssue({
        row: rowNum,
        column: "date",
        code: dateRaw?.trim() ? "invalid_date" : "missing_value",
        message: `Invalid or missing date: "${dateRaw}".`,
        severity: "error",
      });
      rowHasError = true;
    }

    if (!productRaw) {
      addIssue({
        row: rowNum,
        column: "product",
        code: "missing_value",
        message: "Product name is missing.",
        severity: "error",
      });
      rowHasError = true;
    }

    const sales = parseNumber(salesRaw);
    if (sales == null) {
      addIssue({
        row: rowNum,
        column: "sales",
        code: salesRaw?.trim() ? "invalid_number" : "missing_value",
        message: `Sales must be a number: "${salesRaw}".`,
        severity: "error",
      });
      rowHasError = true;
    } else if (sales < 0) {
      addIssue({
        row: rowNum,
        column: "sales",
        code: "negative_value",
        message: `Negative sales value (${sales}) is not allowed.`,
        severity: "error",
      });
      rowHasError = true;
    }

    const price = parseNumber(priceRaw);
    if (price == null) {
      addIssue({
        row: rowNum,
        column: "price",
        code: priceRaw?.trim() ? "invalid_number" : "missing_value",
        message: `Price must be a number: "${priceRaw}".`,
        severity: "error",
      });
      rowHasError = true;
    } else if (price < 0) {
      addIssue({
        row: rowNum,
        column: "price",
        code: "negative_value",
        message: `Negative price value (${price}) is not allowed.`,
        severity: "warning",
      });
      warningCount++;
    }

    const promotion = parseFlag(promoRaw);
    if (promotion == null) {
      addIssue({
        row: rowNum,
        column: "promotion",
        code: "invalid_flag",
        message: `Promotion must be 0/1 (or true/false): "${promoRaw}".`,
        severity: "error",
      });
      rowHasError = true;
    }

    const holiday = parseFlag(holidayRaw);
    if (holiday == null) {
      addIssue({
        row: rowNum,
        column: "holiday",
        code: "invalid_flag",
        message: `Holiday must be 0/1 (or true/false): "${holidayRaw}".`,
        severity: "error",
      });
      rowHasError = true;
    }

    if (rowHasError) {
      errorCount++;
      return;
    }

    const dedupeKey = `${date}|${productRaw}`;
    if (seen.has(dedupeKey)) {
      duplicatesRemoved++;
      addIssue({
        row: rowNum,
        column: "date",
        code: "duplicate_row",
        message: `Duplicate (date, product) = (${date}, ${productRaw}) removed.`,
        severity: "warning",
      });
      warningCount++;
      return;
    }
    seen.add(dedupeKey);

    records.push({
      date: date as string,
      product: productRaw,
      sales: sales as number,
      price: price as number,
      promotion: promotion as number,
      holiday: holiday as number,
    });
  });

  return {
    records,
    summary: {
      totalRows: rows.length,
      validRows: records.length,
      errorCount,
      warningCount,
      duplicatesRemoved,
      issues,
    },
  };
}
