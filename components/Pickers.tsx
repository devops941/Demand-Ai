"use client";

import { useEffect, useState } from "react";
import { apiGet } from "@/lib/client";
import { Dataset } from "@/lib/types";

/**
 * Shared selectors used across modules. DatasetPicker loads the dataset list
 * and reports the selected dataset (full object). ProductPicker renders a
 * product dropdown for a given list.
 */

const selectClass =
  "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500";

export function DatasetPicker({
  value,
  onChange,
  autoSelectFirst = true,
}: {
  value?: string;
  onChange: (dataset: Dataset | null) => void;
  autoSelectFirst?: boolean;
}) {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiGet<{ datasets: Dataset[] }>("/api/datasets")
      .then(({ datasets }) => {
        setDatasets(datasets);
        if (autoSelectFirst && !value && datasets.length > 0) {
          onChange(datasets[0]);
        }
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading)
    return <span className="text-sm text-slate-400">Loading datasets…</span>;
  if (error) return <span className="text-sm text-rose-600">{error}</span>;
  if (datasets.length === 0)
    return (
      <span className="text-sm text-slate-400">
        No datasets yet — upload one first.
      </span>
    );

  return (
    <select
      className={selectClass}
      value={value ?? ""}
      onChange={(e) => {
        const d = datasets.find((x) => x._id === e.target.value) ?? null;
        onChange(d);
      }}
    >
      {datasets.map((d) => (
        <option key={d._id} value={d._id}>
          {d.name} ({d.rowCount} rows)
        </option>
      ))}
    </select>
  );
}

export function ProductPicker({
  products,
  value,
  onChange,
}: {
  products: string[];
  value?: string;
  onChange: (product: string) => void;
}) {
  if (products.length === 0) return null;
  return (
    <select
      className={selectClass}
      value={value ?? products[0]}
      onChange={(e) => onChange(e.target.value)}
    >
      {products.map((p) => (
        <option key={p} value={p}>
          {p}
        </option>
      ))}
    </select>
  );
}

export { selectClass };
