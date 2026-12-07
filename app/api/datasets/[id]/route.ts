import { handler, ok, fail } from "@/lib/api";
import { deleteDataset, getDataset, getRecords } from "@/lib/repo";

export const dynamic = "force-dynamic";

/** GET /api/datasets/[id] — dataset metadata plus its sales records. */
export const GET = handler(
  async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const { id } = await ctx.params;
    const dataset = await getDataset(id);
    if (!dataset) return fail("Dataset not found", 404);
    const records = await getRecords(id);
    return ok({ dataset, records });
  }
);

/** DELETE /api/datasets/[id] — remove dataset, its records and forecasts. */
export const DELETE = handler(
  async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const { id } = await ctx.params;
    const deleted = await deleteDataset(id);
    if (!deleted) return fail("Dataset not found", 404);
    return ok({ ok: true });
  }
);
