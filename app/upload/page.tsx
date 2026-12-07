"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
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
import { apiDelete, apiGet, apiPost, fmt } from "@/lib/client";
import type { Dataset, ValidationIssue, ValidationSummary } from "@/lib/types";

// ---------------------------------------------------------------------------
// API response shapes
// ---------------------------------------------------------------------------
interface SampleResponse {
  csv: string;
  filename: string;
}

interface ValidateResponse {
  summary: ValidationSummary;
}

interface UploadResponse {
  dataset: Dataset;
  summary: ValidationSummary;
}

interface DatasetsResponse {
  datasets: Dataset[];
}

interface DeleteResponse {
  ok: true;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function formatDate(iso: string): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

// ---------------------------------------------------------------------------
// Sub-component: Validation Report
// ---------------------------------------------------------------------------
function ValidationReport({
  summary,
  duplicatesNote,
}: {
  summary: ValidationSummary;
  duplicatesNote?: boolean;
}) {
  return (
    <Card>
      <CardHeader
        title="Validation Report"
        subtitle={
          duplicatesNote && summary.duplicatesRemoved > 0
            ? `${summary.duplicatesRemoved} duplicate row${summary.duplicatesRemoved !== 1 ? "s" : ""} removed before saving.`
            : undefined
        }
      />
      <div className="p-5 space-y-5">
        {/* Stat row */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard
            label="Total Rows"
            value={fmt.num(summary.totalRows)}
          />
          <StatCard
            label="Valid Rows"
            value={fmt.num(summary.validRows)}
            tone="good"
            hint={
              summary.duplicatesRemoved > 0
                ? `${summary.duplicatesRemoved} duplicate${summary.duplicatesRemoved !== 1 ? "s" : ""} removed`
                : undefined
            }
          />
          <StatCard
            label="Errors"
            value={fmt.num(summary.errorCount)}
            tone={summary.errorCount > 0 ? "bad" : "default"}
          />
          <StatCard
            label="Warnings"
            value={fmt.num(summary.warningCount)}
            tone={summary.warningCount > 0 ? "warn" : "default"}
          />
        </div>

        {/* Issues table */}
        {summary.issues.length === 0 ? (
          <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center gap-2">
            <span className="text-emerald-600 font-semibold text-sm">
              All rows valid ✓
            </span>
            <span className="text-emerald-500 text-sm">
              No validation issues found.
            </span>
          </div>
        ) : (
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400 mb-2">
              Issues ({summary.issues.length} shown)
            </p>
            <div className="max-h-60 overflow-y-auto rounded-lg border border-slate-200 scroll-thin">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-2 text-left text-xs font-semibold text-slate-500 w-16">
                      Row
                    </th>
                    <th className="px-3 py-2 text-left text-xs font-semibold text-slate-500 w-32">
                      Column
                    </th>
                    <th className="px-3 py-2 text-left text-xs font-semibold text-slate-500 w-24">
                      Severity
                    </th>
                    <th className="px-3 py-2 text-left text-xs font-semibold text-slate-500">
                      Message
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {summary.issues.map((issue: ValidationIssue, i: number) => (
                    <tr key={i} className="hover:bg-slate-50 transition-colors">
                      <td className="px-3 py-2 text-slate-500 font-mono text-xs">
                        {issue.row === 0 ? "file" : issue.row}
                      </td>
                      <td className="px-3 py-2 text-slate-700 font-mono text-xs">
                        {issue.column || "—"}
                      </td>
                      <td className="px-3 py-2">
                        <Badge
                          tone={
                            issue.severity === "error" ? "bad" : "warn"
                          }
                        >
                          {issue.severity}
                        </Badge>
                      </td>
                      <td className="px-3 py-2 text-slate-600 text-xs">
                        {issue.message}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Sub-component: Existing Datasets
// ---------------------------------------------------------------------------
function ExistingDatasets({
  datasets,
  loading,
  onDelete,
}: {
  datasets: Dataset[];
  loading: boolean;
  onDelete: (id: string, name: string) => void;
}) {
  return (
    <Card>
      <CardHeader
        title="Existing Datasets"
        subtitle="Manage previously uploaded datasets."
      />
      <div className="p-5">
        {loading ? (
          <div className="flex justify-center py-8">
            <Spinner label="Loading datasets…" />
          </div>
        ) : datasets.length === 0 ? (
          <EmptyState
            title="No datasets yet"
            description="Upload a CSV above to get started."
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500">
                    Name
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500">
                    Rows
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500">
                    Products
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500">
                    Date Range
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500">
                    Uploaded
                  </th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {datasets.map((ds) => (
                  <tr
                    key={ds._id}
                    className="hover:bg-slate-50 transition-colors"
                  >
                    <td className="px-4 py-3 font-medium text-slate-800">
                      {ds.name}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {fmt.num(ds.rowCount)}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {ds.products.length}
                    </td>
                    <td className="px-4 py-3 text-slate-500 text-xs whitespace-nowrap">
                      {formatDate(ds.dateRange.start)} →{" "}
                      {formatDate(ds.dateRange.end)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        tone={ds.status === "ready" ? "good" : "bad"}
                      >
                        {ds.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-slate-500 text-xs whitespace-nowrap">
                      {formatDate(ds.uploadedAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() =>
                          onDelete(ds._id as string, ds.name)
                        }
                        className="rounded px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 border border-rose-200 transition-colors disabled:opacity-50"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------
export default function UploadPage() {
  // Form state
  const [name, setName] = useState("");
  const [csv, setCsv] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Loading / error
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Validation results
  const [validationResult, setValidationResult] =
    useState<ValidationSummary | null>(null);
  const [savedDataset, setSavedDataset] = useState<Dataset | null>(null);
  const [savedSummary, setSavedSummary] = useState<ValidationSummary | null>(
    null
  );

  // Datasets list
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [datasetsLoading, setDatasetsLoading] = useState(true);
  const [pendingDelete, setPendingDelete] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Load datasets on mount
  useEffect(() => {
    loadDatasets();
  }, []);

  async function loadDatasets() {
    setDatasetsLoading(true);
    try {
      const res = await apiGet<DatasetsResponse>("/api/datasets");
      setDatasets(res.datasets);
    } catch (e) {
      // Non-fatal — just leave the list empty
      console.error("Failed to load datasets:", e);
    } finally {
      setDatasetsLoading(false);
    }
  }

  // File reader handler
  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result;
      if (typeof text === "string") {
        setCsv(text);
        setValidationResult(null);
        setSavedDataset(null);
        setSavedSummary(null);
        setError(null);
      }
    };
    reader.readAsText(file);
    // Reset so the same file can be re-selected
    e.target.value = "";
  }

  async function handleLoadSample() {
    setError(null);
    setLoading(true);
    try {
      const res = await apiGet<SampleResponse>("/api/sample");
      setCsv(res.csv);
      setValidationResult(null);
      setSavedDataset(null);
      setSavedSummary(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load sample data.");
    } finally {
      setLoading(false);
    }
  }

  async function handleValidate() {
    if (!csv.trim()) return;
    setError(null);
    setLoading(true);
    setSavedDataset(null);
    setSavedSummary(null);
    try {
      const res = await apiPost<ValidateResponse>("/api/datasets/upload", {
        csv,
        preview: true,
      });
      setValidationResult(res.summary);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Validation failed.");
    } finally {
      setLoading(false);
    }
  }

  async function handleUpload() {
    if (!csv.trim()) return;
    setError(null);
    setLoading(true);
    setValidationResult(null);
    try {
      const res = await apiPost<UploadResponse>("/api/datasets/upload", {
        name: name.trim() || "Untitled Dataset",
        csv,
      });
      setSavedDataset(res.dataset);
      setSavedSummary(res.summary);
      await loadDatasets();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setLoading(false);
    }
  }

  function handleDelete(id: string, dsName: string) {
    setPendingDelete({ id, name: dsName });
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await apiDelete<DeleteResponse>(`/api/datasets/${pendingDelete.id}`);
      setPendingDelete(null);
      await loadDatasets();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Delete failed.");
    } finally {
      setDeleting(false);
    }
  }

  const isBusy = loading;
  const csvEmpty = !csv.trim();

  return (
    <div className="space-y-6">
      {/* Page header */}
      <PageHeader
        title="Dataset Upload & Validation"
        description={`Upload your sales CSV to validate and store it. Required columns: date, product, sales, price, promotion, holiday.`}
      />

      {/* Upload card */}
      <Card>
        <CardHeader
          title="Upload CSV"
          subtitle="Paste CSV text, choose a file, or load the built-in sample dataset."
        />
        <div className="p-5 space-y-4">
          {/* Dataset name */}
          <div>
            <label
              htmlFor="ds-name"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Dataset name
            </label>
            <input
              id="ds-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Q1 2024 Sales"
              className="w-full max-w-sm rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
            />
          </div>

          {/* Textarea */}
          <div>
            <label
              htmlFor="csv-input"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              CSV data
            </label>
            <textarea
              id="csv-input"
              value={csv}
              onChange={(e) => {
                setCsv(e.target.value);
                setValidationResult(null);
                setSavedDataset(null);
                setSavedSummary(null);
                setError(null);
              }}
              rows={10}
              spellCheck={false}
              placeholder={"date,product,sales,price,promotion,holiday\n2024-01-01,Widget A,120,19.99,0,0\n..."}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent resize-y overflow-auto"
            />
          </div>

          {/* Hidden file input */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.txt"
            className="hidden"
            onChange={handleFileChange}
          />

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isBusy}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50"
            >
              Choose file
            </button>

            <button
              type="button"
              onClick={handleLoadSample}
              disabled={isBusy}
              className="rounded-lg border border-brand-300 bg-brand-50 px-4 py-2 text-sm font-medium text-brand-700 hover:bg-brand-100 transition-colors disabled:opacity-50"
            >
              Load sample data
            </button>

            <div className="flex-1" />

            <button
              type="button"
              onClick={handleValidate}
              disabled={isBusy || csvEmpty}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Validate
            </button>

            <button
              type="button"
              onClick={handleUpload}
              disabled={isBusy || csvEmpty}
              className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Upload &amp; Save
            </button>
          </div>

          {/* Spinner */}
          {isBusy && (
            <div className="pt-1">
              <Spinner label="Processing…" />
            </div>
          )}

          {/* Error alert */}
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 flex items-start gap-3">
              <span className="text-rose-500 mt-0.5 shrink-0">&#9888;</span>
              <p className="text-sm text-rose-700">{error}</p>
            </div>
          )}
        </div>
      </Card>

      {/* Validation report (preview only) */}
      {validationResult && !savedDataset && (
        <ValidationReport summary={validationResult} />
      )}

      {/* Success banner + post-save report */}
      {savedDataset && savedSummary && (
        <>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex-1">
              <p className="text-sm font-semibold text-emerald-800">
                Dataset &ldquo;{savedDataset.name}&rdquo; saved successfully —{" "}
                {fmt.num(savedDataset.rowCount)} rows ingested.
              </p>
            </div>
            <div className="flex gap-3 shrink-0">
              <Link
                href="/explore"
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors whitespace-nowrap"
              >
                Explore this dataset →
              </Link>
              <Link
                href="/models"
                className="rounded-lg border border-emerald-300 bg-white px-4 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-50 transition-colors"
              >
                Go to Models
              </Link>
            </div>
          </div>
          <ValidationReport summary={savedSummary} duplicatesNote />
        </>
      )}

      {/* Existing datasets */}
      <ExistingDatasets
        datasets={datasets}
        loading={datasetsLoading}
        onDelete={handleDelete}
      />

      <ConfirmModal
        open={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
        title="Delete Dataset"
        message={`Are you sure you want to delete "${pendingDelete?.name ?? ""}"? All associated sales records and saved forecasts will remain orphaned or removed. This cannot be undone.`}
        confirmLabel="Delete Dataset"
        busy={deleting}
      />
    </div>
  );
}
