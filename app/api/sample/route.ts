import { handler, ok } from "@/lib/api";
import { sampleCsv } from "@/lib/sampleData";

export const dynamic = "force-dynamic";

/**
 * GET /api/sample — returns a ready-to-upload synthetic CSV string so users
 * can try the full pipeline without their own data.
 */
export const GET = handler(async () => {
  const csv = sampleCsv();
  return ok({ csv, filename: "sample_retail_demand.csv" });
});
