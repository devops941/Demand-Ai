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
} from "recharts";

import {
  Badge,
  Card,
  CardHeader,
  EmptyState,
  PageHeader,
  Spinner,
  StatCard,
} from "@/components/ui";
import { DatasetPicker, ProductPicker } from "@/components/Pickers";
import { apiGet, fmt } from "@/lib/client";
import type { Dataset, FeatureRow } from "@/lib/types";

interface FeaturesResponse {
  product: string;
  products: string[];
  features: FeatureRow[];
}

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function downloadFeaturesCsv(product: string, rows: FeatureRow[]) {
  const headers = [
    "date",
    "sales",
    "price",
    "promotion",
    "holiday",
    "trend",
    "dayOfWeek",
    "month",
    "lag7",
    "rollingMean7",
    "priceChangePct",
  ];
  const lines = [
    headers.join(","),
    ...rows.map((r) =>
      [
        r.date,
        r.sales,
        r.price,
        r.promotion,
        r.holiday,
        r.trend,
        r.dayOfWeek,
        r.month,
        r.lag7 ?? "",
        r.rollingMean7 ?? "",
        r.priceChangePct ?? "",
      ].join(",")
    ),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${product.toLowerCase().replace(/\s+/g, "_")}_features.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function FeaturesPage() {
  const [dataset, setDataset] = useState<Dataset | null>(null);
  const [product, setProduct] = useState<string>("");
  const [features, setFeatures] = useState<FeatureRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tailCount, setTailCount] = useState<number>(120);

  useEffect(() => {
    if (!dataset?._id) {
      setFeatures([]);
      setProduct("");
      return;
    }
    const targetProduct =
      product && dataset.products.includes(product)
        ? product
        : dataset.products[0] ?? "";
    if (!targetProduct) return;
    if (targetProduct !== product) {
      setProduct(targetProduct);
    }

    setLoading(true);
    setError(null);
    apiGet<FeaturesResponse>(
      `/api/datasets/${dataset._id}/features?product=${encodeURIComponent(
        targetProduct
      )}`
    )
      .then((res) => setFeatures(res.features))
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [dataset?._id, product, dataset?.products]);

  const stats = useMemo(() => {
    if (features.length === 0) return null;
    const validRoll = features.filter((f) => f.rollingMean7 !== null);
    const avgRoll7 =
      validRoll.length > 0
        ? validRoll.reduce((s, f) => s + (f.rollingMean7 ?? 0), 0) /
          validRoll.length
        : 0;
    const priceChanges = features.filter(
      (f) => f.priceChangePct !== null && f.priceChangePct !== 0
    ).length;
    const promoCount = features.filter((f) => f.promotion === 1).length;
    const holidayCount = features.filter((f) => f.holiday === 1).length;
    return {
      totalRows: features.length,
      avgRoll7,
      priceChanges,
      promoCount,
      holidayCount,
    };
  }, [features]);

  const chartData = useMemo(() => {
    if (features.length === 0) return [];
    return features.slice(-tailCount);
  }, [features, tailCount]);

  const tableRows = useMemo(() => {
    return [...features].reverse().slice(0, 150);
  }, [features]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Feature Engineering & Pre-processing"
        description="Inspect the lag, rolling-mean, calendar and price-change features automatically engineered from raw sales history before model training."
      />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-slate-500">Dataset</label>
            <DatasetPicker
              value={dataset?._id}
              onChange={(d) => {
                setDataset(d);
                setProduct(d?.products[0] ?? "");
              }}
              autoSelectFirst
            />
          </div>

          {dataset && dataset.products.length > 0 && (
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-500">
                Product
              </label>
              <ProductPicker
                products={dataset.products}
                value={product}
                onChange={setProduct}
              />
            </div>
          )}
        </div>

        {features.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => downloadFeaturesCsv(product, features)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
            >
              Export Features CSV
            </button>
            <Link
              href="/models"
              className="rounded-lg bg-brand-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
            >
              Train Models →
            </Link>
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <Card className="p-10 flex justify-center">
          <Spinner label="Engineering features…" />
        </Card>
      ) : !dataset ? (
        <EmptyState
          title="No dataset selected"
          description="Upload a dataset first to inspect engineered features."
          action={
            <Link
              href="/upload"
              className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Go to Upload
            </Link>
          }
        />
      ) : features.length === 0 ? (
        <EmptyState
          title="No feature rows available"
          description="Select a product with historical sales records."
        />
      ) : (
        <>
          {stats && (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <StatCard
                label="Feature Rows"
                value={fmt.num(stats.totalRows)}
                hint={`Trend index 0..${stats.totalRows - 1}`}
              />
              <StatCard
                label="Avg 7-Day Rolling Mean"
                value={fmt.num(stats.avgRoll7, 1)}
                hint="Smoothed demand baseline"
              />
              <StatCard
                label="Price Change Events"
                value={fmt.num(stats.priceChanges)}
                hint="Days with non-zero price Δ%"
              />
              <StatCard
                label="Promo / Holiday Flags"
                value={`${stats.promoCount} / ${stats.holidayCount}`}
                hint="Binary indicator features"
              />
            </div>
          )}

          <Card>
            <CardHeader
              title="Sales vs Lag-7 & 7-Day Rolling Mean"
              subtitle="Visualizing engineered temporal features used by the promotion-aware regression model."
              actions={
                <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1 text-xs">
                  {[60, 120, 365].map((n) => (
                    <button
                      key={n}
                      onClick={() => setTailCount(n)}
                      className={`rounded-md px-2.5 py-1 font-medium transition ${
                        tailCount === n
                          ? "bg-white text-brand-700 shadow-sm"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      Last {n}d
                    </button>
                  ))}
                </div>
              }
            />
            <div className="h-80 p-5">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    minTickGap={24}
                  />
                  <YAxis tick={{ fontSize: 11, fill: "#64748b" }} />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="sales"
                    name="Actual Sales"
                    stroke="#0f172a"
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="rollingMean7"
                    name="Rolling Mean (7d)"
                    stroke="#2563eb"
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="lag7"
                    name="Lag-7 Sales"
                    stroke="#f59e0b"
                    strokeWidth={1.5}
                    strokeDasharray="4 4"
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Engineered Feature Matrix"
              subtitle={`Showing most recent ${tableRows.length} of ${features.length} rows for ${product}.`}
            />
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5 text-left">Date</th>
                    <th className="px-3 py-2.5 text-right">Sales</th>
                    <th className="px-3 py-2.5 text-right">Price</th>
                    <th className="px-3 py-2.5 text-center">Promo</th>
                    <th className="px-3 py-2.5 text-center">Holiday</th>
                    <th className="px-3 py-2.5 text-right">Trend</th>
                    <th className="px-3 py-2.5 text-center">DOW</th>
                    <th className="px-3 py-2.5 text-center">Month</th>
                    <th className="px-3 py-2.5 text-right">Lag 7</th>
                    <th className="px-3 py-2.5 text-right">Roll Mean 7</th>
                    <th className="px-3 py-2.5 text-right">Price Δ%</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tableRows.map((r) => (
                    <tr key={r.date} className="hover:bg-slate-50">
                      <td className="px-3 py-2 font-mono text-xs text-slate-700 whitespace-nowrap">
                        {r.date}
                      </td>
                      <td className="px-3 py-2 text-right font-medium text-slate-900">
                        {fmt.num(r.sales)}
                      </td>
                      <td className="px-3 py-2 text-right text-slate-600">
                        ${fmt.num(r.price, 2)}
                      </td>
                      <td className="px-3 py-2 text-center">
                        {r.promotion === 1 ? (
                          <Badge tone="info">1</Badge>
                        ) : (
                          <span className="text-xs text-slate-400">0</span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-center">
                        {r.holiday === 1 ? (
                          <Badge tone="warn">1</Badge>
                        ) : (
                          <span className="text-xs text-slate-400">0</span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-xs text-slate-500">
                        {r.trend}
                      </td>
                      <td className="px-3 py-2 text-center text-xs text-slate-600">
                        {DAY_NAMES[r.dayOfWeek] ?? r.dayOfWeek}
                      </td>
                      <td className="px-3 py-2 text-center text-xs text-slate-600">
                        {r.month}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-xs text-slate-600">
                        {r.lag7 !== null ? fmt.num(r.lag7, 1) : "—"}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-xs text-slate-600">
                        {r.rollingMean7 !== null
                          ? fmt.num(r.rollingMean7, 1)
                          : "—"}
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-xs">
                        {r.priceChangePct === null ? (
                          <span className="text-slate-400">—</span>
                        ) : r.priceChangePct > 0 ? (
                          <span className="text-rose-600">
                            +{fmt.num(r.priceChangePct, 1)}%
                          </span>
                        ) : r.priceChangePct < 0 ? (
                          <span className="text-emerald-600">
                            {fmt.num(r.priceChangePct, 1)}%
                          </span>
                        ) : (
                          <span className="text-slate-400">0.0%</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
