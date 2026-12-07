import { handler, ok } from "@/lib/api";
import { listForecasts } from "@/lib/repo";

export const dynamic = "force-dynamic";

/**
 * GET /api/forecasts?datasetId=ID
 * Lists saved forecasts, optionally filtered by dataset (newest first).
 */
export const GET = handler(async (req: Request) => {
  const url = new URL(req.url);
  const datasetId = url.searchParams.get("datasetId") || undefined;
  const forecasts = await listForecasts(datasetId);
  return ok({ forecasts });
});
