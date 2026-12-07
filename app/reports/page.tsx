"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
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
import { DatasetPicker } from "@/components/Pickers";
import { apiGet, fmt } from "@/lib/client";
import { Dataset, MODEL_LABELS, ModelType } from "@/lib/types";

interface ProductSummary {
  product: string;
  records: number;
  totalSales: number;
  avgSales: number;
  avgPrice: number;
  promoDays: number;
  holidayDays: number;
  promoLiftPct: number | null;
}

interface DatasetReport {
  generatedAt: string;
  productSummaries: ProductSummary[];
  bestByProduct: Record<
    string,
    { modelType: string; mape: number; rmse: number; r2: number }
  >;
  overall: {
    totalRecords: number;
    totalSales: number;
    productCount: number;
    avgBestMape: number | null;
  };
}

interface ReportResponse {
  dataset: Dataset;
  report: DatasetReport;
}

function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function ReportsPage() {
  const [dataset, setDataset] = useState<Dataset | null>(null);
  const [report, setReport] = useState<DatasetReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!dataset?._id) {
      setReport(null);
      return;
    }
    setLoading(true);
    setError(null);
    apiGet<ReportResponse>(`/api/reports/${dataset._id}`)
      .then((res) => setReport(res.report))
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [dataset?._id]);

  const handleExportCsv = () => {
    if (!dataset || !report) return;
    const headers = [
      "product",
      "records",
      "totalSales",
      "avgSales",
      "avgPrice",
      "promoDays",
      "holidayDays",
      "promoLiftPct",
      "bestModel",
      "bestMape",
      "bestRmse",
      "bestR2",
    ];
    const lines = [
      headers.join(","),
      ...report.productSummaries.map((p) => {
        const best = report.bestByProduct[p.product];
        return [
          `"${p.product}"`,
          p.records,
          p.totalSales,
          p.avgSales,
          p.avgPrice,
          p.promoDays,
          p.holidayDays,
          p.promoLiftPct ?? "",
          best ? best.modelType : "",
          best ? best.mape : "",
          best ? best.rmse : "",
          best ? best.r2 : "",
        ].join(",");
      }),
    ];
    downloadFile(
      `${dataset.name.toLowerCase().replace(/\s+/g, "_")}_report.csv`,
      lines.join("\n"),
      "text/csv;charset=utf-8;"
    );
  };

  const handleExportJson = () => {
    if (!dataset || !report) return;
    downloadFile(
      `${dataset.name.toLowerCase().replace(/\s+/g, "_")}_report.json`,
      JSON.stringify({ dataset: dataset.name, ...report }, null, 2),
      "application/json"
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Executive Report Generation"
        description="Consolidated summary of product demand, promotion uplift, holiday coverage, and best-performing forecasting models."
      />

      <div className="flex flex-wrap items-end justify-between gap-4 print:hidden">
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-slate-500">Dataset</label>
          <DatasetPicker
            value={dataset?._id}
            onChange={setDataset}
            autoSelectFirst
          />
        </div>

        {report && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
            >
              Export CSV
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
            >
              Export JSON
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-lg bg-brand-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
            >
              Print Report
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <Card className="flex justify-center p-10">
          <Spinner label="Aggregating dataset report…" />
        </Card>
      ) : !dataset || !report ? (
        <EmptyState
          title="No dataset selected"
          description="Upload or select a dataset to generate a demand & forecasting report."
          action={
            <Link
              href="/upload"
              className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Go to Upload
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <StatCard
              label="Total Records"
              value={fmt.num(report.overall.totalRecords)}
              hint={`${dataset.dateRange.start} → ${dataset.dateRange.end}`}
            />
            <StatCard
              label="Total Units Sold"
              value={fmt.num(report.overall.totalSales)}
            />
            <StatCard
              label="Products Analyzed"
              value={fmt.num(report.overall.productCount)}
            />
            <StatCard
              label="Avg Best MAPE"
              value={
                report.overall.avgBestMape !== null
                  ? fmt.pct(report.overall.avgBestMape)
                  : "—"
              }
              tone={
                report.overall.avgBestMape !== null &&
                report.overall.avgBestMape < 15
                  ? "good"
                  : "default"
              }
              hint={
                report.overall.avgBestMape === null
                  ? "Run models to populate accuracy"
                  : "Mean across best per-product models"
              }
            />
          </div>

          <Card>
            <CardHeader
              title="Promotion Uplift by Product (%)"
              subtitle="Percentage increase in average daily sales on promotional days compared to non-promotional days."
            />
            <div className="h-72 p-5">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={report.productSummaries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="product"
                    tick={{ fontSize: 12, fill: "#475569" }}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    unit="%"
                  />
                  <Tooltip
                    formatter={(value: number) => [`${value.toFixed(1)}%`, "Promo Lift"]}
                  />
                  <Bar dataKey="promoLiftPct" name="Promo Lift %">
                    {report.productSummaries.map((entry, idx) => (
                      <Cell
                        key={idx}
                        fill={
                          (entry.promoLiftPct ?? 0) >= 0 ? "#10b981" : "#f43f5e"
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Product Demand & Best Model Summary"
              subtitle={`Generated ${new Date(report.generatedAt).toLocaleString()}`}
            />
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                  <tr>
                    <th className="px-4 py-3 text-left">Product</th>
                    <th className="px-4 py-3 text-right">Records</th>
                    <th className="px-4 py-3 text-right">Total Sales</th>
                    <th className="px-4 py-3 text-right">Avg Daily</th>
                    <th className="px-4 py-3 text-right">Avg Price</th>
                    <th className="px-4 py-3 text-right">Promo Days</th>
                    <th className="px-4 py-3 text-right">Promo Lift</th>
                    <th className="px-4 py-3 text-left">Best Model</th>
                    <th className="px-4 py-3 text-right">Best MAPE</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {report.productSummaries.map((p) => {
                    const best = report.bestByProduct[p.product];
                    const bestLabel = best
                      ? MODEL_LABELS[best.modelType as ModelType] ??
                        best.modelType
                      : null;
                    return (
                      <tr key={p.product} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-medium text-slate-800">
                          {p.product}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-600">
                          {fmt.num(p.records)}
                        </td>
                        <td className="px-4 py-3 text-right font-medium text-slate-800">
                          {fmt.num(p.totalSales)}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-600">
                          {fmt.num(p.avgSales, 1)}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-600">
                          ${fmt.num(p.avgPrice, 2)}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-600">
                          {p.promoDays}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {p.promoLiftPct !== null ? (
                            <Badge
                              tone={p.promoLiftPct > 0 ? "good" : "warn"}
                            >
                              {p.promoLiftPct > 0 ? "+" : ""}
                              {fmt.pct(p.promoLiftPct)}
                            </Badge>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          {bestLabel ? (
                            <Badge tone="info">{bestLabel}</Badge>
                          ) : (
                            <Link
                              href="/models"
                              className="text-xs font-medium text-brand-600 hover:underline"
                            >
                              Run model →
                            </Link>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs text-slate-700">
                          {best ? fmt.pct(best.mape) : "—"}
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
