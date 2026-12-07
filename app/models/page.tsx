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
  BarChart,
  Bar,
  Cell,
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
import { ConfirmModal } from "@/components/Modal";
import { DatasetPicker, ProductPicker } from "@/components/Pickers";
import { apiDelete, apiGet, apiPost, fmt } from "@/lib/client";
import {
  Dataset,
  Forecast,
  MODEL_LABELS,
  ModelType,
} from "@/lib/types";

const MODEL_OPTIONS: { value: ModelType; label: string; desc: string }[] = [
  {
    value: "linear_regression",
    label: MODEL_LABELS.linear_regression,
    desc: "OLS regression using trend, price, promotion, holiday & day-of-week features.",
  },
  {
    value: "seasonal_naive",
    label: MODEL_LABELS.seasonal_naive,
    desc: "Repeats the observed sales from the same day 7 periods ago.",
  },
  {
    value: "moving_average",
    label: MODEL_LABELS.moving_average,
    desc: "Trailing 7-day moving average baseline.",
  },
];

export default function ModelsPage() {
  const [dataset, setDataset] = useState<Dataset | null>(null);
  const [product, setProduct] = useState<string>("");
  const [modelType, setModelType] = useState<ModelType>("linear_regression");
  const [horizon, setHorizon] = useState<number>(14);
  const [testPct, setTestPct] = useState<number>(20);

  const [forecasts, setForecasts] = useState<Forecast[]>([]);
  const [selectedForecast, setSelectedForecast] = useState<Forecast | null>(
    null
  );
  const [loadingList, setLoadingList] = useState(false);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Forecast | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadForecasts = async (datasetId: string) => {
    setLoadingList(true);
    try {
      const res = await apiGet<{ forecasts: Forecast[] }>(
        `/api/forecasts?datasetId=${encodeURIComponent(datasetId)}`
      );
      setForecasts(res.forecasts);
      if (res.forecasts.length > 0) {
        setSelectedForecast((prev) =>
          prev && res.forecasts.some((f) => f._id === prev._id)
            ? prev
            : res.forecasts[0]
        );
      } else {
        setSelectedForecast(null);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load forecasts");
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    if (!dataset?._id) {
      setForecasts([]);
      setSelectedForecast(null);
      return;
    }
    if (!product && dataset.products.length > 0) {
      setProduct(dataset.products[0]);
    }
    loadForecasts(dataset._id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataset?._id]);

  const handleRunSingle = async () => {
    if (!dataset?._id || !product) return;
    setRunning(true);
    setError(null);
    try {
      const { forecast } = await apiPost<{ forecast: Forecast }>(
        "/api/forecast",
        {
          datasetId: dataset._id,
          product,
          modelType,
          horizon,
          testFraction: testPct / 100,
          save: true,
        }
      );
      await loadForecasts(dataset._id);
      setSelectedForecast(forecast);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Forecast failed");
    } finally {
      setRunning(false);
    }
  };

  const handleRunAll = async () => {
    if (!dataset?._id || !product) return;
    setRunning(true);
    setError(null);
    try {
      const results = await Promise.all(
        MODEL_OPTIONS.map((m) =>
          apiPost<{ forecast: Forecast }>("/api/forecast", {
            datasetId: dataset._id,
            product,
            modelType: m.value,
            horizon,
            testFraction: testPct / 100,
            save: true,
          })
        )
      );
      await loadForecasts(dataset._id);
      if (results[0]?.forecast) {
        setSelectedForecast(results[0].forecast);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Batch forecast failed");
    } finally {
      setRunning(false);
    }
  };

  const confirmDelete = async () => {
    if (!dataset?._id || !pendingDelete?._id) return;
    setDeleting(true);
    try {
      await apiDelete(`/api/forecasts/${pendingDelete._id}`);
      setPendingDelete(null);
      await loadForecasts(dataset._id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Delete failed");
    } finally {
      setDeleting(false);
    }
  };

  const chartData = useMemo(() => {
    if (!selectedForecast) return [];
    return selectedForecast.series.slice(-90);
  }, [selectedForecast]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Prediction Model Management"
        description="Configure, train and backtest promotion-aware forecasting models on your validated datasets. Saved forecasts are persisted in MongoDB."
      />

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Configuration Panel */}
      <Card>
        <CardHeader
          title="Run Forecast Model"
          subtitle="Select a dataset, product, model family and backtest/horizon parameters."
          actions={
            <Link
              href="/dashboard"
              className="text-sm font-medium text-brand-600 hover:text-brand-700"
            >
              Compare on Dashboard →
            </Link>
          }
        />
        <div className="p-5 space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-500">
                Dataset
              </label>
              <DatasetPicker
                value={dataset?._id}
                onChange={(d) => {
                  setDataset(d);
                  setProduct(d?.products[0] ?? "");
                }}
                autoSelectFirst
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-500">
                Product
              </label>
              {dataset && dataset.products.length > 0 ? (
                <ProductPicker
                  products={dataset.products}
                  value={product}
                  onChange={setProduct}
                />
              ) : (
                <span className="text-sm text-slate-400 py-2">
                  Select a dataset
                </span>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-500">
                Horizon (days: 1–90)
              </label>
              <input
                type="number"
                min={1}
                max={90}
                value={horizon}
                onChange={(e) =>
                  setHorizon(Math.max(1, Math.min(90, Number(e.target.value) || 14)))
                }
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-500">
                Backtest Hold-out ({testPct}%)
              </label>
              <input
                type="range"
                min={10}
                max={40}
                step={5}
                value={testPct}
                onChange={(e) => setTestPct(Number(e.target.value))}
                className="mt-2 accent-brand-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {MODEL_OPTIONS.map((m) => {
              const active = modelType === m.value;
              return (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => setModelType(m.value)}
                  className={`rounded-xl border p-4 text-left transition ${
                    active
                      ? "border-brand-500 bg-brand-50/60 ring-1 ring-brand-500"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-800">
                      {m.label}
                    </span>
                    {active && <Badge tone="info">Selected</Badge>}
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{m.desc}</p>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={running || !dataset || !product}
              onClick={handleRunSingle}
              className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 disabled:opacity-50"
            >
              {running ? "Running…" : "Run & Save Selected Model"}
            </button>
            <button
              type="button"
              disabled={running || !dataset || !product}
              onClick={handleRunAll}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50"
            >
              {running ? "Running…" : "Run All 3 Models"}
            </button>
          </div>
        </div>
      </Card>

      {/* Selected Forecast Visualization */}
      {selectedForecast && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <StatCard
              label="MAPE"
              value={fmt.pct(selectedForecast.metrics.mape)}
              tone={selectedForecast.metrics.mape < 15 ? "good" : "warn"}
              hint={`Across ${selectedForecast.metrics.n} test points`}
            />
            <StatCard
              label="RMSE"
              value={fmt.num(selectedForecast.metrics.rmse, 2)}
              hint="Root Mean Squared Error"
            />
            <StatCard
              label="MAE"
              value={fmt.num(selectedForecast.metrics.mae, 2)}
              hint="Mean Absolute Error"
            />
            <StatCard
              label="R² Score"
              value={fmt.num(selectedForecast.metrics.r2, 3)}
              tone={selectedForecast.metrics.r2 >= 0.7 ? "good" : "default"}
              hint="Explained variance"
            />
          </div>

          <Card>
            <CardHeader
              title={`${selectedForecast.product} · ${
                MODEL_LABELS[selectedForecast.modelType]
              }`}
              subtitle={`Backtest window + ${selectedForecast.horizon}-day future projection`}
            />
            <div className="h-80 p-5">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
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
                    name="Actual Sales"
                    stroke="#0f172a"
                    strokeWidth={2}
                    dot={false}
                    connectNulls={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="predicted"
                    name="Predicted Sales"
                    stroke="#2563eb"
                    strokeWidth={2}
                    strokeDasharray="5 3"
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {selectedForecast.weights && selectedForecast.weights.length > 0 && (
            <Card>
              <CardHeader
                title="Linear Regression Feature Weights"
                subtitle="Learned coefficients showing how price, promotions, holidays, and seasonality drive demand."
              />
              <div className="h-64 p-5">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={selectedForecast.weights.filter(
                      (w) => w.feature !== "intercept"
                    )}
                    layout="vertical"
                    margin={{ left: 40, right: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis type="number" tick={{ fontSize: 11, fill: "#64748b" }} />
                    <YAxis
                      type="category"
                      dataKey="feature"
                      width={120}
                      tick={{ fontSize: 11, fill: "#475569" }}
                    />
                    <Tooltip />
                    <Bar dataKey="weight" name="Coefficient">
                      {selectedForecast.weights
                        .filter((w) => w.feature !== "intercept")
                        .map((entry, idx) => (
                          <Cell
                            key={idx}
                            fill={entry.weight >= 0 ? "#10b981" : "#f43f5e"}
                          />
                        ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* Saved Forecasts Table */}
      <Card>
        <CardHeader
          title="Saved Forecast Runs"
          subtitle="Click a run to inspect its backtest chart and feature weights."
        />
        <div className="p-5">
          {loadingList ? (
            <div className="flex justify-center py-8">
              <Spinner label="Loading saved forecasts…" />
            </div>
          ) : forecasts.length === 0 ? (
            <EmptyState
              title="No saved forecasts yet"
              description="Run a model above to generate and store your first forecast."
            />
          ) : (
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                  <tr>
                    <th className="px-4 py-3 text-left">Product</th>
                    <th className="px-4 py-3 text-left">Model</th>
                    <th className="px-4 py-3 text-right">Horizon</th>
                    <th className="px-4 py-3 text-right">MAPE</th>
                    <th className="px-4 py-3 text-right">RMSE</th>
                    <th className="px-4 py-3 text-right">R²</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {forecasts.map((f) => {
                    const isSelected = selectedForecast?._id === f._id;
                    return (
                      <tr
                        key={f._id}
                        className={`cursor-pointer transition ${
                          isSelected ? "bg-brand-50/50" : "hover:bg-slate-50"
                        }`}
                        onClick={() => setSelectedForecast(f)}
                      >
                        <td className="px-4 py-3 font-medium text-slate-800">
                          {f.product}
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {MODEL_LABELS[f.modelType]}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-600">
                          {f.horizon}d
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs">
                          <Badge
                            tone={f.metrics.mape < 15 ? "good" : "warn"}
                          >
                            {fmt.pct(f.metrics.mape)}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs text-slate-700">
                          {fmt.num(f.metrics.rmse, 2)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs text-slate-700">
                          {fmt.num(f.metrics.r2, 3)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {f._id && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setPendingDelete(f);
                              }}
                              className="text-xs font-medium text-rose-600 hover:text-rose-700"
                            >
                              Delete
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Card>

      <ConfirmModal
        open={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
        title="Delete Forecast Run"
        message={
          pendingDelete
            ? `Delete the ${MODEL_LABELS[pendingDelete.modelType]} forecast for "${pendingDelete.product}"? This cannot be undone.`
            : ""
        }
        confirmLabel="Delete Forecast"
        busy={deleting}
      />
    </div>
  );
}
