import { handler, ok } from "@/lib/api";
import { listDatasets } from "@/lib/repo";

export const dynamic = "force-dynamic";

/** GET /api/datasets — list all datasets (newest first). */
export const GET = handler(async () => {
  const datasets = await listDatasets();
  return ok({ datasets });
});
