import Papa from "papaparse";
import { handler, ok, fail } from "@/lib/api";
import { validateDataset } from "@/lib/validation";
import { insertDataset } from "@/lib/repo";
import { Dataset } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

interface UploadBody {
  name?: string;
  csv?: string;
  /** If true, only validate and return the summary without persisting. */
  preview?: boolean;
}

/**
 * POST /api/datasets/upload
 * Body: { name, csv, preview? }
 * Parses CSV text, validates it, and (unless preview) stores the dataset
 * plus its clean records. Returns { summary } for previews, or
 * { dataset, summary } once persisted.
 */
export const POST = handler(async (req: Request) => {
  const body = (await req.json()) as UploadBody;
  const csv = (body.csv || "").trim();
  if (!csv) return fail("No CSV content provided.");

  const parsed = Papa.parse<Record<string, string>>(csv, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (h) => h.trim(),
  });

  if (parsed.errors.length > 0 && parsed.data.length === 0) {
    return fail("Could not parse CSV file.", 400, parsed.errors.slice(0, 5));
  }

  const headers = parsed.meta.fields ?? [];
  const { records, summary } = validateDataset(parsed.data, headers);

  if (body.preview) {
    return ok({ summary });
  }

  if (summary.errorCount > 0 && records.length === 0) {
    return fail(
      "Dataset has validation errors and no valid rows to store.",
      422,
      summary
    );
  }

  const products = Array.from(new Set(records.map((r) => r.product))).sort();
  const dates = records.map((r) => r.date).sort();
  const name =
    (body.name || "").trim() ||
    `Dataset ${new Date().toISOString().slice(0, 10)}`;

  const dataset: Omit<Dataset, "_id"> = {
    name,
    uploadedAt: new Date().toISOString(),
    rowCount: records.length,
    products,
    dateRange: {
      start: dates[0] ?? "",
      end: dates[dates.length - 1] ?? "",
    },
    columns: headers,
    status: records.length > 0 ? "ready" : "invalid",
    validation: summary,
  };

  const id = await insertDataset(dataset, records);
  return ok({ dataset: { _id: id, ...dataset }, summary });
});
