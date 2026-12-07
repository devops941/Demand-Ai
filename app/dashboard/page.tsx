"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BarChart,
  Bar,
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
import { apiGet, apiPost, fmt } from "@/lib/client";
import {
  Dataset,
  Forecast,
  MODEL_LABELS,
  ModelType,
} from "@/lib/types";

const MODEL_TYPES: ModelType[] = [
  "seasonal_naive",
  "moving_average",
  "linear_regression",
];

const MODEL_COLORS: Record<ModelType, string> = {
  seasonal_naive: "#f59e0b",
  moving_average: "#8b5cf6",
  linear_regression: "#2563eb",
};

export default function DashboardPage() {
  const [dataset, setDataset] = useState<Dataset | null>(null);
  const [product, setProduct] = useState<string>("");
  const [forecasts, setForecasts] = useState<Forecast[]>([]);
  const [loading, setLoading] = useState(false);
  const [benchmarking, setBenchmarking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadForecasts = async (datasetId: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiGet<{ forecasts: Forecast[] }>(
        `/api/forecasts?datasetId=${encodeURIComponent(datasetId)}`
      );
      setForecasts(res.forecasts);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load forecasts");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!dataset?._id) {
      setForecasts([]);
      return;
    }
    if (!product && dataset.products.length > 0) {
      setProduct(dataset.products[0]);
    }
    loadForecasts(dataset._id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataset?._id]);

  const handleBenchmarkAll = async () => {
    if (!dataset?._id || !product) return;
    setBenchmarking(true);
    setError(null);
    try {
      await Promise.all(
        MODEL_TYPES.map((m) =>
          apiPost<{ forecast: Forecast }>("/api/forecast", {
            datasetId: dataset._id,
            product,
            modelType: m,
            horizon: 14,
            testFraction: 0.2,
            save: true,
          })
        )
      );
      await loadForecasts(dataset._id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Benchmark failed");
    } finally {
      setBenchmarking(false);
    }
  };

  // Latest forecast per modelType for the selected product
  const latestByModel = useMemo(() => {
    const map = new Map<ModelType, Forecast>();
    for (const f of forecasts) {
      if (f.product !== product) continue;
      if (!map.has(f.modelType)) {
        map.set(f.modelType, f);
      }
    }
    return map;
  }, [forecasts, product]);

  const comparedList = useMemo(
    () => Array.from(latestByModel.values()),
    [latestByModel]
  );

  const bestModel = useMemo(() => {
    if (comparedList.length === 0) return null;
    return comparedList.reduce((best, cur) =>
      cur.metrics.mape < best.metrics.mape ? cur : best
    );
  }, [comparedList]);

  const barData = useMemo(() => {
    return comparedList.map((f) => ({
      model: MODEL_LABELS[f.modelType],
      mape: Number(f.metrics.mape.toFixed(2)),
      rmse: Number(f.metrics.rmse.toFixed(2)),
      mae: Number(f.metrics.mae.toFixed(2)),
    }));
  }, [comparedList]);

  // Merge series across models by date for overlay chart
  const overlaySeries = useMemo(() => {
    if (comparedList.length === 0) return [];
    const byDate = new Map<
      string,
      {
        date: string;
        actual?: number | null;
        seasonal_naive?: number;
        moving_average?: number;
        linear_regression?: number;
      }
    >();

    for (const f of comparedList) {
      for (const pt of f.series.slice(-60)) {
        const entry = byDate.get(pt.date) ?? { date: pt.date };
        if (pt.actual !== null && entry.actual === undefined) {
          entry.actual = pt.actual;
        }
        entry[f.modelType] = pt.predicted;
        byDate.set(pt.date, entry);
      }
    }
    return Array.from(byDate.values()).sort((a, b) =>
      a.date.localeCompare(b.date)
    );
  }, [comparedList]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Forecast Comparison & Accuracy Dashboard"
        description="Compare Seasonal Naive, Moving Average, and Promotion-Aware Linear Regression side by side on MAE, RMSE, MAPE, and R²."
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

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={benchmarking || !dataset || !product}
            onClick={handleBenchmarkAll}
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 disabled:opacity-50"
          >
            {benchmarking ? "Benchmarking…" : "Benchmark All 3 Models"}
          </button>
          <Link
            href="/reports"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
          >
            View Reports →
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <Card className="flex justify-center p-10">
          <Spinner label="Loading accuracy metrics…" />
        </Card>
      ) : comparedList.length === 0 ? (
        <EmptyState
          title={`No forecasts saved for ${product || "this product"}`}
          description="Click “Benchmark All 3 Models” above to train and compare Seasonal Naive, Moving Average, and Promotion-Aware Regression."
          action={
            <button
              type="button"
              disabled={benchmarking || !dataset || !product}
              onClick={handleBenchmarkAll}
              className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {benchmarking ? "Benchmarking…" : "Benchmark All 3 Models"}
            </button>
          }
        />
      ) : (
        <>
          {bestModel && (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <StatCard
                label="Best Model (MAPE)"
                value={MODEL_LABELS[bestModel.modelType]}
                tone="good"
                hint={`Lowest error for ${product}`}
              />
              <StatCard
                label="Best MAPE"
                value={fmt.pct(bestModel.metrics.mape)}
                tone="good"
              />
              <StatCard
                label="Best RMSE"
                value={fmt.num(bestModel.metrics.rmse, 2)}
              />
              <StatCard
                label="Best R²"
                value={fmt.num(bestModel.metrics.r2, 3)}
                hint={`${comparedList.length} of 3 models compared`}
              />
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader
                title="Error Comparison (Lower is Better)"
                subtitle="MAPE (%) and RMSE across saved models."
              />
              <div className="h-72 p-5">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      dataKey="model"
                      tick={{ fontSize: 11, fill: "#475569" }}
                    />
                    <YAxis tick={{ fontSize: 11, fill: "#64748b" }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="mape" name="MAPE (%)" fill="#2563eb" />
                    <Bar dataKey="rmse" name="RMSE" fill="#f59e0b" />
                    <Bar dataKey="mae" name="MAE" fill="#10b981" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card>
              <CardHeader
                title="Multi-Model Forecast Overlay"
                subtitle="Actual sales vs predictions from each model (last 60 periods)."
              />
              <div className="h-72 p-5">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={overlaySeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 11, fill: "#64748b" }}
                      minTickGap={20}
                    />
                    <YAxis tick={{ fontSize: 11, fill: "#64748b" }} />
                    <Tooltip />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="actual"
                      name="Actual"
                      stroke="#0f172a"
                      strokeWidth={2.5}
                      dot={false}
                      connectNulls={false}
                    />
                    {comparedList.map((f) => (
                      <Line
                        key={f.modelType}
                        type="monotone"
                        dataKey={f.modelType}
                        name={MODEL_LABELS[f.modelType]}
                        stroke={MODEL_COLORS[f.modelType]}
                        strokeWidth={2}
                        dot={false}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          <Card>
            <CardHeader
              title="Accuracy Leaderboard"
              subtitle={`Latest saved runs for ${product}.`}
            />
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                  <tr>
                    <th className="px-4 py-3 text-left">Model</th>
                    <th className="px-4 py-3 text-right">Test Points</th>
                    <th className="px-4 py-3 text-right">MAE</th>
                    <th className="px-4 py-3 text-right">RMSE</th>
                    <th className="px-4 py-3 text-right">MAPE</th>
                    <th className="px-4 py-3 text-right">R²</th>
                    <th className="px-4 py-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {comparedList
                    .slice()
                    .sort((a, b) => a.metrics.mape - b.metrics.mape)
                    .map((f) => {
                      const isWinner = bestModel?.modelType === f.modelType;
                      return (
                        <tr key={f.modelType} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-medium text-slate-800">
                            {MODEL_LABELS[f.modelType]}
                          </td>
                          <td className="px-4 py-3 text-right text-slate-600">
                            {f.metrics.n}
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-xs text-slate-700">
                            {fmt.num(f.metrics.mae, 2)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-xs text-slate-700">
                            {fmt.num(f.metrics.rmse, 2)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-slate-900">
                            {fmt.pct(f.metrics.mape)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-xs text-slate-700">
                            {fmt.num(f.metrics.r2, 3)}
                          </td>
                          <td className="px-4 py-3 text-center">
                            {isWinner ? (
                              <Badge tone="good">Best Accuracy</Badge>
                            ) : (
                              <Badge tone="default">Baseline</Badge>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
