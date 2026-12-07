import { AccuracyMetrics } from "../types";

/**
 * Compute standard forecast accuracy metrics comparing actual vs predicted.
 * Arrays must be the same length and non-empty.
 */
export function computeMetrics(
  actual: number[],
  predicted: number[]
): AccuracyMetrics {
  const n = Math.min(actual.length, predicted.length);
  if (n === 0) {
    return { mae: 0, rmse: 0, mape: 0, r2: 0, n: 0 };
  }

  let absErr = 0;
  let sqErr = 0;
  let apeSum = 0;
  let apeCount = 0;
  let sumActual = 0;

  for (let i = 0; i < n; i++) {
    const a = actual[i];
    const p = predicted[i];
    const e = a - p;
    absErr += Math.abs(e);
    sqErr += e * e;
    sumActual += a;
    if (a !== 0) {
      apeSum += Math.abs(e / a);
      apeCount++;
    }
  }

  const mae = absErr / n;
  const rmse = Math.sqrt(sqErr / n);
  const mape = apeCount > 0 ? (apeSum / apeCount) * 100 : 0;

  // R^2 = 1 - SS_res / SS_tot
  const meanActual = sumActual / n;
  let ssTot = 0;
  for (let i = 0; i < n; i++) {
    const d = actual[i] - meanActual;
    ssTot += d * d;
  }
  const r2 = ssTot === 0 ? 0 : 1 - sqErr / ssTot;

  return {
    mae: round(mae),
    rmse: round(rmse),
    mape: round(mape),
    r2: round(r2),
    n,
  };
}

function round(x: number, dp = 3): number {
  const f = Math.pow(10, dp);
  return Math.round(x * f) / f;
}
