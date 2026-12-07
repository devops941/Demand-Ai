import { handler, ok, fail } from "@/lib/api";
import { deleteForecast } from "@/lib/repo";

export const dynamic = "force-dynamic";

/** DELETE /api/forecasts/[id] — remove a saved forecast. */
export const DELETE = handler(
  async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const { id } = await ctx.params;
    const deleted = await deleteForecast(id);
    if (!deleted) return fail("Forecast not found", 404);
    return ok({ ok: true });
  }
);
