import {
  AccuracyMetrics,
  FeatureWeight,
  Forecast,
  ForecastPoint,
  ModelType,
  SalesRecord,
} from "../types";
import { computeMetrics } from "./metrics";
import { designRow, engineerFeatures, sortByDate } from "./features";
import { olsFit } from "./matrix";

const SEASON = 7; // weekly seasonality period
const MA_WINDOW = 7; // moving-average window

export interface ForecastInput {
  records: SalesRecord[];
  datasetId: string;
  datasetName: string;
  product: string;
  modelType: ModelType;
  horizon: number; // future periods to forecast
  testFraction: number; // 0..0.5 hold-out for backtest
}

/** Add `days` days to an ISO date, returning ISO YYYY-MM-DD. */
function addDays(iso: string, days: number): string {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Run the requested model for a single product's series. Performs a
 * chronological backtest (metrics on the held-out tail), then refits on the
 * full history and projects `horizon` future periods.
 */
export function runForecast(input: ForecastInput): Forecast {
  const { records, modelType, horizon, testFraction, product } = input;
  const sorted = sortByDate(records);
  const actuals = sorted.map((r) => r.sales);
  const dates = sorted.map((r) => r.date);
  const n = sorted.length;

  const testSize = Math.max(1, Math.min(Math.floor(n * testFraction), n - 2));
  const trainSize = n - testSize;

  let series: ForecastPoint[] = [];
  let metrics: AccuracyMetrics;
  let weights: FeatureWeight[] | undefined;
  const params: Record<string, number | string> = {
    season: SEASON,
    maWindow: MA_WINDOW,
    trainSize,
    testSize,
  };

  if (modelType === "seasonal_naive") {
    ({ series, metrics } = seasonalNaive(dates, actuals, trainSize, horizon));
  } else if (modelType === "moving_average") {
    ({ series, metrics } = movingAverage(dates, actuals, trainSize, horizon));
  } else {
    const res = linearRegression(sorted, trainSize, horizon);
    series = res.series;
    metrics = res.metrics;
    weights = res.weights;
  }

  return {
    datasetId: input.datasetId,
    datasetName: input.datasetName,
    product,
    modelType,
    createdAt: new Date().toISOString(),
    horizon,
    testFraction,
    metrics,
    series,
    weights,
    params,
  };
}

/** Seasonal naive: ŷ_t = y_{t-SEASON} (falls back to y_0 early on). */
function seasonalNaive(
  dates: string[],
  actuals: number[],
  trainSize: number,
  horizon: number
) {
  const n = actuals.length;
  const effective = [...actuals]; // extended with future predictions
  const series: ForecastPoint[] = [];
  const testActual: number[] = [];
  const testPred: number[] = [];

  for (let i = 0; i < n; i++) {
    const pred = i >= SEASON ? effective[i - SEASON] : effective[0];
    series.push({ date: dates[i], actual: actuals[i], predicted: round(pred) });
    if (i >= trainSize) {
      testActual.push(actuals[i]);
      testPred.push(pred);
    }
  }

  for (let h = 1; h <= horizon; h++) {
    const idx = n + h - 1;
    const pred = effective[idx - SEASON] ?? effective[n - 1];
    effective.push(pred);
    series.push({
      date: addDays(dates[n - 1], h),
      actual: null,
      predicted: round(pred),
    });
  }

  return { series, metrics: computeMetrics(testActual, testPred) };
}

/** Moving average: ŷ_t = mean(y_{t-w..t-1}). */
function movingAverage(
  dates: string[],
  actuals: number[],
  trainSize: number,
  horizon: number
) {
  const n = actuals.length;
  const effective = [...actuals];
  const series: ForecastPoint[] = [];
  const testActual: number[] = [];
  const testPred: number[] = [];

  const avg = (end: number) => {
    const start = Math.max(0, end - MA_WINDOW);
    let sum = 0;
    for (let k = start; k < end; k++) sum += effective[k];
    return end - start > 0 ? sum / (end - start) : effective[0];
  };

  for (let i = 0; i < n; i++) {
    const pred = i === 0 ? actuals[0] : avg(i);
    series.push({ date: dates[i], actual: actuals[i], predicted: round(pred) });
    if (i >= trainSize) {
      testActual.push(actuals[i]);
      testPred.push(pred);
    }
  }

  for (let h = 1; h <= horizon; h++) {
    const pred = avg(effective.length);
    effective.push(pred);
    series.push({
      date: addDays(dates[n - 1], h),
      actual: null,
      predicted: round(pred),
    });
  }

  return { series, metrics: computeMetrics(testActual, testPred) };
}

/**
 * Promotion-aware multiple linear regression via OLS on engineered features
 * (trend, price, promotion, holiday, lag7, rolling mean, month & day-of-week
 * dummies). Future projection assumes last-known price and no promo/holiday
 * unless the data's recent cadence suggests otherwise (kept simple: 0).
 */
function linearRegression(
  sorted: SalesRecord[],
  trainSize: number,
  horizon: number
) {
  const features = engineerFeatures(sorted);
  const n = features.length;
  const MIN = SEASON; // first SEASON rows lack lag/rolling features

  // Build full design matrix + names.
  const designed = features.map((f) => designRow(f));
  const names = designed[0]?.names ?? [];

  // Training rows: indices [MIN, trainSize) with complete features.
  const Xtrain: number[][] = [];
  const ytrain: number[] = [];
  for (let i = MIN; i < trainSize; i++) {
    Xtrain.push(designed[i].values);
    ytrain.push(features[i].sales);
  }

  // For smaller datasets where full 24-feature matrix has more columns than
  // training rows, use a compact 6-feature promotion-aware regression instead
  // of falling back to Moving Average.
  if (Xtrain.length < names.length + 1) {
    if (trainSize >= 6) {
      return compactPromotionRegression(sorted, trainSize, horizon);
    }
    return movingAverageFallback(sorted, trainSize, horizon, names);
  }

  const beta = olsFit(Xtrain, ytrain);
  const weights: FeatureWeight[] = names.map((name, j) => ({
    feature: name,
    weight: round(beta[j], 4),
  }));

  const dot = (v: number[]) => v.reduce((s, x, j) => s + x * beta[j], 0);

  const series: ForecastPoint[] = [];
  const testActual: number[] = [];
  const testPred: number[] = [];

  for (let i = 0; i < n; i++) {
    const pred = i < MIN ? features[i].sales : dot(designed[i].values);
    series.push({
      date: features[i].date,
      actual: features[i].sales,
      predicted: round(Math.max(0, pred)),
    });
    if (i >= trainSize) {
      testActual.push(features[i].sales);
      testPred.push(Math.max(0, pred));
    }
  }

  // Recursive future projection.
  const effSales = sorted.map((r) => r.sales);
  const lastDate = sorted[n - 1].date;
  const lastPrice = sorted[n - 1].price;

  for (let h = 1; h <= horizon; h++) {
    const idx = n + h - 1;
    const date = addDays(lastDate, h);
    const d = new Date(date + "T00:00:00Z");
    const lag7 = effSales[idx - SEASON] ?? effSales[effSales.length - 1];
    let rollingMean7: number | null = null;
    {
      let sum = 0;
      let cnt = 0;
      for (let k = idx - 7; k < idx; k++) {
        if (k >= 0 && effSales[k] != null) {
          sum += effSales[k];
          cnt++;
        }
      }
      rollingMean7 = cnt > 0 ? sum / cnt : effSales[effSales.length - 1];
    }
    const fRow = {
      date,
      sales: 0,
      price: lastPrice,
      promotion: 0,
      holiday: 0,
      trend: idx,
      dayOfWeek: d.getUTCDay(),
      month: d.getUTCMonth() + 1,
      lag7,
      rollingMean7,
      priceChangePct: 0,
    };
    const pred = Math.max(0, dot(designRow(fRow).values));
    effSales.push(pred);
    series.push({ date, actual: null, predicted: round(pred) });
  }

  return { series, metrics: computeMetrics(testActual, testPred), weights };
}

/**
 * Compact 6-feature promotion-aware OLS regression for smaller datasets
 * (e.g., 10–35 rows per product) where full 24-feature one-hot encoding would
 * over-parameterize the training split.
 */
function compactPromotionRegression(
  sorted: SalesRecord[],
  trainSize: number,
  horizon: number
) {
  const n = sorted.length;
  const compactNames = [
    "intercept",
    "trend",
    "price",
    "promotion",
    "holiday",
    "isWeekend",
  ];

  const toRow = (
    idx: number,
    price: number,
    promotion: number,
    holiday: number,
    date: string
  ) => {
    const dow = new Date(date + "T00:00:00Z").getUTCDay();
    const isWeekend = dow === 0 || dow === 6 ? 1 : 0;
    return [1, idx, price, promotion, holiday, isWeekend];
  };

  const Xall = sorted.map((r, i) =>
    toRow(i, r.price, r.promotion, r.holiday, r.date)
  );
  const Xtrain = Xall.slice(0, trainSize);
  const ytrain = sorted.slice(0, trainSize).map((r) => r.sales);

  const beta = olsFit(Xtrain, ytrain, 0.01);
  const weights: FeatureWeight[] = compactNames.map((name, j) => ({
    feature: name,
    weight: round(beta[j], 4),
  }));

  const dot = (v: number[]) => v.reduce((s, x, j) => s + x * beta[j], 0);

  const series: ForecastPoint[] = [];
  const testActual: number[] = [];
  const testPred: number[] = [];

  for (let i = 0; i < n; i++) {
    const pred = Math.max(0, dot(Xall[i]));
    series.push({
      date: sorted[i].date,
      actual: sorted[i].sales,
      predicted: round(pred),
    });
    if (i >= trainSize) {
      testActual.push(sorted[i].sales);
      testPred.push(pred);
    }
  }

  const lastDate = sorted[n - 1].date;
  const lastPrice = sorted[n - 1].price;
  for (let h = 1; h <= horizon; h++) {
    const date = addDays(lastDate, h);
    const pred = Math.max(0, dot(toRow(n + h - 1, lastPrice, 0, 0, date)));
    series.push({ date, actual: null, predicted: round(pred) });
  }

  return { series, metrics: computeMetrics(testActual, testPred), weights };
}

/** Fallback when there are too few rows for a stable regression fit. */
function movingAverageFallback(
  sorted: SalesRecord[],
  trainSize: number,
  horizon: number,
  names: string[]
) {
  const dates = sorted.map((r) => r.date);
  const actuals = sorted.map((r) => r.sales);
  const { series, metrics } = movingAverage(dates, actuals, trainSize, horizon);
  const weights: FeatureWeight[] = names.map((name) => ({
    feature: name,
    weight: 0,
  }));
  return { series, metrics, weights };
}

function round(x: number, dp = 2): number {
  const f = Math.pow(10, dp);
  return Math.round(x * f) / f;
}
