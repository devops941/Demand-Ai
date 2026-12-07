/**
 * Seed script: inserts a synthetic promotion-aware dataset into MongoDB so
 * the app is demo-ready out of the box.
 *
 * Run with:  npm run seed
 * (uses Node's --env-file to load .env.local)
 */
import { generateSampleRecords } from "../lib/sampleData";
import { validateDataset } from "../lib/validation";
import { insertDataset, listDatasets, deleteDataset } from "../lib/repo";
import { Dataset } from "../lib/types";

async function main() {
  const records = generateSampleRecords();

  // Round-trip through validation to produce a proper ValidationSummary.
  const rows = records.map((r) => ({
    date: r.date,
    product: r.product,
    sales: String(r.sales),
    price: String(r.price),
    promotion: String(r.promotion),
    holiday: String(r.holiday),
  }));
  const headers = ["date", "product", "sales", "price", "promotion", "holiday"];
  const { records: clean, summary } = validateDataset(rows, headers);

  const name = "Sample Retail Demand (synthetic)";

  // Remove any prior copy of the sample dataset to keep seeding idempotent.
  const existing = await listDatasets();
  for (const d of existing) {
    if (d.name === name && d._id) {
      await deleteDataset(d._id);
      console.log(`Removed existing sample dataset ${d._id}`);
    }
  }

  const products = Array.from(new Set(clean.map((r) => r.product))).sort();
  const dates = clean.map((r) => r.date).sort();

  const dataset: Omit<Dataset, "_id"> = {
    name,
    uploadedAt: new Date().toISOString(),
    rowCount: clean.length,
    products,
    dateRange: { start: dates[0], end: dates[dates.length - 1] },
    columns: headers,
    status: "ready",
    validation: summary,
  };

  const id = await insertDataset(dataset, clean);
  console.log(
    `Seeded "${name}" → id=${id}, ${clean.length} rows, ${products.length} products.`
  );
  console.log(`Products: ${products.join(", ")}`);
  process.exit(0);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
