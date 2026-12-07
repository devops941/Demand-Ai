/**
 * Minimal linear algebra for ordinary least squares (OLS).
 * Solves (X^T X + λI) β = X^T y via Gaussian elimination with partial pivoting.
 * A small ridge term λ keeps the normal equations well-conditioned when
 * features are collinear (e.g. many one-hot dummies).
 */

export function transpose(m: number[][]): number[][] {
  const rows = m.length;
  const cols = m[0]?.length ?? 0;
  const t: number[][] = Array.from({ length: cols }, () => new Array(rows).fill(0));
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) t[j][i] = m[i][j];
  }
  return t;
}

export function matMul(a: number[][], b: number[][]): number[][] {
  const n = a.length;
  const m = b[0].length;
  const k = b.length;
  const out: number[][] = Array.from({ length: n }, () => new Array(m).fill(0));
  for (let i = 0; i < n; i++) {
    for (let p = 0; p < k; p++) {
      const aip = a[i][p];
      if (aip === 0) continue;
      for (let j = 0; j < m; j++) out[i][j] += aip * b[p][j];
    }
  }
  return out;
}

export function matVec(a: number[][], v: number[]): number[] {
  return a.map((row) => row.reduce((s, x, j) => s + x * v[j], 0));
}

/** Solve A x = b for a square matrix A using Gaussian elimination. */
export function solve(A: number[][], b: number[]): number[] {
  const n = A.length;
  // Augmented matrix (deep copy)
  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    // Partial pivot: find row with largest abs value in this column.
    let pivot = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(M[r][col]) > Math.abs(M[pivot][col])) pivot = r;
    }
    if (Math.abs(M[pivot][col]) < 1e-12) continue; // singular column, skip
    [M[col], M[pivot]] = [M[pivot], M[col]];

    // Eliminate below
    for (let r = col + 1; r < n; r++) {
      const factor = M[r][col] / M[col][col];
      if (factor === 0) continue;
      for (let c = col; c <= n; c++) M[r][c] -= factor * M[col][c];
    }
  }

  // Back-substitution
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    if (Math.abs(M[i][i]) < 1e-12) {
      x[i] = 0;
      continue;
    }
    let sum = M[i][n];
    for (let j = i + 1; j < n; j++) sum -= M[i][j] * x[j];
    x[i] = sum / M[i][i];
  }
  return x;
}

/**
 * Ordinary least squares with optional ridge regularisation.
 * X: design matrix (rows = samples, cols = features, include an intercept
 * column of 1s yourself). y: targets. Returns coefficient vector β.
 */
export function olsFit(X: number[][], y: number[], lambda = 1e-6): number[] {
  const Xt = transpose(X);
  const XtX = matMul(Xt, X);
  const nFeat = XtX.length;
  for (let i = 0; i < nFeat; i++) XtX[i][i] += lambda; // ridge
  const Xty = matVec(Xt, y);
  return solve(XtX, Xty);
}

export function predictLinear(X: number[][], beta: number[]): number[] {
  return matVec(X, beta);
}
