import { handler, ok, fail } from "@/lib/api";
import { getDataset, getRecords } from "@/lib/repo";
import { engineerFeatures, sortByDate } from "@/lib/forecast";

export const dynamic = "force-dynamic";

/**
 * GET /api/datasets/[id]/features?product=NAME
 * Returns engineered feature rows for one product (lag, rolling mean,
 * calendar and price-change features). If no product is supplied, uses the
 * first product in the dataset.
 */
export const GET = handler(
  async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const { id } = await ctx.params;
    const dataset = await getDataset(id);
    if (!dataset) return fail("Dataset not found", 404);

    const url = new URL(req.url);
    const product = url.searchParams.get("product") || dataset.products[0];
    if (!product) return fail("Dataset has no products.", 400);

    const records = await getRecords(id, product);
    if (records.length === 0) return fail("No records for product.", 404);

    const features = engineerFeatures(sortByDate(records));
    return ok({ product, products: dataset.products, features });
  }
);
