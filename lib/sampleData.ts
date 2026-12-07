import { SalesRecord } from "./types";

/**
 * Deterministic synthetic retail dataset generator.
 *
 * Produces promotion-aware daily sales with trend, weekly + yearly
 * seasonality, price-driven demand, promotion uplift, holiday spikes and
 * noise — realistic enough to exercise every model meaningfully. A seeded
 * PRNG keeps output reproducible (no Math.random).
 */

// Mulberry32 — small deterministic PRNG.
function makeRng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface ProductSpec {
  name: string;
  base: number; // baseline daily units
  basePrice: number;
  priceElasticity: number; // units lost per +1 price (demand sensitivity)
  promoBoost: number; // multiplicative uplift when on promotion
  weekendBoost: number; // multiplicative uplift on Sat/Sun
  seed: number;
}

const PRODUCTS: ProductSpec[] = [
  { name: "Cola 500ml", base: 120, basePrice: 1.5, priceElasticity: 40, promoBoost: 1.9, weekendBoost: 1.25, seed: 11 },
  { name: "Potato Chips", base: 80, basePrice: 2.2, priceElasticity: 22, promoBoost: 2.3, weekendBoost: 1.35, seed: 23 },
  { name: "Whole Milk 1L", base: 150, basePrice: 1.1, priceElasticity: 15, promoBoost: 1.4, weekendBoost: 1.1, seed: 37 },
  { name: "Frozen Pizza", base: 45, basePrice: 5.5, priceElasticity: 6, promoBoost: 2.6, weekendBoost: 1.5, seed: 59 },
];

// Fixed holiday dates (month-day) that boost demand.
const HOLIDAYS = new Set([
  "01-01", "02-14", "07-04", "11-26", "12-24", "12-25", "12-31",
]);

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/**
 * Generate ~`days` of daily records per product starting from `startDate`.
 * Default: 2 years ending at a fixed reference date (deterministic).
 */
export function generateSampleRecords(
  startDate = "2023-01-01",
  days = 730
): SalesRecord[] {
  const records: SalesRecord[] = [];
  const start = new Date(startDate + "T00:00:00Z");

  for (const spec of PRODUCTS) {
    const rng = makeRng(spec.seed);
    // Promotion schedule: blocks of 5-9 days every ~3-5 weeks.
    const promoDays = new Set<number>();
    let day = Math.floor(rng() * 20) + 7;
    while (day < days) {
      const len = 5 + Math.floor(rng() * 5);
      for (let k = 0; k < len && day + k < days; k++) promoDays.add(day + k);
      day += len + 14 + Math.floor(rng() * 14);
    }

    for (let i = 0; i < days; i++) {
      const date = new Date(start);
      date.setUTCDate(date.getUTCDate() + i);
      const dow = date.getUTCDay();
      const mmdd = isoDate(date).slice(5);
      const holiday = HOLIDAYS.has(mmdd) ? 1 : 0;
      const promotion = promoDays.has(i) ? 1 : 0;

      // Price: discounted during promotions, slight random drift otherwise.
      const drift = (rng() - 0.5) * 0.1 * spec.basePrice;
      let price = spec.basePrice + drift;
      if (promotion) price = spec.basePrice * (0.7 + rng() * 0.1);
      price = Math.max(0.3, round(price, 2));

      // Demand model.
      const trend = 1 + (i / days) * 0.15; // gentle +15% growth over window
      const yearly =
        1 + 0.15 * Math.sin((2 * Math.PI * i) / 365.25 - Math.PI / 2);
      const weekend = dow === 0 || dow === 6 ? spec.weekendBoost : 1;
      const priceEffect = (spec.basePrice - price) * spec.priceElasticity;
      const noise = 1 + (rng() - 0.5) * 0.18;

      let units =
        (spec.base * trend * yearly * weekend + priceEffect) * noise;
      if (promotion) units *= spec.promoBoost;
      if (holiday) units *= 1.6;
      units = Math.max(0, Math.round(units));

      records.push({
        date: isoDate(date),
        product: spec.name,
        sales: units,
        price,
        promotion,
        holiday,
      });
    }
  }
  return records;
}

/** Serialize sample records to a CSV string (for the upload demo button). */
export function sampleCsv(records?: SalesRecord[]): string {
  const rows = records ?? generateSampleRecords();
  const header = "date,product,sales,price,promotion,holiday";
  const body = rows
    .map(
      (r) =>
        `${r.date},${r.product},${r.sales},${r.price},${r.promotion},${r.holiday}`
    )
    .join("\n");
  return `${header}\n${body}`;
}

function round(x: number, dp = 2): number {
  const f = Math.pow(10, dp);
  return Math.round(x * f) / f;
}
