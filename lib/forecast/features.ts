import { FeatureRow, SalesRecord } from "../types";

/** Sort records chronologically (ascending by date). */
export function sortByDate(records: SalesRecord[]): SalesRecord[] {
  return [...records].sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Build engineered features from a chronologically-ordered series of one
 * product's records. Produces lag, rolling-mean, calendar and price-change
 * features used by the promotion-aware linear model and the Feature
 * Engineering explorer.
 */
export function engineerFeatures(sorted: SalesRecord[]): FeatureRow[] {
  const rows: FeatureRow[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const r = sorted[i];
    const d = new Date(r.date + "T00:00:00Z");

    const lag7 = i >= 7 ? sorted[i - 7].sales : null;

    let rollingMean7: number | null = null;
    if (i >= 7) {
      let sum = 0;
      for (let k = i - 7; k < i; k++) sum += sorted[k].sales;
      rollingMean7 = sum / 7;
    }

    let priceChangePct: number | null = null;
    if (i >= 1) {
      const prev = sorted[i - 1].price;
      priceChangePct = prev !== 0 ? ((r.price - prev) / prev) * 100 : 0;
    }

    rows.push({
      date: r.date,
      sales: r.sales,
      price: r.price,
      promotion: r.promotion,
      holiday: r.holiday,
      trend: i,
      dayOfWeek: d.getUTCDay(),
      month: d.getUTCMonth() + 1,
      lag7,
      rollingMean7,
      priceChangePct,
    });
  }
  return rows;
}

/**
 * Convert a FeatureRow into a numeric design-matrix row for linear
 * regression. Includes an intercept, trend, price, promotion, holiday,
 * lag7, rolling mean, and one-hot month (Feb..Dec) + day-of-week (Mon..Sat)
 * dummies. The returned names array (same order) documents each column.
 */
export function designRow(f: FeatureRow): { values: number[]; names: string[] } {
  const values: number[] = [];
  const names: string[] = [];

  values.push(1);
  names.push("intercept");

  values.push(f.trend);
  names.push("trend");

  values.push(f.price);
  names.push("price");

  values.push(f.promotion);
  names.push("promotion");

  values.push(f.holiday);
  names.push("holiday");

  // lag7 / rollingMean7 may be null for the first 7 rows — fall back to
  // current sales-neutral 0 contribution handled by caller filtering.
  values.push(f.lag7 ?? 0);
  names.push("lag7");

  values.push(f.rollingMean7 ?? 0);
  names.push("rollingMean7");

  // Month dummies (Feb..Dec); January is the reference category.
  for (let m = 2; m <= 12; m++) {
    values.push(f.month === m ? 1 : 0);
    names.push(`month_${m}`);
  }

  // Day-of-week dummies (Mon..Sat); Sunday (0) is the reference.
  for (let dow = 1; dow <= 6; dow++) {
    values.push(f.dayOfWeek === dow ? 1 : 0);
    names.push(`dow_${dow}`);
  }

  return { values, names };
}
