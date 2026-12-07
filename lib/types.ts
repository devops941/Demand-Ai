/**
 * Shared domain types for RetailDemand AI.
 * Every module (upload, explorer, features, models, dashboard, reports)
 * depends on these contracts. Treat this file as the source of truth.
 */

/** A single raw sales observation as parsed from an uploaded CSV. */
export interface SalesRecord {
  date: string; // ISO date "YYYY-MM-DD"
  product: string;
  sales: number; // target variable (units sold)
  price: number;
  promotion: number; // 0 | 1 (promotion active flag)
  holiday: number; // 0 | 1 (holiday flag)
}

/** Expected CSV column schema. Keep in sync with lib/validation.ts. */
export const REQUIRED_COLUMNS = [
  "date",
  "product",
  "sales",
  "price",
  "promotion",
  "holiday",
] as const;

export type RequiredColumn = (typeof REQUIRED_COLUMNS)[number];

/** A validation issue found while ingesting a dataset. */
export interface ValidationIssue {
  row: number; // 1-based row index in the source file (0 = file-level)
  column: string;
  code:
    | "missing_column"
    | "missing_value"
    | "invalid_number"
    | "invalid_date"
    | "invalid_flag"
    | "duplicate_row"
    | "negative_value";
  message: string;
  severity: "error" | "warning";
}

export interface ValidationSummary {
  totalRows: number;
  validRows: number;
  errorCount: number;
  warningCount: number;
  duplicatesRemoved: number;
  issues: ValidationIssue[]; // capped sample of issues for display
}

/** Dataset metadata document (collection: datasets). */
export interface Dataset {
  _id?: string;
  name: string;
  uploadedAt: string; // ISO datetime
  rowCount: number;
  products: string[];
  dateRange: { start: string; end: string };
  columns: string[];
  status: "ready" | "invalid";
  validation: ValidationSummary;
}

/** Stored sales row document (collection: records). */
export interface RecordDoc extends SalesRecord {
  datasetId: string;
}

/** Supported forecasting model identifiers. */
export type ModelType = "seasonal_naive" | "moving_average" | "linear_regression";

export const MODEL_LABELS: Record<ModelType, string> = {
  seasonal_naive: "Seasonal Naive",
  moving_average: "Moving Average",
  linear_regression: "Linear Regression (Promotion-Aware)",
};

/** Accuracy metrics computed on a hold-out test window. */
export interface AccuracyMetrics {
  mae: number; // Mean Absolute Error
  rmse: number; // Root Mean Squared Error
  mape: number; // Mean Absolute Percentage Error (%)
  r2: number; // Coefficient of determination
  n: number; // number of test points
}

/** A single point on an actual-vs-predicted series. */
export interface ForecastPoint {
  date: string;
  actual: number | null; // null for future (out-of-sample) points
  predicted: number;
}

/** For linear regression: named coefficient weights for interpretability. */
export interface FeatureWeight {
  feature: string;
  weight: number;
}

/** Forecast result document (collection: forecasts). */
export interface Forecast {
  _id?: string;
  datasetId: string;
  datasetName: string;
  product: string;
  modelType: ModelType;
  createdAt: string;
  horizon: number; // future periods forecasted
  testFraction: number; // fraction of history held out for backtest
  metrics: AccuracyMetrics;
  series: ForecastPoint[]; // backtest + future points
  weights?: FeatureWeight[]; // linear regression only
  params: Record<string, number | string>;
}

/** Engineered feature row (used by Feature Engineering module). */
export interface FeatureRow {
  date: string;
  sales: number;
  price: number;
  promotion: number;
  holiday: number;
  trend: number; // time index 0..n-1
  dayOfWeek: number; // 0=Sun..6=Sat
  month: number; // 1..12
  lag7: number | null; // sales 7 periods ago
  rollingMean7: number | null; // trailing 7-period mean of sales
  priceChangePct: number | null; // pct change in price vs previous row
}

/** Generic API error envelope. */
export interface ApiError {
  error: string;
  details?: unknown;
}
