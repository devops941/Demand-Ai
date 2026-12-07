import { handler, ok, fail } from "@/lib/api";
import { getDataset, getRecords, insertForecast } from "@/lib/repo";
import { runForecast } from "@/lib/forecast";
import { ModelType, MODEL_LABELS } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

interface ForecastBody {
  datasetId?: string;
  product?: string;
  modelType?: ModelType;
  horizon?: number;
  testFraction?: number;
  save?: boolean; // default true
}

/**
 * POST /api/forecast
 * Body: { datasetId, product, modelType, horizon?, testFraction?, save? }
 * Runs the selected model (backtest + future projection) and, by default,
 * persists the result to the forecasts collection.
 */
export const POST = handler(async (req: Request) => {
  const body = (await req.json()) as ForecastBody;
  const { datasetId, product } = body;

  if (!datasetId || !product) {
    return fail("datasetId and product are required.");
  }
  const modelType = body.modelType ?? "linear_regression";
  if (!(modelType in MODEL_LABELS)) {
    return fail(`Unknown modelType "${modelType}".`);
  }
  const horizon = clamp(body.horizon ?? 14, 1, 90);
  const testFraction = clamp(body.testFraction ?? 0.2, 0.05, 0.5);

  const dataset = await getDataset(datasetId);
  if (!dataset) return fail("Dataset not found", 404);

  const records = await getRecords(datasetId, product);
  if (records.length < 10) {
    return fail(
      `Need at least 10 records for "${product}" to forecast (found ${records.length}).`,
      400
    );
  }

  const forecast = runForecast({
    records,
    datasetId,
    datasetName: dataset.name,
    product,
    modelType,
    horizon,
    testFraction,
  });

  const save = body.save !== false;
  const saved = save ? await insertForecast(forecast) : forecast;
  return ok({ forecast: saved });
});

function clamp(x: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, x));
}
