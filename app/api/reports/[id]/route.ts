import { handler, ok, fail } from "@/lib/api";
import { getDataset, getRecords, listForecasts } from "@/lib/repo";
import { Forecast, SalesRecord } from "@/lib/types";

export const dynamic = "force-dynamic";

export interface ProductSummary {
  product: string;
  records: number;
  totalSales: number;
  avgSales: number;
  avgPrice: number;
  promoDays: number;
  holidayDays: number;
  /** % uplift in avg sales on promo days vs non-promo days. */
  promoLiftPct: number | null;
}

export interface DatasetReport {
  generatedAt: string;
  productSummaries: ProductSummary[];
  bestByProduct: Record<
    string,
    { modelType: string; mape: number; rmse: number; r2: number }
  >;
  overall: {
    totalRecords: number;
    totalSales: number;
    productCount: number;
    avgBestMape: number | null;
  };
}

function summarizeProduct(
  product: string,
  rows: SalesRecord[]
): ProductSummary {
  const n = rows.length;
  const totalSales = rows.reduce((s, r) => s + r.sales, 0);
  const avgPrice = rows.reduce((s, r) => s + r.price, 0) / (n || 1);

  const promo = rows.filter((r) => r.promotion === 1);
  const noPromo = rows.filter((r) => r.promotion !== 1);
  const avgPromo =
    promo.length > 0
      ? promo.reduce((s, r) => s + r.sales, 0) / promo.length
      : null;
  const avgNoPromo =
    noPromo.length > 0
      ? noPromo.reduce((s, r) => s + r.sales, 0) / noPromo.length
      : null;
  const promoLiftPct =
    avgPromo != null && avgNoPromo != null && avgNoPromo !== 0
      ? round(((avgPromo - avgNoPromo) / avgNoPromo) * 100)
      : null;

  return {
    product,
    records: n,
    totalSales: round(totalSales),
    avgSales: round(totalSales / (n || 1)),
    avgPrice: round(avgPrice),
    promoDays: promo.length,
    holidayDays: rows.filter((r) => r.holiday === 1).length,
    promoLiftPct,
  };
}

/**
 * GET /api/reports/[id] — aggregated report for a dataset: per-product
 * summary stats, promotion lift, and the best saved model per product.
 */
export const GET = handler(
  async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const { id } = await ctx.params;
    const dataset = await getDataset(id);
    if (!dataset) return fail("Dataset not found", 404);

    const records = await getRecords(id);
    const forecasts = await listForecasts(id);

    const byProduct = new Map<string, SalesRecord[]>();
    for (const r of records) {
      const arr = byProduct.get(r.product) ?? [];
      arr.push(r);
      byProduct.set(r.product, arr);
    }

    const productSummaries = Array.from(byProduct.entries())
      .map(([p, rows]) => summarizeProduct(p, rows))
      .sort((a, b) => b.totalSales - a.totalSales);

    // Best (lowest MAPE) saved forecast per product.
    const bestByProduct: DatasetReport["bestByProduct"] = {};
    for (const f of forecasts as Forecast[]) {
      const cur = bestByProduct[f.product];
      if (!cur || f.metrics.mape < cur.mape) {
        bestByProduct[f.product] = {
          modelType: f.modelType,
          mape: f.metrics.mape,
          rmse: f.metrics.rmse,
          r2: f.metrics.r2,
        };
      }
    }

    const bestMapes = Object.values(bestByProduct).map((b) => b.mape);
    const avgBestMape =
      bestMapes.length > 0
        ? round(bestMapes.reduce((s, x) => s + x, 0) / bestMapes.length)
        : null;

    const report: DatasetReport = {
      generatedAt: new Date().toISOString(),
      productSummaries,
      bestByProduct,
      overall: {
        totalRecords: records.length,
        totalSales: round(records.reduce((s, r) => s + r.sales, 0)),
        productCount: byProduct.size,
        avgBestMape,
      },
    };

    return ok({ dataset, report, forecasts });
  }
);

function round(x: number, dp = 2): number {
  const f = Math.pow(10, dp);
  return Math.round(x * f) / f;
}
