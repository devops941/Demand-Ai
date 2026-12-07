"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  ZAxis,
} from "recharts";

import {
  Card,
  CardHeader,
  StatCard,
  Badge,
  Spinner,
  EmptyState,
  PageHeader,
} from "@/components/ui";
import { DatasetPicker, ProductPicker } from "@/components/Pickers";
import { apiGet, fmt } from "@/lib/client";
import type { Dataset, SalesRecord } from "@/lib/types";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface DatasetDetailResponse {
  dataset: Dataset;
  records: SalesRecord[];
}

type TimeRange = "all" | "90" | "180";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function subDays(dateStr: string, days: number): string {
  const d = new Date(dateStr);
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

function computeStats(records: SalesRecord[]) {
  if (records.length === 0) return null;
  const totalSales = records.reduce((s, r) => s + r.sales, 0);
  const avgSales = totalSales / records.length;
  const avgPrice = records.reduce((s, r) => s + r.price, 0) / records.length;
  const promoDays = records.filter((r) => r.promotion === 1).length;
  const holidayDays = records.filter((r) => r.holiday === 1).length;
  const start = records[0].date;
  const end = records[records.length - 1].date;
  return { totalSales, avgSales, avgPrice, promoDays, holidayDays, start, end };
}

function computePromoImpact(records: SalesRecord[]) {
  const promoRecs = records.filter((r) => r.promotion === 1);
  const nonPromoRecs = records.filter((r) => r.promotion === 0);
  const promoAvg =
    promoRecs.length > 0
      ? promoRecs.reduce((s, r) => s + r.sales, 0) / promoRecs.length
      : 0;
  const nonPromoAvg =
    nonPromoRecs.length > 0
      ? nonPromoRecs.reduce((s, r) => s + r.sales, 0) / nonPromoRecs.length
      : 0;
  const uplift =
    nonPromoAvg > 0 ? ((promoAvg - nonPromoAvg) / nonPromoAvg) * 100 : 0;
  return { promoAvg, nonPromoAvg, uplift, promoCount: promoRecs.length, nonPromoCount: nonPromoRecs.length };
}

// Thin the series to weekly averages to keep chart performant at 700+ points
function resampleWeekly(
  records: SalesRecord[]
): Array<{ date: string; sales: number; price: number; promotion: number; holiday: number }> {
  if (records.length === 0) return [];
  const buckets = new Map<string, { sales: number[]; price: number[]; promotion: number; holiday: number }>();
  for (const r of records) {
    const d = new Date(r.date);
    // Week key: year + ISO week approximation (every 7 days from first record)
    const refDate = new Date(records[0].date);
    const diff = Math.floor((d.getTime() - refDate.getTime()) / (7 * 86400000));
    // key: start-of-week date string
    const weekStart = new Date(refDate);
    weekStart.setDate(refDate.getDate() + diff * 7);
    const key = weekStart.toISOString().slice(0, 10);
    if (!buckets.has(key)) buckets.set(key, { sales: [], price: [], promotion: 0, holiday: 0 });
    const b = buckets.get(key)!;
    b.sales.push(r.sales);
    b.price.push(r.price);
    if (r.promotion === 1) b.promotion = 1;
    if (r.holiday === 1) b.holiday = 1;
  }
  return Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, b]) => ({
      date,
      sales: b.sales.reduce((s, v) => s + v, 0) / b.sales.length,
      price: b.price.reduce((s, v) => s + v, 0) / b.price.length,
      promotion: b.promotion,
      holiday: b.holiday,
    }));
}

// ---------------------------------------------------------------------------
// Custom tooltip for the main chart
// ---------------------------------------------------------------------------

interface TooltipPayloadEntry {
  dataKey: string;
  value: number;
  name: string;
  color: string;
}

function MainChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipPayloadEntry[];
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg">
      <p className="mb-1 font-semibold text-slate-700">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} style={{ color: p.color }}>
          {p.name}: {p.dataKey === "price" ? `$${fmt.num(p.value, 2)}` : fmt.num(p.value, 1)}
        </p>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Page component
// ---------------------------------------------------------------------------

export default function ExplorePage() {
  const [dataset, setDataset] = useState<Dataset | null>(null);
  const [allRecords, setAllRecords] = useState<SalesRecord[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [timeRange, setTimeRange] = useState<TimeRange>("all");
  const [showWeekly, setShowWeekly] = useState(false);

  // Fetch records when dataset changes
  useEffect(() => {
    if (!dataset?._id) {
      setAllRecords([]);
      setSelectedProduct("");
      return;
    }
    setLoading(true);
    setError(null);
    apiGet<DatasetDetailResponse>(`/api/datasets/${dataset._id}`)
      .then(({ records }) => {
        setAllRecords(records);
        // Default to first product
        if (dataset.products.length > 0) {
          setSelectedProduct(dataset.products[0]);
        }
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [dataset?._id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Filter records to selected product (sorted asc by date)
  const productRecords = useMemo<SalesRecord[]>(() => {
    if (!selectedProduct) return [];
    return allRecords
      .filter((r) => r.product === selectedProduct)
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [allRecords, selectedProduct]);

  // Apply time range slice (always from the tail / most-recent end)
  const rangedRecords = useMemo<SalesRecord[]>(() => {
    if (productRecords.length === 0 || timeRange === "all") return productRecords;
    const lastDate = productRecords[productRecords.length - 1].date;
    const cutoff = subDays(lastDate, Number(timeRange));
    return productRecords.filter((r) => r.date >= cutoff);
  }, [productRecords, timeRange]);

  // Chart data: optionally resampled to weekly
  const chartData = useMemo(() => {
    return showWeekly ? resampleWeekly(rangedRecords) : rangedRecords;
  }, [rangedRecords, showWeekly]);

  // Scatter overlay points for promo/holiday markers (on main line data coords)
  const promoPoints = useMemo(
    () => chartData.filter((r) => r.promotion === 1).map((r) => ({ date: r.date, sales: r.sales })),
    [chartData]
  );
  const holidayPoints = useMemo(
    () => chartData.filter((r) => r.holiday === 1).map((r) => ({ date: r.date, sales: r.sales })),
    [chartData]
  );

  // Summary stats
  const stats = useMemo(() => computeStats(productRecords), [productRecords]);
  const promoImpact = useMemo(() => computePromoImpact(productRecords), [productRecords]);

  // Table data: most-recent first
  const tableRecords = useMemo(
    () => [...productRecords].reverse(),
    [productRecords]
  );

  // Determine if we have no datasets (DatasetPicker will indicate no datasets)
  const hasDataset = dataset !== null;

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <div className="space-y-6">
      {/* Page header */}
      <PageHeader
        title="Historical Trend Explorer"
        description="Inspect a product's sales over time alongside price movements, promotion activity and holiday effects. Use the interactive charts to spot seasonal patterns and uplift signals."
      />

      {/* Controls row */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-slate-500">Dataset</label>
          <DatasetPicker
            value={dataset?._id}
            onChange={(d) => {
              setDataset(d);
              setTimeRange("all");
              setShowWeekly(false);
            }}
            autoSelectFirst
          />
        </div>
        {hasDataset && dataset!.products.length > 0 && (
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-slate-500">Product</label>
            <ProductPicker
              products={dataset!.products}
              value={selectedProduct}
              onChange={(p) => {
                setSelectedProduct(p);
                setTimeRange("all");
              }}
            />
          </div>
        )}
      </div>

      {/* Loading / Error states */}
      {loading && (
        <div className="flex justify-center py-16">
          <Spinner label="Loading dataset records…" />
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <strong>Error:</strong> {error}
        </div>
      )}

      {/* No dataset selected / no datasets */}
      {!loading && !error && !hasDataset && (
        <EmptyState
          title="No dataset selected"
          description="Upload a sales CSV first, then return here to explore trends."
          action={
            <Link
              href="/upload"
              className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
            >
              Go to Upload
            </Link>
          }
        />
      )}

      {/* Main content — only when records are available */}
      {!loading && !error && hasDataset && productRecords.length > 0 && (
        <>
          {/* ----------------------------------------------------------------- */}
          {/* Summary stat cards                                                 */}
          {/* ----------------------------------------------------------------- */}
          {stats && (
            <div>
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-400">
                Summary — {selectedProduct}
              </h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                <StatCard
                  label="Total Sales"
                  value={fmt.num(stats.totalSales)}
                  hint={`${stats.start} → ${stats.end}`}
                />
                <StatCard
                  label="Avg Daily Sales"
                  value={fmt.num(stats.avgSales, 1)}
                  hint="units / day"
                />
                <StatCard
                  label="Avg Price"
                  value={`$${fmt.num(stats.avgPrice, 2)}`}
                />
                <StatCard
                  label="Promotion Days"
                  value={fmt.num(stats.promoDays)}
                  hint={`${fmt.pct((stats.promoDays / productRecords.length) * 100)} of period`}
                  tone={stats.promoDays > 0 ? "warn" : "default"}
                />
                <StatCard
                  label="Holiday Days"
                  value={fmt.num(stats.holidayDays)}
                  hint={`${fmt.pct((stats.holidayDays / productRecords.length) * 100)} of period`}
                  tone={stats.holidayDays > 0 ? "warn" : "default"}
                />
                <StatCard
                  label="Date Range"
                  value={`${productRecords.length}`}
                  hint={`${stats.start} → ${stats.end}`}
                />
              </div>
            </div>
          )}

          {/* ----------------------------------------------------------------- */}
          {/* Main chart: Sales + Price over time                                */}
          {/* ----------------------------------------------------------------- */}
          <Card>
            <CardHeader
              title="Sales & Price Over Time"
              subtitle={`${selectedProduct} · ${dataset!.name}`}
              actions={
                <div className="flex flex-wrap items-center gap-2">
                  {/* Weekly toggle */}
                  <button
                    onClick={() => setShowWeekly((v) => !v)}
                    className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                      showWeekly
                        ? "bg-brand-600 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    Weekly avg
                  </button>
                  {/* Time range pills */}
                  {(["all", "180", "90"] as TimeRange[]).map((r) => (
                    <button
                      key={r}
                      onClick={() => setTimeRange(r)}
                      className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                        timeRange === r
                          ? "bg-brand-600 text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {r === "all" ? "All" : r === "180" ? "Last 180d" : "Last 90d"}
                    </button>
                  ))}
                </div>
              }
            />
            <div className="p-4">
              {/* Main line chart */}
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={chartData}
                    margin={{ top: 8, right: 48, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 11, fill: "#64748b" }}
                      tickLine={false}
                      interval="preserveStartEnd"
                      minTickGap={40}
                    />
                    <YAxis
                      yAxisId="sales"
                      tick={{ fontSize: 11, fill: "#64748b" }}
                      tickLine={false}
                      axisLine={false}
                      width={48}
                      tickFormatter={(v: number) => fmt.num(v)}
                    />
                    <YAxis
                      yAxisId="price"
                      orientation="right"
                      tick={{ fontSize: 11, fill: "#94a3b8" }}
                      tickLine={false}
                      axisLine={false}
                      width={48}
                      tickFormatter={(v: number) => `$${fmt.num(v, 0)}`}
                    />
                    <Tooltip content={<MainChartTooltip />} />
                    <Legend
                      wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
                    />
                    <Line
                      yAxisId="sales"
                      type="monotone"
                      dataKey="sales"
                      name="Sales (units)"
                      stroke="#2563eb"
                      strokeWidth={1.5}
                      dot={false}
                      activeDot={{ r: 4 }}
                    />
                    <Line
                      yAxisId="price"
                      type="monotone"
                      dataKey="price"
                      name="Price ($)"
                      stroke="#94a3b8"
                      strokeWidth={1}
                      dot={false}
                      strokeDasharray="4 2"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* Promo / Holiday scatter overlay — separate mini chart for markers */}
              {(promoPoints.length > 0 || holidayPoints.length > 0) && (
                <div className="mt-4">
                  <p className="mb-2 text-xs font-medium text-slate-500">
                    Event markers (on sales axis)
                  </p>
                  <div className="h-16">
                    <ResponsiveContainer width="100%" height="100%">
                      <ScatterChart margin={{ top: 4, right: 48, left: 0, bottom: 0 }}>
                        <XAxis
                          dataKey="date"
                          type="category"
                          tick={{ fontSize: 10, fill: "#94a3b8" }}
                          tickLine={false}
                          interval="preserveStartEnd"
                          minTickGap={40}
                        />
                        <YAxis
                          dataKey="sales"
                          tick={false}
                          axisLine={false}
                          tickLine={false}
                          width={48}
                        />
                        <ZAxis range={[30, 30]} />
                        <Tooltip
                          cursor={false}
                          content={({ active, payload }) => {
                            if (!active || !payload?.length) return null;
                            const d = payload[0]?.payload as { date: string; sales: number };
                            return (
                              <div className="rounded border border-slate-200 bg-white px-2 py-1 text-xs shadow">
                                {d.date}
                              </div>
                            );
                          }}
                        />
                        {promoPoints.length > 0 && (
                          <Scatter
                            name="Promo day"
                            data={promoPoints}
                            fill="#f59e0b"
                            opacity={0.7}
                          />
                        )}
                        {holidayPoints.length > 0 && (
                          <Scatter
                            name="Holiday"
                            data={holidayPoints}
                            fill="#10b981"
                            opacity={0.7}
                          />
                        )}
                        <Legend wrapperStyle={{ fontSize: 11 }} />
                      </ScatterChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
            </div>
          </Card>

          {/* ----------------------------------------------------------------- */}
          {/* Promotion impact                                                   */}
          {/* ----------------------------------------------------------------- */}
          <div>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-400">
              Promotion Impact
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <StatCard
                label="Avg Sales — Promo Days"
                value={fmt.num(promoImpact.promoAvg, 1)}
                hint={`${promoImpact.promoCount} promo days`}
                tone={promoImpact.promoAvg > promoImpact.nonPromoAvg ? "good" : "default"}
              />
              <StatCard
                label="Avg Sales — Non-Promo Days"
                value={fmt.num(promoImpact.nonPromoAvg, 1)}
                hint={`${promoImpact.nonPromoCount} non-promo days`}
              />
              <StatCard
                label="Promo Uplift"
                value={`${promoImpact.uplift >= 0 ? "+" : ""}${fmt.pct(promoImpact.uplift)}`}
                hint={
                  promoImpact.promoCount === 0
                    ? "No promotion days in dataset"
                    : promoImpact.uplift >= 0
                    ? "Sales higher on promo days"
                    : "Sales lower on promo days"
                }
                tone={
                  promoImpact.promoCount === 0
                    ? "default"
                    : promoImpact.uplift >= 5
                    ? "good"
                    : promoImpact.uplift < 0
                    ? "bad"
                    : "warn"
                }
              />
            </div>
          </div>

          {/* ----------------------------------------------------------------- */}
          {/* Data table                                                         */}
          {/* ----------------------------------------------------------------- */}
          <Card>
            <CardHeader
              title="Records"
              subtitle={`${selectedProduct} · ${productRecords.length} rows · most recent first`}
            />
            <div className="overflow-x-auto">
              <div className="max-h-96 overflow-y-auto scroll-thin">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 z-10 bg-slate-50">
                    <tr>
                      {["Date", "Sales", "Price", "Promotion", "Holiday"].map((col) => (
                        <th
                          key={col}
                          className="px-4 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
                        >
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {tableRecords.map((r, i) => (
                      <tr
                        key={`${r.date}-${i}`}
                        className="transition hover:bg-slate-50"
                      >
                        <td className="px-4 py-2 font-mono text-xs text-slate-600">
                          {r.date}
                        </td>
                        <td className="px-4 py-2 text-slate-800">
                          {fmt.num(r.sales)}
                        </td>
                        <td className="px-4 py-2 text-slate-800">
                          ${fmt.num(r.price, 2)}
                        </td>
                        <td className="px-4 py-2">
                          {r.promotion === 1 ? (
                            <Badge tone="info">Promo</Badge>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-4 py-2">
                          {r.holiday === 1 ? (
                            <Badge tone="good">Holiday</Badge>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </Card>
        </>
      )}

      {/* Empty state: dataset loaded but no records for product */}
      {!loading && !error && hasDataset && productRecords.length === 0 && selectedProduct && (
        <EmptyState
          title={`No records found for "${selectedProduct}"`}
          description="The selected product has no rows in this dataset. Try a different product or dataset."
        />
      )}
    </div>
  );
}
