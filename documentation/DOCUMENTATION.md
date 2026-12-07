# RetailDemand AI — Promotion-Aware Product Sales Forecasting Engine

> **Single-Source Comprehensive Technical Blueprint & Final Year Project Documentation**  
> **Domain:** Business & Economics (Retail Demand Analytics & Machine Learning)  
> **Implemented Stack:** Next.js 15 (App Router, TypeScript), React 19, Tailwind CSS, Recharts, PapaParse, MongoDB Atlas  
> **Original Topic Reference Stack:** Python 3, Pandas, NumPy, SciPy, statsmodels, scikit-learn, FastAPI, Streamlit/Next.js, SQLite/MongoDB  

---

## Document Metadata & Verification Legend

| Field | Value |
|---|---|
| **Project Title** | RetailDemand AI – Promotion-Aware Product Sales Forecasting Engine (Topic #41) |
| **Domain** | Business & Economics |
| **Primary Implemented Stack** | Next.js 15.1.3, React 19, TypeScript 5.7, Tailwind CSS 3.4, Recharts 2.15, MongoDB Node Driver 6.12 |
| **Database** | MongoDB Atlas (`retaildemand_ai`: `datasets`, `records`, `forecasts`) |
| **Student Name(s) / Roll No** | `[NOT PROVIDED]` |
| **College / University Name** | `[NOT PROVIDED]` |
| **Department** | `[NOT PROVIDED]` |
| **Project Guide** | `[NOT PROVIDED]` |
| **Academic Year / Semester** | `[NOT PROVIDED]` |

**Notation Used Throughout This Document:**
- **Confirmed (Topic Sheet):** Requirement explicitly stated in the uploaded project specification (`41. RetailDemand AI – Promotion-Aware Product Sales Forecasting Engine`).
- **Confirmed (Implemented Codebase):** Behavior, schema, API, or UI directly verified in the workspace source files.
- **Recommended / Optional:** Engineering best-practice design (such as multi-user Authentication/RBAC) recommended for production or future academic extension, not yet implemented in the current open-workspace build.
- **`[NOT PROVIDED]`:** Academic or organizational metadata not present in the uploaded specification or codebase.

---

## 1. Project Overview and Introduction

### 1.1 Background
In modern retail and consumer packaged goods (CPG) operations, product demand is rarely stationary. Daily unit sales fluctuate sharply in response to **pricing changes**, **promotional campaigns** (discounts, temporary price reductions, featured placements), **public/calendar holidays**, and **weekly/monthly seasonality**. Conventional spreadsheet-based averages fail to separate baseline demand from promotional lift, causing either costly **stockouts** during promotional peaks or **excess inventory** and spoilage after campaigns end.

### 1.2 Project Summary
**RetailDemand AI** is an end-to-end, promotion-aware product sales forecasting web application built to guide users from raw CSV ingestion and automated data validation through historical trend exploration, temporal/promotional feature engineering, multi-model forecasting with chronological backtesting, side-by-side accuracy benchmarking, and executive report generation.

### 1.3 Stack Alignment Note (Topic Sheet vs. Implemented System)
- **Confirmed (Topic Sheet):** The original project topic sheet describes a Python-centered concept using Python 3, Pandas/NumPy, statsmodels/scikit-learn, FastAPI, and Streamlit or React/Next.js backed by SQLite or MongoDB.
- **Confirmed (Implemented Codebase):** The delivered production application implements the **full-stack Next.js 15 + TypeScript + MongoDB Atlas** architecture (explicitly listed as the rich web interface + persistent multi-user database option in the topic sheet), with an in-house TypeScript statistical and OLS regression engine (`lib/forecast/`) that executes feature engineering, matrix ridge-regularized Ordinary Least Squares (`(X^T X + λI)β = X^T y`), seasonal naive baselines, moving averages, and accuracy metrics natively inside Next.js API routes without requiring a separate Python microservice.

---

## 2. Problem Statement and Objectives

### 2.1 Problem Statement
- **Confirmed (Topic Sheet):** In the business & economics domain, sales, pricing, promotion, and holiday data are frequently recorded across manual observations, spreadsheets, historical datasets, or separate systems. This fragmentation makes it difficult to process information consistently, validate data quality, compare forecasting models, and identify demand patterns that support timely inventory and pricing decisions.

### 2.2 Project Objectives
1. **Promotion-Aware Demand Forecasting:** Build a working full-stack application that forecasts product demand while explicitly accounting for **price**, **promotions**, **holidays**, and **seasonality**.
2. **Reliable Data Ingestion & Validation:** Design a strict, transparent CSV ingestion pipeline with clear row- and file-level validation messages and automated handling for missing, duplicate, negative, or invalid values.
3. **Reusable Analytical & ML Modules:** Implement feature engineering (`lag7`, `rollingMean7`, `trend`, calendar dummies, `priceChangePct`), statistical baselines (`Seasonal Naive`, `Moving Average`), and promotion-aware regression (`Linear Regression` with compact fallback for small datasets) as clean, modular, reusable components.
4. **Interactive Exploration & Benchmarking:** Provide interactive Recharts visualizations for historical trends, engineered features, multi-model forecast overlays, and accuracy leaderboards (`MAE`, `RMSE`, `MAPE`, `R²`).
5. **Persistent Storage & Executive Reporting:** Persist datasets, cleaned sales records, and forecast runs in MongoDB Atlas, and aggregate per-product promotion lift and best-model summaries into exportable CSV/JSON/Print reports.

---

## 3. Existing System and Proposed System

### 3.1 Existing System (Manual / Naive Forecasting)
| Aspect | Limitation in Existing Practice |
|---|---|
| **Data Storage** | Scattered CSVs and Excel spreadsheets with inconsistent date formats and duplicate rows. |
| **Data Quality** | Manual spot-checking; invalid flags, negative prices/sales, or missing cells silently corrupt averages. |
| **Forecasting Logic** | Simple last-period or flat moving averages that ignore price elasticity, promotion lift, and holidays. |
| **Model Comparison** | No standardized chronological hold-out backtest or unified `MAE`/`RMSE`/`MAPE`/`R²` comparison. |
| **Reporting** | Manual copy-paste into slides/tables to estimate promotion uplift. |

### 3.2 Proposed System (RetailDemand AI)
| Aspect | Improvement in Proposed System |
|---|---|
| **Centralized Persistence** | All datasets, cleaned records, and model runs stored in **MongoDB Atlas** (`datasets`, `records`, `forecasts`). |
| **Automated Validation Gate** | `validateDataset()` checks required headers, ISO/parseable dates, non-negative numbers, `0/1` flags, and deduplicates `(date, product)` pairs before persistence. |
| **Promotion-Aware Modeling** | OLS Linear Regression with ridge regularization learns explicit weights for `price`, `promotion`, `holiday`, `trend`, `lag7`, `rollingMean7`, `month`, and `dayOfWeek` (with automatic 6-feature compact regression for smaller datasets). |
| **Chronological Backtesting** | Configurable hold-out window (`5%–50%`, default `20%`) evaluates out-of-sample `MAE`, `RMSE`, `MAPE`, and `R²` before projecting `1–90` future days. |
| **Unified Executive UI** | 6-stage Royal Indigo & Gold web workspace with interactive charts, custom confirmation modals (`ConfirmModal`), and one-click CSV/JSON/Print reports. |

---

## 4. Project Scope and Applications

### 4.1 Project Scope
- **In Scope (Implemented):**
  - CSV upload via file picker, paste, or built-in synthetic sample loader (`2,920` rows across 4 retail SKUs).
  - Row-level validation preview (`preview: true`) and MongoDB persistence (`preview: false`).
  - Per-product historical trend exploration with `All / 180d / 90d` windows and daily/weekly resampling.
  - Feature matrix generation and CSV export.
  - Execution, persistence, inspection, and deletion of 3 forecasting models (`seasonal_naive`, `moving_average`, `linear_regression`).
  - Side-by-side accuracy benchmarking and executive report export (CSV, JSON, Print).
- **Out of Scope / Future Scope:**
  - Multi-user authentication & RBAC (`[NOT PROVIDED]` in current build; recommended architecture included in Section 19).
  - Real-time POS/ERP webhook ingestion, deep-learning/XGBoost external Python sidecar, and automated promotion-calendar optimization.

### 4.2 Real-World Applications
1. **Supermarkets & FMCG Retailers:** Planning stock replenishment ahead of weekend discounts and festive holidays.
2. **E-Commerce Merchandising:** Estimating unit uplift from flash sales and price reductions.
3. **Supply Chain & Procurement:** Reducing safety-stock over-ordering by separating baseline demand from temporary promo spikes.
4. **Academic & Business Economics Research:** Demonstrating price elasticity and promotional lift quantification on time-series retail data.

---

## 5. Complete Functional and Non-Functional Requirements

### 5.1 Functional Requirements

| ID | Module | Requirement Description | Status |
|---|---|---|---|
| **FR-01** | Upload & Validate | Accept CSV via file upload, text paste, or `/api/sample` generator. | Implemented |
| **FR-02** | Upload & Validate | Validate presence of 6 required columns: `date`, `product`, `sales`, `price`, `promotion`, `holiday`. | Implemented |
| **FR-03** | Upload & Validate | Validate date format, non-negative numeric `sales`/`price`, binary `0/1` flags, and remove duplicate `(date, product)` rows. | Implemented |
| **FR-04** | Upload & Validate | Support dry-run validation (`preview: true`) and MongoDB persistence (`datasets` + `records`). | Implemented |
| **FR-05** | Upload & Validate | List uploaded datasets and allow safe deletion via `ConfirmModal` (`DELETE /api/datasets/[id]`). | Implemented |
| **FR-06** | Trend Explorer | Filter historical records by dataset, product, and time window (`All`, `180d`, `90d`). | Implemented |
| **FR-07** | Trend Explorer | Toggle daily vs. weekly resampled series and overlay promotion/holiday markers on sales & price charts. | Implemented |
| **FR-08** | Feature Engineering | Compute `trend`, `dayOfWeek`, `month`, `lag7`, `rollingMean7`, and `priceChangePct` per product. | Implemented |
| **FR-09** | Feature Engineering | Visualize `sales` vs `rollingMean7` & `lag7`, display feature matrix table, and export features as CSV. | Implemented |
| **FR-10** | Model Management | Configure `modelType`, `horizon` (`1–90`), and `testFraction` (`5%–50%`) and execute single or batch (all 3) forecasts. | Implemented |
| **FR-11** | Model Management | Persist forecast results (`metrics`, `series`, `weights`, `params`) in MongoDB `forecasts` collection. | Implemented |
| **FR-12** | Model Management | Display Linear Regression feature coefficients and delete saved forecast runs via `ConfirmModal`. | Implemented |
| **FR-13** | Accuracy Dashboard | Compare latest saved runs per model on `MAE`, `RMSE`, `MAPE`, `R²` via bar charts, overlay line charts, and leaderboard. | Implemented |
| **FR-14** | Executive Reports | Aggregate per-product total/avg sales, avg price, promo/holiday days, `promoLiftPct`, and best model (`GET /api/reports/[id]`). | Implemented |
| **FR-15** | Executive Reports | Export consolidated report as CSV, JSON, or print-friendly layout (`window.print()`). | Implemented |

### 5.2 Non-Functional Requirements

| ID | Category | Requirement | Implementation / Target |
|---|---|---|---|
| **NFR-01** | Performance | API responses for dataset/feature/forecast queries should complete within 1–3 seconds for typical datasets (<10,000 rows). | Indexed MongoDB queries (`datasetId`, `product`, `date`) + `maxDuration = 60` on heavy routes. |
| **NFR-02** | Reliability | Zero unhandled promise rejections or raw stack traces exposed to clients. | Centralized `handler()` wrapper in `lib/api.ts` + singleton MongoDB connection pool in `lib/mongodb.ts`. |
| **NFR-03** | Usability | Responsive, accessible UI with clear empty states, loading spinners, and non-blocking modal confirmations. | `ConfirmModal` (`Escape`/backdrop close), `Spinner`, `EmptyState`, `Plus Jakarta Sans` typography. |
| **NFR-04** | Maintainability | Strong TypeScript contracts shared across frontend, API routes, and forecasting engine. | Single source of truth in `lib/types.ts`; `npx tsc --noEmit` enforces zero type errors. |
| **NFR-05** | Portability | Configurable database connection via environment variables without code changes. | `.env.local` (`MONGODB_URI`, `MONGODB_DB`). |
| **NFR-06** | Security | Prevent browser-native blocking dialogs and sanitize/validate all ingested CSV inputs server-side. | Server-side `validateDataset()` + parameterized MongoDB queries; Auth/RBAC marked for future phase. |

---

## 6. Complete User Roles and Permissions

### 6.1 Current Implementation (Open Single-Workspace Mode)
- **Confirmed (Implemented Codebase):** The current application operates in an **open single-workspace mode** without login or role enforcement. Any user accessing the application can upload datasets, explore trends, engineer features, run/delete forecasts, and export reports.

### 6.2 Recommended Multi-User Role Matrix (Future / Optional Enhancement)
To satisfy enterprise multi-user requirements mentioned in the topic sheet (`"MongoDB or PostgreSQL when persistent multi-user data is needed"`), the following Role-Based Access Control (RBAC) matrix is recommended:

| Permission / Action | Admin | Demand Analyst | Business Viewer |
|---|:---:|:---:|:---:|
| Upload & Validate CSV Datasets | Yes | Yes | No |
| Delete Datasets | Yes | Own Datasets | No |
| Explore Trends & Feature Matrix | Yes | Yes | Yes |
| Run & Save Forecast Models | Yes | Yes | No |
| Delete Saved Forecast Runs | Yes | Own Forecasts | No |
| View Accuracy Dashboard & Reports | Yes | Yes | Yes |
| Export CSV / JSON / Print Reports | Yes | Yes | Yes |
| Manage Users & System Config | Yes | No | No |

---

## 7. All Modules and Submodules with Detailed Features

| Module ID | Module Name | Route / File | Submodules & Detailed Features |
|---|---|---|---|
| **MOD-01** | **Overview & Navigation Shell** | `/` (`app/page.tsx`), `components/Nav.tsx` | Royal Navy sidebar with numbered pipeline links (`01`–`06`), MongoDB Atlas status indicator, Hero CTA card, and 6-card module launcher. |
| **MOD-02** | **Dataset Upload & Validation** | `/upload` (`app/upload/page.tsx`) | (a) CSV File Picker & Textarea Input, (b) Sample Data Loader (`/api/sample`), (c) Dry-run Validation Preview, (d) Validation Report (Total/Valid/Errors/Warnings/Duplicates + Issue Table), (e) Existing Datasets Manager with `ConfirmModal` delete. |
| **MOD-03** | **Historical Trend Explorer** | `/explore` (`app/explore/page.tsx`) | (a) Dataset & Product Pickers, (b) Summary KPI Cards (Total Sales, Avg Daily, Avg Price, Promo/Holiday Days), (c) Time Range (`All`, `180d`, `90d`) & Weekly Resampling Toggle, (d) Sales + Price dual-context charts & Promo/Holiday scatter markers, (e) Historical Records Table. |
| **MOD-04** | **Feature Engineering & Pre-processing** | `/features` (`app/features/page.tsx`) | (a) Feature KPIs (Feature Rows, Avg 7-Day Rolling Mean, Price Change Events, Promo/Holiday Flags), (b) `Sales vs Rolling Mean (7d) & Lag-7` Chart (`60d`/`120d`/`365d`), (c) Engineered Feature Matrix Table, (d) Features CSV Export. |
| **MOD-05** | **Prediction Model Management** | `/models` (`app/models/page.tsx`) | (a) Model Configurator (`Linear Regression`, `Seasonal Naive`, `Moving Average`, Horizon `1–90`, Hold-out `10%–40%`), (b) Single & Batch ("Run All 3 Models") Execution, (c) Accuracy KPIs (`MAPE`, `RMSE`, `MAE`, `R²`), (d) Backtest + Future Projection Chart, (e) Linear Regression Feature Weights Bar Chart, (f) Saved Forecast Runs Table with `ConfirmModal` delete. |
| **MOD-06** | **Forecast Comparison & Accuracy Dashboard** | `/dashboard` (`app/dashboard/page.tsx`) | (a) Best-Model KPI Banner, (b) One-click "Benchmark All 3 Models", (c) Error Comparison Bar Chart (`MAPE`, `RMSE`, `MAE`), (d) Multi-Model Forecast Overlay Line Chart, (e) Accuracy Leaderboard Table. |
| **MOD-07** | **Executive Report Generation** | `/reports` (`app/reports/page.tsx`) | (a) Overall Dataset KPIs, (b) Promotion Uplift (%) by Product Bar Chart, (c) Product Demand & Best Model Summary Table, (d) Export CSV, Export JSON, and Print Report (`window.print()`). |
| **MOD-08** | **Shared UI & Modal System** | `components/ui.tsx`, `components/Pickers.tsx`, `components/Modal.tsx` | `Card`, `CardHeader`, `StatCard`, `Badge`, `Spinner`, `EmptyState`, `PageHeader`, `DatasetPicker`, `ProductPicker`, `Modal`, `ConfirmModal`. |

---

## 8. Module-Wise Functionalities and Business Logic

### 8.1 Validation Business Logic (`lib/validation.ts`)
1. **Header Check:** Verifies all 6 `REQUIRED_COLUMNS` (`date`, `product`, `sales`, `price`, `promotion`, `holiday`) exist (case-trimmed). Missing columns produce a file-level `missing_column` error.
2. **Row-Level Parsing & Coercion:**
   - `date`: Normalizes `YYYY-MM-DD` or parseable date strings to ISO `YYYY-MM-DD`; invalid dates log `invalid_date` error.
   - `product`: Trimmed non-empty string; empty logs `missing_value` error.
   - `sales` & `price`: Parsed as finite numbers; non-numeric logs `invalid_number`, `< 0` logs `negative_value`.
   - `promotion` & `holiday`: Accepts `0`, `1`, `true`, `false`, `yes`, `no` (case-insensitive); invalid values log `invalid_flag` warning and default to `0`.
3. **Deduplication:** Tracks `${date}::${product}` keys; duplicate rows are dropped, `duplicatesRemoved` is incremented, and a `duplicate_row` warning is recorded.

### 8.2 Feature Engineering Business Logic (`lib/forecast/features.ts`)
Given chronologically sorted records `sorted[0..n-1]` for one product:
- `trend` $= i$ (time index `0..n-1`)
- `dayOfWeek` $= \text{UTC day } (0=\text{Sun} \dots 6=\text{Sat})$
- `month` $= \text{UTC month } (1 \dots 12)$
- `lag7` $= \text{sales}[i-7]$ for $i \ge 7$, else `null`
- `rollingMean7` $= \frac{1}{7} \sum_{k=i-7}^{i-1} \text{sales}[k]$ for $i \ge 7$, else `null`
- `priceChangePct` $= \frac{\text{price}[i] - \text{price}[i-1]}{\text{price}[i-1]} \times 100$ for $i \ge 1$, else `null`

### 8.3 Forecasting & Backtesting Business Logic (`lib/forecast/models.ts`)
1. **Chronological Split:**
   $$\text{testSize} = \max\left(1, \min\left(\lfloor n \times \text{testFraction} \rfloor, n - 2\right)\right), \quad \text{trainSize} = n - \text{testSize}$$
2. **Seasonal Naive (`seasonal_naive`):** $\hat{y}_t = y_{t-7}$ (falls back to $y_0$ for $t < 7$); recursive for future horizon.
3. **Moving Average (`moving_average`):** $\hat{y}_t = \frac{1}{\min(7, t)} \sum_{k=\max(0, t-7)}^{t-1} y_k$; recursive for future horizon.
4. **Promotion-Aware Linear Regression (`linear_regression`):**
   - **Full Mode** (when `trainSize - 7 >= 25`): Solves ridge-regularized OLS $(X^T X + \lambda I)\beta = X^T y$ ($\lambda = 10^{-6}$) on 24 features (`intercept`, `trend`, `price`, `promotion`, `holiday`, `lag7`, `rollingMean7`, 11 `month` dummies, 6 `dayOfWeek` dummies).
   - **Compact Mode** (when `trainSize - 7 < 25` and `trainSize >= 6`, e.g., 14-day datasets): Fits a 6-feature ridge-regularized OLS ($\lambda = 0.01$) on `intercept`, `trend`, `price`, `promotion`, `holiday`, `isWeekend` across all `trainSize` rows so promotion/holiday/price signals are always learned without falling back to Moving Average.
   - **Degenerate Guard** (`trainSize < 6`): Falls back to Moving Average.
5. **Accuracy Metrics (`lib/forecast/metrics.ts`):** Computes `MAE`, `RMSE`, `MAPE` (%), and `R²` on the held-out `testSize` window.

### 8.4 Reporting Business Logic (`app/api/reports/[id]/route.ts`)
- **Promo Lift %:**
  $$\text{promoLiftPct} = \frac{\overline{\text{sales}}_{\text{promo}=1} - \overline{\text{sales}}_{\text{promo}=0}}{\overline{\text{sales}}_{\text{promo}=0}} \times 100$$
- **Best Model Selection:** Selects the saved forecast with the lowest `MAPE` per product and computes `avgBestMape` across all products.

---

## 9. Complete End-to-End Project Workflow

1. **Ingest:** User navigates to `/upload`, uploads a CSV (or loads the built-in sample), previews validation issues, and persists clean rows to MongoDB (`datasets` + `records`).
2. **Explore:** User opens `/explore` to inspect historical sales trends, price movements, and promo/holiday spikes per product.
3. **Engineer:** User opens `/features` to inspect generated `lag7`, `rollingMean7`, calendar, and `priceChangePct` features and optionally export the feature matrix CSV.
4. **Model & Backtest:** User opens `/models`, sets `horizon` and `testFraction`, and runs **Linear Regression (Promotion-Aware)**, **Seasonal Naive**, and **Moving Average**, persisting runs to `forecasts`.
5. **Benchmark:** User opens `/dashboard` to compare `MAE`, `RMSE`, `MAPE`, and `R²` side by side and identify the best-performing model per product.
6. **Report:** User opens `/reports` to review consolidated promotion lift and best-model summaries, and exports CSV, JSON, or Print output.

---

## 10. User-Wise Workflows and System Process Flows

### 10.1 Primary Workflow (Demand Analyst / Current Open-Workspace User)
1. **Upload & Validate:** Select CSV → Click *Validate only* → Review `ValidationSummary` → Click *Upload & Save* → Stored in MongoDB.
2. **Explore & Verify:** Select Dataset & Product → Toggle `90d`/`180d`/`All` & Weekly Resampling → Inspect promo/holiday scatter points.
3. **Feature Inspection:** Review `14`-day or `730`-day engineered matrix → Click *Export Features CSV* if needed → Click *Train Models →*.
4. **Model Execution:** Select `horizon` (`14`) and `testFraction` (`20%`) → Click *Run All 3 Models* → Inspect `MAPE`/`RMSE`/`MAE`/`R²` and feature weights.
5. **Decision & Reporting:** Open `/dashboard` for multi-model overlay → Open `/reports` → Export CSV/JSON or Print for stakeholders.

### 10.2 Recommended Future Workflows (With RBAC Enabled)
- **Admin:** Sign in → Manage users/datasets → Audit stored datasets and forecasts → Delete obsolete datasets via `ConfirmModal`.
- **Business Viewer:** Sign in → View `/explore`, `/dashboard`, and `/reports` (read-only) → Export executive reports without modifying models or datasets.

---

## 11. Recommended Technology Stack with Technical Justification

| Layer | Implemented Technology | Technical Justification | Original Topic Sheet Reference |
|---|---|---|---|
| **Frontend Framework** | **Next.js 15.1.3 (App Router) + React 19** | Hybrid SSR/client rendering, built-in API routes, zero-config routing, fast production bundling. | React.js / Next.js (rich web UI) or Streamlit |
| **Language** | **TypeScript 5.7** | End-to-end type safety across UI components, API envelopes, and ML math (`lib/types.ts`). | Python 3 |
| **Styling** | **Tailwind CSS 3.4** | Rapid, consistent Royal Indigo/Gold design system with responsive grid & print utilities. | CSS / Streamlit |
| **Data Visualization** | **Recharts 2.15** | Composable React SVG charts (`LineChart`, `BarChart`, `ScatterChart`, `ResponsiveContainer`) with interactive tooltips. | Matplotlib, Plotly |
| **CSV Parsing** | **PapaParse 5.4** | Battle-tested RFC-4180 CSV parser supporting header trimming and empty-line skipping. | Pandas `read_csv` |
| **Analytics & ML Engine** | **Custom TypeScript Engine (`lib/forecast/`)** | Zero-latency OLS ridge regression, lag/rolling features, and backtesting inside Node.js without cross-service IPC overhead. | Pandas, NumPy, SciPy, statsmodels, scikit-learn |
| **Backend API** | **Next.js Route Handlers (`app/api/**`)** | RESTful JSON endpoints co-located with the UI, wrapped in centralized error handling (`lib/api.ts`). | FastAPI + Uvicorn |
| **Database** | **MongoDB Atlas (`mongodb` 6.12)** | Flexible document storage for nested `validation` summaries, `series` arrays, and `weights`, with indexed `records` queries. | SQLite / MongoDB / PostgreSQL |
| **Deployment** | **Node.js / Vercel / Docker** | Single deployable Next.js artifact (`npm run build && npm run start`). | Uvicorn + Docker |

---

## 12. Complete System Architecture

RetailDemand AI follows a **three-tier monolithic full-stack architecture** inside Next.js App Router:
1. **Presentation Tier (Client Components + Tailwind + Recharts):** 7 App Router pages (`app/**/page.tsx`) consuming typed fetch helpers (`lib/client.ts`) and shared UI primitives (`components/`).
2. **Application & ML Tier (Next.js Route Handlers + Domain Services):** REST API handlers (`app/api/**/route.ts`) orchestrating CSV validation (`lib/validation.ts`), feature engineering (`lib/forecast/features.ts`), OLS matrix math (`lib/forecast/matrix.ts`), forecasting models (`lib/forecast/models.ts`), and accuracy metrics (`lib/forecast/metrics.ts`).
3. **Persistence Tier (MongoDB Atlas):** Singleton pooled `MongoClient` (`lib/mongodb.ts`) and typed repository layer (`lib/repo.ts`) managing `datasets`, `records`, and `forecasts` collections.

---

## 13. Frontend Architecture and Folder Structure

```text
d:\collage projects\DemandAi\
├── app/
│   ├── globals.css                 # Tailwind base, radial royal background, tabular-nums, scrollbars
│   ├── layout.tsx                  # RootLayout with Plus Jakarta Sans font & Nav sidebar
│   ├── page.tsx                    # / (Overview & 6-module launcher)
│   ├── upload/page.tsx             # /upload (CSV Upload, Validation Preview, Dataset Manager)
│   ├── explore/page.tsx            # /explore (Historical Trend Explorer & Price/Promo/Holiday charts)
│   ├── features/page.tsx           # /features (Feature Engineering Matrix & CSV Export)
│   ├── models/page.tsx             # /models (Model Configurator, Run All, Weights, Saved Runs)
│   ├── dashboard/page.tsx          # /dashboard (Multi-Model Accuracy Comparison & Overlay)
│   └── reports/page.tsx            # /reports (Executive Report, Promo Lift, CSV/JSON/Print)
├── components/
│   ├── Nav.tsx                     # Royal Navy sidebar with SVG icons & MongoDB status badge
│   ├── Pickers.tsx                 # DatasetPicker & ProductPicker client selectors
│   ├── Modal.tsx                   # Reusable Modal & ConfirmModal (replaces browser alert/confirm)
│   └── ui.tsx                      # Card, CardHeader, StatCard, Badge, Spinner, EmptyState, PageHeader
└── lib/
    └── client.ts                   # apiGet, apiPost, apiDelete, fmt (num/pct formatters)
```

---

## 14. Backend Architecture and Folder Structure

```text
d:\collage projects\DemandAi\
├── app/api/
│   ├── sample/route.ts                     # GET  /api/sample
│   ├── datasets/route.ts                   # GET  /api/datasets
│   ├── datasets/upload/route.ts            # POST /api/datasets/upload
│   ├── datasets/[id]/route.ts              # GET, DELETE /api/datasets/[id]
│   ├── datasets/[id]/features/route.ts     # GET  /api/datasets/[id]/features?product=...
│   ├── forecast/route.ts                   # POST /api/forecast
│   ├── forecasts/route.ts                  # GET  /api/forecasts?datasetId=...
│   ├── forecasts/[id]/route.ts             # DELETE /api/forecasts/[id]
│   └── reports/[id]/route.ts               # GET  /api/reports/[id]
├── lib/
│   ├── api.ts                              # ok(), fail(), handler() error-catching wrapper
│   ├── mongodb.ts                          # Global-cached MongoClient, getDb(), getCollection()
│   ├── repo.ts                             # CRUD + index creation for datasets, records, forecasts
│   ├── sampleData.ts                       # Synthetic 2-year (2,920-row) retail demand generator
│   ├── types.ts                            # Shared TypeScript interfaces & constants
│   ├── validation.ts                       # CSV schema, type, flag & deduplication validator
│   └── forecast/
│       ├── index.ts                        # Barrel exports
│       ├── features.ts                     # sortByDate(), engineerFeatures(), designRow()
│       ├── matrix.ts                       # transpose(), matMul(), matVec(), solve(), olsFit()
│       ├── metrics.ts                      # computeMetrics() -> MAE, RMSE, MAPE, R²
│       └── models.ts                       # runForecast(), seasonalNaive(), movingAverage(), linearRegression()
└── scripts/
    └── seed.ts                             # Idempotent CLI seed script (`npm run seed`)
```

---

## 15. Database Architecture and Complete Schema

**Database Name:** `retaildemand_ai` (MongoDB Atlas)  
**Indexes (`lib/repo.ts`):**
- `records`: `{ datasetId: 1, product: 1, date: 1 }`
- `forecasts`: `{ datasetId: 1, createdAt: -1 }`

### 15.1 Collection: `datasets`
Stores metadata and validation summary for each uploaded CSV.
```json
{
  "_id": "ObjectId",
  "name": "string",
  "uploadedAt": "ISO-8601 string",
  "rowCount": "number",
  "products": ["string"],
  "dateRange": { "start": "YYYY-MM-DD", "end": "YYYY-MM-DD" },
  "columns": ["string"],
  "status": "ready | invalid",
  "validation": {
    "totalRows": "number",
    "validRows": "number",
    "errorCount": "number",
    "warningCount": "number",
    "duplicatesRemoved": "number",
    "issues": [
      {
        "row": "number",
        "column": "string",
        "code": "missing_column | missing_value | invalid_number | invalid_date | invalid_flag | duplicate_row | negative_value",
        "message": "string",
        "severity": "error | warning"
      }
    ]
  }
}
```

### 15.2 Collection: `records`
Stores cleaned, deduplicated daily observations linked to a dataset.
```json
{
  "_id": "ObjectId",
  "datasetId": "string (references datasets._id)",
  "date": "YYYY-MM-DD",
  "product": "string",
  "sales": "number",
  "price": "number",
  "promotion": "0 | 1",
  "holiday": "0 | 1"
}
```

### 15.3 Collection: `forecasts`
Stores trained model outputs, backtest accuracy metrics, series points, and regression weights.
```json
{
  "_id": "ObjectId",
  "datasetId": "string (references datasets._id)",
  "datasetName": "string",
  "product": "string",
  "modelType": "seasonal_naive | moving_average | linear_regression",
  "createdAt": "ISO-8601 string",
  "horizon": "number (1..90)",
  "testFraction": "number (0.05..0.5)",
  "metrics": { "mae": "number", "rmse": "number", "mape": "number", "r2": "number", "n": "number" },
  "series": [{ "date": "YYYY-MM-DD", "actual": "number | null", "predicted": "number" }],
  "weights": [{ "feature": "string", "weight": "number" }],
  "params": { "season": 7, "maWindow": 7, "trainSize": "number", "testSize": "number" }
}
```

---

## 16. Entity Relationships and Data Dictionary

- **`datasets` (1) $\rightarrow$ (N) `records`:** Linked via `records.datasetId = datasets._id.toString()`. Deleting a dataset cascades to delete all matching `records` and `forecasts` (`deleteDataset()` in `lib/repo.ts`).
- **`datasets` (1) $\rightarrow$ (N) `forecasts`:** Linked via `forecasts.datasetId = datasets._id.toString()`.

| Collection | Field | Type | Constraints / Notes |
|---|---|---|---|
| `datasets` | `_id` | `ObjectId` | Primary key (serialized to `string` in API responses). |
| `datasets` | `name` | `string` | Human-readable dataset label. |
| `datasets` | `rowCount` | `number` | Count of valid, deduplicated rows stored in `records`. |
| `datasets` | `status` | `string` | `"ready"` if `rowCount > 0`, else `"invalid"`. |
| `records` | `datasetId` | `string` | Foreign key to `datasets._id`. Indexed. |
| `records` | `date` | `string` | Normalized ISO date `YYYY-MM-DD`. |
| `records` | `sales` | `number` | Non-negative target units sold. |
| `records` | `price` | `number` | Non-negative unit price. |
| `records` | `promotion` | `number` | Binary `0` or `1`. |
| `records` | `holiday` | `number` | Binary `0` or `1`. |
| `forecasts` | `modelType` | `string` | `"seasonal_naive" \| "moving_average" \| "linear_regression"`. |
| `forecasts` | `metrics.mape` | `number` | Mean Absolute Percentage Error (%). Used to rank best model. |
| `forecasts` | `series[].actual` | `number \| null` | `null` for out-of-sample future horizon points. |

---

## 17. Complete API Specification with Endpoints and Request/Response Examples

All endpoints return JSON and use HTTP `400`/`404`/`422`/`500` with `{ "error": "...", "details"?: ... }` on failure.

### 17.1 `GET /api/sample`
- **Response (`200`):** `{ "csv": "date,product,sales,price,promotion,holiday\n...", "filename": "sample_retail_demand.csv" }`

### 17.2 `GET /api/datasets`
- **Response (`200`):** `{ "datasets": [ { "_id": "...", "name": "Sample Retail Demand (synthetic)", "rowCount": 2920, "products": ["Cola 500ml", ...], ... } ] }`

### 17.3 `POST /api/datasets/upload`
- **Request:** `{ "name": "Vasanth", "csv": "date,product,sales,price,promotion,holiday\n...", "preview": false }`
- **Response (`200` preview):** `{ "summary": { "totalRows": 28, "validRows": 28, "errorCount": 0, "warningCount": 0, "duplicatesRemoved": 0, "issues": [] } }`
- **Response (`200` persisted):** `{ "dataset": { "_id": "...", "name": "Vasanth", "rowCount": 28, ... }, "summary": { ... } }`

### 17.4 `GET /api/datasets/[id]` & `DELETE /api/datasets/[id]`
- **GET Response (`200`):** `{ "dataset": { ... }, "records": [ { "date": "2026-11-24", "product": "Cola 500ml", "sales": 120, "price": 1.75, "promotion": 0, "holiday": 0 } ] }`
- **DELETE Response (`200`):** `{ "ok": true }` (cascades to `records` and `forecasts`).

### 17.5 `GET /api/datasets/[id]/features?product=Cola%20500ml`
- **Response (`200`):**
```json
{
  "product": "Cola 500ml",
  "products": ["Cola 500ml", "Potato Chips"],
  "features": [
    {
      "date": "2026-12-07",
      "sales": 182,
      "price": 1.4,
      "promotion": 1,
      "holiday": 0,
      "trend": 13,
      "dayOfWeek": 1,
      "month": 12,
      "lag7": 116,
      "rollingMean7": 143.857,
      "priceChangePct": -20
    }
  ]
}
```

### 17.6 `POST /api/forecast`
- **Request:** `{ "datasetId": "6b16...", "product": "Cola 500ml", "modelType": "linear_regression", "horizon": 14, "testFraction": 0.2, "save": true }`
- **Response (`200`):** `{ "forecast": { "_id": "...", "metrics": { "mae": 10.375, "rmse": 11.386, "mape": 5.985, "r2": 0.339, "n": 2 }, "series": [...], "weights": [...] } }`

### 17.7 `GET /api/forecasts?datasetId=...` & `DELETE /api/forecasts/[id]`
- **GET Response (`200`):** `{ "forecasts": [ ... ] }` (sorted newest first).
- **DELETE Response (`200`):** `{ "ok": true }`.

### 17.8 `GET /api/reports/[id]`
- **Response (`200`):** `{ "dataset": { ... }, "report": { "generatedAt": "...", "productSummaries": [...], "bestByProduct": {...}, "overall": { "totalRecords": 28, "totalSales": 3440, "productCount": 2, "avgBestMape": 5.99 } }, "forecasts": [...] }`

---

## 18. Complete UI/UX Page and Screen Specifications

| Route | Page Title | Key UI Elements & Interactions |
|---|---|---|
| `/` | **Overview** | Royal Indigo-to-Purple Hero Banner with gold CTA (`Upload & Validate →`), secondary `View Accuracy Dashboard` button, and 6 numbered module cards (`01`–`06`). |
| `/upload` | **Dataset Upload & Validation** | Dataset Name input, CSV File Upload + Textarea, `Load sample data`, `Validate only`, `Upload & Save`, Validation Report (4 `StatCard`s + issues table), Existing Datasets table with `ConfirmModal` delete. |
| `/explore` | **Historical Trend Explorer** | `DatasetPicker`, `ProductPicker`, `All / 180d / 90d` filter, Weekly Resampling toggle, 4 KPI cards, Sales & Price charts with Promo/Holiday scatter markers, Promo Impact summary, Records table. |
| `/features` | **Feature Engineering & Pre-processing** | `DatasetPicker`, `ProductPicker`, `Export Features CSV`, `Train Models →`, 4 KPI cards, `Sales vs Lag-7 & 7-Day Rolling Mean` chart (`60d`/`120d`/`365d`), Engineered Feature Matrix table. |
| `/models` | **Prediction Model Management** | `DatasetPicker`, `ProductPicker`, Horizon (`1–90`), Hold-out slider (`10%–40%`), 3 Model cards, `Run & Save Selected Model`, `Run All 3 Models`, 4 Accuracy KPIs, Actual vs Predicted chart, Feature Weights bar chart, Saved Forecast Runs table with `ConfirmModal` delete. |
| `/dashboard` | **Forecast Comparison & Accuracy Dashboard** | `DatasetPicker`, `ProductPicker`, `Benchmark All 3 Models`, `View Reports →`, Best-Model KPI cards, Error Comparison Bar Chart, Multi-Model Forecast Overlay Line Chart, Accuracy Leaderboard table. |
| `/reports` | **Executive Report Generation** | `DatasetPicker`, `Export CSV`, `Export JSON`, `Print Report`, Overall KPIs, Promotion Uplift (%) Bar Chart, Product Demand & Best Model Summary table. |

---

## 19. Authentication, Authorization and Security Architecture

### 19.1 Current Security Posture
- **Open Workspace Mode:** No login gate in the current build (`[NOT PROVIDED]` in current UI).
- **Implemented Protections:**
  - Server-side schema & type validation (`validateDataset`) prevents malformed CSV data from entering MongoDB.
  - Parameterized MongoDB queries (`ObjectId.isValid` checks in `lib/repo.ts`) prevent NoSQL injection.
  - Centralized `handler()` in `lib/api.ts` catches unexpected exceptions and returns clean JSON errors.
  - Credentials (`MONGODB_URI`) isolated in `.env.local` (git-ignored).
  - Non-blocking `ConfirmModal` replaces native browser `alert`/`confirm`.

### 19.2 Recommended Authentication & RBAC Architecture (Future / Optional)
- **Recommended Stack:** NextAuth.js (Auth.js v5) with Credentials/OAuth2 provider + JWT/Database sessions stored in MongoDB `users` collection.
- **Session & Middleware:** `middleware.ts` protecting `/api/**` and app routes; RBAC checks (`Admin`, `Demand Analyst`, `Business Viewer`) inside `handler()` before mutations (`POST /api/datasets/upload`, `DELETE /api/datasets/[id]`, `POST /api/forecast`, `DELETE /api/forecasts/[id]`).

---

## 20. AI/ML, IoT and Third-Party Integrations

- **AI/ML Engine (Built-In):**
  - Ridge-regularized Ordinary Least Squares (`olsFit` in `lib/forecast/matrix.ts`) using Gaussian elimination with partial pivoting.
  - Dual-mode Linear Regression: 24-feature full seasonal model (`trend`, `price`, `promotion`, `holiday`, `lag7`, `rollingMean7`, 11 `month` dummies, 6 `dayOfWeek` dummies) + 6-feature compact promotion-aware model for small datasets (`< 32` rows).
  - Baselines: `Seasonal Naive` (7-day lag) and `Moving Average` (7-day trailing mean).
- **IoT Integrations:** `[NOT APPLICABLE / NOT PROVIDED]` (software-only retail analytics engine).
- **Third-Party Services:** **MongoDB Atlas** cloud database (`mongodb` driver) and **Google Fonts** (`Plus Jakarta Sans` via `next/font/google`).

---

## 21. System Diagrams using Mermaid

### 21.1 Complete End-to-End Project Workflow
```mermaid
flowchart LR
    A["CSV Input or Sample Data"] --> B["Validate Schema & Types"]
    B -->|"Errors Only"| C["Display Validation Issues"]
    B -->|"Valid Rows"| D["Store in MongoDB Atlas"]
    D --> E["Historical Trend Explorer"]
    D --> F["Feature Engineering Engine"]
    F --> G["Run Models & Backtest"]
    G --> H["Save Forecasts to MongoDB"]
    H --> I["Accuracy Dashboard"]
    H --> J["Executive Reports & Export"]
```

### 21.2 System Architecture
```mermaid
flowchart TD
    subgraph Client["Presentation Tier (Next.js App Router + React 19)"]
        UI["7 Pages + Royal UI Components + Recharts + ConfirmModal"]
    end
    subgraph Server["Application & ML Tier (Next.js Route Handlers)"]
        API["REST API Routes (/api/datasets, /api/forecast, /api/reports)"]
        VAL["CSV Validation (lib/validation.ts)"]
        ML["Forecast Engine (features.ts, matrix.ts, models.ts, metrics.ts)"]
    end
    subgraph Data["Persistence Tier (MongoDB Atlas)"]
        DB[("retaildemand_ai: datasets, records, forecasts")]
    end
    UI -->|"HTTP JSON (fetch)"| API
    API --> VAL
    API --> ML
    API -->|"MongoClient Pool"| DB
```

### 21.3 Module Interaction
```mermaid
flowchart LR
    M1["MOD-02 Upload & Validate"] -->|"datasets + records"| M2["MOD-03 Trend Explorer"]
    M1 -->|"records"| M3["MOD-04 Feature Engineering"]
    M3 -->|"FeatureRow[]"| M4["MOD-05 Model Management"]
    M4 -->|"forecasts"| M5["MOD-06 Accuracy Dashboard"]
    M1 -->|"records"| M6["MOD-07 Executive Reports"]
    M5 -->|"bestByProduct"| M6
```

### 21.4 User Activity Diagram
```mermaid
flowchart TD
    Start(["Open RetailDemand AI"]) --> Choice{"Has Dataset?"}
    Choice -->|"No"| Upload["Go to /upload & Load Sample or CSV"]
    Upload --> Validate["Click Validate Only or Upload & Save"]
    Validate --> Explore["Explore Trends at /explore"]
    Choice -->|"Yes"| Explore
    Explore --> Features["Inspect Engineered Features at /features"]
    Features --> Models["Run All 3 Models at /models"]
    Models --> Dashboard["Compare MAE, RMSE, MAPE, R2 at /dashboard"]
    Dashboard --> Reports["Generate & Export Report at /reports"]
    Reports --> End(["Done"])
```

### 21.5 Data Flow Diagram
```mermaid
flowchart LR
    Raw["Raw CSV Text"] -->|"PapaParse"| Parsed["String Rows"]
    Parsed -->|"validateDataset()"| Clean["Clean SalesRecord[] + ValidationSummary"]
    Clean -->|"insertDataset()"| Mongo[("MongoDB: datasets & records")]
    Mongo -->|"getRecords()"| Feats["engineerFeatures() -> FeatureRow[]"]
    Feats -->|"runForecast()"| Pred["Forecast (metrics, series, weights)"]
    Pred -->|"insertForecast()"| MongoF[("MongoDB: forecasts")]
    MongoF -->|"GET /api/reports/[id]"| Rep["DatasetReport (promoLiftPct, bestByProduct)"]
```

### 21.6 Database Relationships
```mermaid
erDiagram
    DATASETS ||--o{ RECORDS : contains
    DATASETS ||--o{ FORECASTS : generates
    DATASETS {
        ObjectId _id PK
        string name
        string uploadedAt
        number rowCount
        string status
    }
    RECORDS {
        ObjectId _id PK
        string datasetId FK
        string date
        string product
        number sales
        number price
        number promotion
        number holiday
    }
    FORECASTS {
        ObjectId _id PK
        string datasetId FK
        string product
        string modelType
        number horizon
        number testFraction
    }
```

### 21.7 API Communication Sequence
```mermaid
sequenceDiagram
    participant U as User Browser
    participant N as Next.js API (/api/forecast)
    participant R as Repo (lib/repo.ts)
    participant F as Forecast Engine
    participant M as MongoDB Atlas

    U->>N: POST /api/forecast {datasetId, product, modelType, horizon}
    N->>R: getDataset(datasetId) & getRecords(datasetId, product)
    R->>M: findOne(datasets) & find(records).sort(date)
    M-->>R: Dataset + SalesRecord[]
    R-->>N: Records
    N->>F: runForecast(records, modelType, horizon, testFraction)
    F-->>N: Forecast (metrics, series, weights)
    N->>R: insertForecast(forecast)
    R->>M: insertOne(forecasts)
    M-->>R: insertedId
    R-->>N: Saved Forecast
    N-->>U: 200 OK { forecast }
```

### 21.8 Authentication Flow (Recommended / Future Enhancement)
```mermaid
sequenceDiagram
    participant U as User
    participant A as Auth Middleware / NextAuth
    participant DB as MongoDB (users)
    participant API as Protected API Route

    U->>A: Submit Credentials / Sign In
    A->>DB: Verify User & Role (Admin / Analyst / Viewer)
    DB-->>A: User Record + Role
    A-->>U: Signed HTTP-Only Session Cookie
    U->>API: Request with Session Cookie
    API->>A: Validate Session & RBAC Permission
    A-->>API: Authorized
    API-->>U: 200 OK Response
```

### 21.9 Deployment Workflow
```mermaid
flowchart LR
    Code["Source Code (Next.js + TS)"] --> TypeCheck["npx tsc --noEmit"]
    TypeCheck --> Build["npm run build"]
    Build --> Env["Configure .env.local (MONGODB_URI)"]
    Env --> Seed["Optional: npm run seed"]
    Seed --> Start["npm run start / Vercel Deploy"]
    Start --> Probe["Verify 200 OK on Pages & APIs"]
```

---

## 22. Hardware and Software Requirements

### 22.1 Hardware Requirements
| Environment | Minimum | Recommended |
|---|---|---|
| **Processor** | Dual-core 2.0 GHz (Intel i3 / Ryzen 3) | Quad-core 2.4+ GHz (Intel i5+ / Ryzen 5+) |
| **RAM** | 4 GB | 8 GB or 16 GB |
| **Storage** | 2 GB free disk space | 5 GB SSD |
| **Network** | Broadband Internet (for MongoDB Atlas) | Stable Broadband Internet |

### 22.2 Software Requirements
- **Operating System:** Windows 10/11, macOS, or Linux (Ubuntu 22.04+)
- **Runtime:** Node.js v20+ (verified on `v24.20.0`) & npm (`11.19.0`)
- **Database:** MongoDB Atlas Cluster (or local MongoDB 6.0+)
- **Browser:** Chrome, Edge, or Firefox (latest)
- **IDE / Tools:** VS Code, Git, TypeScript 5.7+

---

## 23. Complete Development and Implementation Methodology

The project follows an **Iterative Incremental Agile Methodology** organized into 7 sequential/parallelizable engineering phases:
1. **Core Foundation First:** Establish shared TypeScript domain contracts (`lib/types.ts`) and MongoDB singleton pooling (`lib/mongodb.ts`) before any API or UI work.
2. **Vertical Slices by Pipeline Stage:** Build validation $\rightarrow$ persistence $\rightarrow$ feature engineering $\rightarrow$ forecasting models $\rightarrow$ APIs $\rightarrow$ UI pages in strict dependency order.
3. **Continuous Verification:** Enforce `npx tsc --noEmit` after every module, `npm run build` for route bundling, and live API + MongoDB integration probes.

---

## 24. Phase-Wise Implementation Roadmap

### Phase 1 (`PH01`): Project Initialization, Environment & Database Foundation
- **Priority:** Critical (Mandatory)
- **Objective:** Initialize Next.js 15 + TypeScript + Tailwind CSS, configure MongoDB Atlas connectivity, and define shared domain types.
- **Detailed Tasks & Subtasks:**
  - `PH01-T01`: Initialize Next.js 15 App Router with TypeScript & Tailwind (`package.json`, `tsconfig.json`, `tailwind.config.ts`).
    - *Subtasks:* Configure Royal Indigo & Gold color tokens (`brand`, `gold`); configure `Plus Jakarta Sans` in `app/layout.tsx`.
  - `PH01-T02`: Configure `.env.local` (`MONGODB_URI`, `MONGODB_DB`) and implement global-cached `MongoClient` (`lib/mongodb.ts`).
  - `PH01-T03`: Define all domain interfaces (`SalesRecord`, `Dataset`, `Forecast`, `FeatureRow`, `ValidationSummary`) in `lib/types.ts`.
  - `PH01-T04`: Implement repository CRUD & index setup (`lib/repo.ts`) + seed script (`scripts/seed.ts`).
- **Technical Implementation Steps:** Configure `globalThis._mongoClientPromise` to prevent connection exhaustion during Next.js HMR; create compound index `{ datasetId: 1, product: 1, date: 1 }` on `records`.
- **Required Technologies:** Next.js 15, TypeScript, Tailwind CSS, MongoDB Node Driver 6.12, `tsx`.
- **Modules Involved:** Core Infrastructure (`lib/mongodb.ts`, `lib/repo.ts`, `lib/types.ts`, `scripts/seed.ts`).
- **Dependencies:** None (must be completed first).
- **Expected Output:** Compiling Next.js skeleton connected to MongoDB Atlas with seeded sample dataset (`2,920` rows).
- **Testing Requirements:** Run `npx tsc --noEmit` and `npm run seed`; verify `datasets` and `records` counts in MongoDB.
- **Completion Criteria:** `npm run seed` exits `0` and `tsc` reports `0` errors.
- **Deliverables:** Configured repo, `.env.local`, `lib/types.ts`, `lib/mongodb.ts`, `lib/repo.ts`, `scripts/seed.ts`.

### Phase 2 (`PH02`): Data Validation & Ingestion Pipeline
- **Priority:** Critical (Mandatory)
- **Objective:** Implement strict CSV parsing, validation, deduplication, and upload/delete APIs.
- **Detailed Tasks & Subtasks:**
  - `PH02-T01`: Implement `validateDataset()` in `lib/validation.ts` (required headers, date normalization, numeric/negative checks, `0/1` flag coercion, `(date, product)` deduplication).
  - `PH02-T02`: Implement `lib/sampleData.ts` and `GET /api/sample`.
  - `PH02-T03`: Implement `POST /api/datasets/upload` (preview & persist modes), `GET /api/datasets`, `GET/DELETE /api/datasets/[id]`.
- **Required Technologies:** PapaParse 5.4, Next.js Route Handlers, `lib/api.ts`.
- **Modules Involved:** `MOD-02` Backend.
- **Dependencies:** `PH01-T02`, `PH01-T03`, `PH01-T04`.
- **Expected Output:** Clean validated records persisted to MongoDB or structured validation error summaries returned.
- **Testing Requirements:** Test missing columns, invalid dates, negative sales, duplicate rows, and `preview: true` vs `preview: false`.
- **Completion Criteria:** All upload/validation APIs return expected HTTP `200`/`400`/`422` responses.
- **Deliverables:** `lib/validation.ts`, `lib/sampleData.ts`, `app/api/datasets/**`, `app/api/sample/route.ts`.

### Phase 3 (`PH03`): Feature Engineering & Forecasting ML Engine
- **Priority:** Critical (Mandatory)
- **Objective:** Build reusable temporal/promotional feature engineering, OLS matrix solver, forecasting models, and accuracy metrics.
- **Detailed Tasks & Subtasks:**
  - `PH03-T01`: Implement `sortByDate()`, `engineerFeatures()`, and `designRow()` in `lib/forecast/features.ts`.
  - `PH03-T02`: Implement `transpose()`, `matMul()`, `solve()`, and ridge-regularized `olsFit()` in `lib/forecast/matrix.ts`.
  - `PH03-T03`: Implement `computeMetrics()` (`MAE`, `RMSE`, `MAPE`, `R²`) in `lib/forecast/metrics.ts`.
  - `PH03-T04`: Implement `seasonalNaive()`, `movingAverage()`, `linearRegression()` (full 24-feature + compact 6-feature fallback for small datasets) in `lib/forecast/models.ts`.
  - `PH03-T05`: Implement `GET /api/datasets/[id]/features`, `POST /api/forecast`, `GET /api/forecasts`, `DELETE /api/forecasts/[id]`, and `GET /api/reports/[id]`.
- **Dependencies:** `PH01-T03`, `PH01-T04`, `PH02-T03`.
- **Expected Output:** Accurate backtest metrics, future projections, feature weights, and aggregated product reports.
- **Testing Requirements:** Verify `POST /api/forecast` on both 730-row and 14-row datasets; confirm `linear_regression` differs from `moving_average`.
- **Completion Criteria:** All 3 models return valid `AccuracyMetrics`, `series`, and `weights`.
- **Deliverables:** `lib/forecast/*`, `app/api/forecast/**`, `app/api/forecasts/**`, `app/api/reports/[id]/route.ts`.

### Phase 4 (`PH04`): Shared UI Design System & Navigation Shell
- **Priority:** High (Mandatory)
- **Objective:** Build the Royal Indigo & Gold component library, navigation sidebar, pickers, and reusable modal system.
- **Detailed Tasks & Subtasks:**
  - `PH04-T01`: Implement `components/Nav.tsx` (Royal Navy sidebar, SVG icons, pipeline step numbers, MongoDB status).
  - `PH04-T02`: Implement `components/ui.tsx` (`Card`, `CardHeader`, `StatCard`, `Badge`, `Spinner`, `EmptyState`, `PageHeader`).
  - `PH04-T03`: Implement `components/Pickers.tsx` (`DatasetPicker`, `ProductPicker`) and `components/Modal.tsx` (`Modal`, `ConfirmModal`).
  - `PH04-T04`: Implement Overview landing page (`app/page.tsx`).
- **Dependencies:** `PH01-T01`, `PH01-T03` (can run in parallel with `PH02` & `PH03`).
- **Expected Output:** Consistent, responsive Royal UI shell ready for all 6 functional pages.
- **Testing Requirements:** Verify sidebar active states, responsive cards, and `ConfirmModal` keyboard/backdrop dismissal.
- **Completion Criteria:** Zero TypeScript errors; `/` renders HTTP `200`.
- **Deliverables:** `components/*`, `app/page.tsx`.

### Phase 5 (`PH05`): Frontend Pipeline Modules Implementation
- **Priority:** Critical (Mandatory)
- **Objective:** Implement all 6 interactive module pages (`/upload`, `/explore`, `/features`, `/models`, `/dashboard`, `/reports`).
- **Detailed Tasks & Subtasks:**
  - `PH05-T01`: Implement Upload & Validate UI (`app/upload/page.tsx`) with `ConfirmModal` dataset delete. *(Depends on `PH02`, `PH04`)*
  - `PH05-T02`: Implement Historical Trend Explorer (`app/explore/page.tsx`). *(Depends on `PH02`, `PH04`)*
  - `PH05-T03`: Implement Feature Engineering UI (`app/features/page.tsx`) with CSV export. *(Depends on `PH03-T05`, `PH04`)*
  - `PH05-T04`: Implement Prediction Model Management (`app/models/page.tsx`) with `ConfirmModal` delete. *(Depends on `PH03-T05`, `PH04`)*
  - `PH05-T05`: Implement Forecast Comparison & Accuracy Dashboard (`app/dashboard/page.tsx`). *(Depends on `PH03-T05`, `PH04`)*
  - `PH05-T06`: Implement Executive Report Generation (`app/reports/page.tsx`) with CSV/JSON/Print export. *(Depends on `PH03-T05`, `PH04`)*
- **Note on Parallelism:** `PH05-T01`..`PH05-T06` can be developed in parallel once `PH03` and `PH04` are complete.
- **Testing Requirements:** All 7 routes render HTTP `200`, charts populate, exports download, and zero `alert`/`confirm` calls exist.
- **Completion Criteria:** Full end-to-end user flow works from CSV upload to report export.
- **Deliverables:** All 6 module pages under `app/`.

### Phase 6 (`PH06`): End-to-End Verification, Bug Fixing & UI Polish
- **Priority:** High (Mandatory)
- **Objective:** Validate production build, eliminate stale `.next` issues, verify small-dataset regression accuracy, and replace native browser dialogs.
- **Detailed Tasks & Subtasks:**
  - `PH06-T01`: Run `npx tsc --noEmit` and `npm run build` across all 16 routes.
  - `PH06-T02`: Probe live server endpoints against MongoDB Atlas.
  - `PH06-T03`: Verify compact regression (`14`-row dataset) vs Moving Average and zero native `alert`/`confirm` usage.
- **Dependencies:** `PH05`.
- **Expected Output:** Clean production build and verified live metrics.
- **Deliverables:** Verified build output and updated `documentation/DOCUMENTATION.md`.

### Phase 7 (`PH07`): Authentication, RBAC & Production Hardening (Optional / Future)
- **Priority:** Low (Optional / Advanced)
- **Objective:** Add multi-user authentication, role-based permissions, and automated CI/CD or Docker containerization.
- **Detailed Tasks & Subtasks:**
  - `PH07-T01`: Integrate NextAuth.js with MongoDB `users` collection and RBAC middleware.
  - `PH07-T02`: Add `pytest`/Vitest automated unit test suite and Dockerfile/CI pipeline.
- **Dependencies:** `PH06`.

---

## 25. Detailed Task and Subtask Breakdown

| Task ID | Phase | Task Name | Priority | Type | Depends On |
|---|---|---|---|---|---|
| `PH01-T01` | PH01 | Next.js + TS + Tailwind Royal Theme Setup | Critical | Mandatory | — |
| `PH01-T02` | PH01 | MongoDB Atlas Connection Pool (`lib/mongodb.ts`) | Critical | Mandatory | `PH01-T01` |
| `PH01-T03` | PH01 | Domain Contracts (`lib/types.ts`) | Critical | Mandatory | `PH01-T01` |
| `PH01-T04` | PH01 | Repository Layer & Seed Script (`lib/repo.ts`, `scripts/seed.ts`) | Critical | Mandatory | `PH01-T02`, `PH01-T03` |
| `PH02-T01` | PH02 | CSV Validation & Deduplication (`lib/validation.ts`) | Critical | Mandatory | `PH01-T03` |
| `PH02-T02` | PH02 | Sample Data Generator & `/api/sample` | Medium | Mandatory | `PH01-T03` |
| `PH02-T03` | PH02 | Dataset Upload/List/Delete APIs | Critical | Mandatory | `PH01-T04`, `PH02-T01` |
| `PH03-T01` | PH03 | Feature Engineering (`lib/forecast/features.ts`) | Critical | Mandatory | `PH01-T03` |
| `PH03-T02` | PH03 | OLS Ridge Matrix Solver (`lib/forecast/matrix.ts`) | Critical | Mandatory | `PH01-T01` |
| `PH03-T03` | PH03 | Accuracy Metrics (`lib/forecast/metrics.ts`) | High | Mandatory | `PH01-T03` |
| `PH03-T04` | PH03 | Forecasting Models (`lib/forecast/models.ts`) | Critical | Mandatory | `PH03-T01`, `PH03-T02`, `PH03-T03` |
| `PH03-T05` | PH03 | Features, Forecast & Reports APIs | Critical | Mandatory | `PH02-T03`, `PH03-T04` |
| `PH04-T01` | PH04 | Royal Sidebar Navigation (`components/Nav.tsx`) | High | Mandatory | `PH01-T01` |
| `PH04-T02` | PH04 | Shared UI Primitives (`components/ui.tsx`) | High | Mandatory | `PH01-T01` |
| `PH04-T03` | PH04 | Pickers & Modal System (`Pickers.tsx`, `Modal.tsx`) | High | Mandatory | `PH01-T03`, `PH04-T02` |
| `PH04-T04` | PH04 | Overview Page (`app/page.tsx`) | Medium | Mandatory | `PH04-T01`, `PH04-T02` |
| `PH05-T01` | PH05 | Upload & Validate Page (`/upload`) | Critical | Mandatory | `PH02-T03`, `PH04-T03` |
| `PH05-T02` | PH05 | Trend Explorer Page (`/explore`) | High | Mandatory | `PH02-T03`, `PH04-T03` |
| `PH05-T03` | PH05 | Feature Engineering Page (`/features`) | High | Mandatory | `PH03-T05`, `PH04-T03` |
| `PH05-T04` | PH05 | Model Management Page (`/models`) | Critical | Mandatory | `PH03-T05`, `PH04-T03` |
| `PH05-T05` | PH05 | Accuracy Dashboard Page (`/dashboard`) | Critical | Mandatory | `PH03-T05`, `PH04-T03` |
| `PH05-T06` | PH05 | Executive Reports Page (`/reports`) | High | Mandatory | `PH03-T05`, `PH04-T03` |
| `PH06-T01` | PH06 | Typecheck & Production Build (`npm run build`) | Critical | Mandatory | `PH05-T01`..`PH05-T06` |
| `PH06-T02` | PH06 | Live MongoDB & API End-to-End Probe | Critical | Mandatory | `PH06-T01` |
| `PH07-T01` | PH07 | Multi-User Auth & RBAC | Low | Optional | `PH06-T02` |
| `PH07-T02` | PH07 | Automated Unit Tests & Dockerization | Low | Optional | `PH06-T02` |

---

## 26. Task Priority and Dependency Management

- **What Must Be Completed First (Critical Path):** `PH01-T01` $\rightarrow$ `PH01-T02`/`PH01-T03` $\rightarrow$ `PH01-T04` $\rightarrow$ `PH02-T01` $\rightarrow$ `PH02-T03` $\rightarrow$ `PH03-T04` $\rightarrow$ `PH03-T05` $\rightarrow$ `PH05-T04`/`PH05-T05` $\rightarrow$ `PH06-T01`.
- **Parallelizable Workstreams:**
  - `PH04` (UI Design System) can be built in parallel with `PH02` & `PH03` once `PH01-T03` (`lib/types.ts`) is locked.
  - All 6 pages in `PH05` (`PH05-T01` through `PH05-T06`) can be developed in parallel once `PH03-T05` and `PH04-T03` are complete.
- **Phase-Gate Testing Rules:**
  - Do not start `PH02` until `npm run seed` succeeds against MongoDB Atlas.
  - Do not start `PH05` until `npx tsc --noEmit` passes on all backend APIs and `lib/forecast/`.
  - Do not mark `PH06` complete until `npm run build` compiles all 16 routes and live `200` checks pass.

---

## 27. Testing Strategy and Module-Wise Test Cases

### 27.1 Testing Strategy
- **Static Type Verification:** `npx tsc --noEmit` across the entire TypeScript codebase.
- **Production Bundle Verification:** `npm run build` (Next.js webpack + ESLint + static/dynamic route checks).
- **Live Integration Verification:** `npm run start` probed with HTTP requests against MongoDB Atlas (`datasets`, `features`, `forecast`, `reports`).

### 27.2 Module-Wise Test Cases

| Test ID | Module | Test Scenario | Expected Result | Observed / Status |
|---|---|---|---|---|
| **TC-01** | Upload & Validate | Upload CSV missing `promotion` column | `missing_column` error reported; not persisted | Verified in `validateDataset()` |
| **TC-02** | Upload & Validate | Upload CSV with duplicate `(date, product)` rows | Duplicate dropped; `duplicatesRemoved` incremented | Verified in `validateDataset()` |
| **TC-03** | Upload & Validate | Delete dataset via UI | `ConfirmModal` opens; `DELETE /api/datasets/[id]` cascades | Verified in `app/upload/page.tsx` |
| **TC-04** | Trend Explorer | Load seeded dataset (`2,920` rows) & toggle Weekly | Charts render smoothly for `Cola 500ml` | HTTP `200` verified |
| **TC-05** | Feature Engineering | Request `/api/datasets/[id]/features?product=Cola%20500ml` | Returns `730` (seeded) or `14` (`Vasanth`) feature rows | Verified (`730` rows / `14` rows) |
| **TC-06** | Model Management | Run `linear_regression` on seeded `Cola 500ml` | `MAPE: 5.537%`, `R²: 0.966` persisted in MongoDB | Verified via `POST /api/forecast` |
| **TC-07** | Model Management | Run `linear_regression` vs `moving_average` on 14-row dataset | Distinct results: LR `MAPE 5.985%` vs MA `MAPE 13.865%` | Verified on `Vasanth` dataset |
| **TC-08** | Accuracy Dashboard | Open `/dashboard` and benchmark all 3 models | Bar chart, overlay chart & leaderboard rank lowest `MAPE` | HTTP `200` verified |
| **TC-09** | Executive Reports | Request `GET /api/reports/[id]` on seeded dataset | Returns 4 product summaries & `AvgBestMape: 5.54` | Verified via live probe |

---

## 28. Error Handling and Validation Strategy

- **API Envelope (`lib/api.ts`):** Every route handler is wrapped in `handler()`, returning `400` for missing parameters, `404` for invalid/missing `ObjectId`, `422` when an uploaded CSV has zero valid rows, and `500` with safe `{ error: message }` JSON on unexpected failures.
- **Client Fetch Layer (`lib/client.ts`):** `apiGet`, `apiPost`, and `apiDelete` check `res.ok` and throw `Error(data?.error)` for inline banner display—never using blocking `window.alert()`.
- **Validation Gate (`lib/validation.ts`):** Caps displayed issues at `100` rows to keep UI responsive while accurately counting total `errorCount`, `warningCount`, and `duplicatesRemoved`.

---

## 29. Performance and Security Optimization

- **Database Indexing:** Compound index `{ datasetId: 1, product: 1, date: 1 }` on `records` avoids collection scans during per-product feature engineering and forecasting.
- **Connection Pooling:** Singleton `globalForMongo._mongoClientPromise` (`maxPoolSize: 10`) prevents connection storms in serverless/dev HMR environments.
- **Chart Resampling:** `/explore` provides a weekly resampling mode and `/features` & `/models` slice to recent windows (`60d`/`90d`/`120d`/`365d`) so Recharts SVG rendering remains fluid.
- **Security Hardening:** Strict `ObjectId.isValid` checks, `.env.local` secret isolation, server-side CSV validation, and non-blocking `ConfirmModal`.

---

## 30. Deployment and Production Configuration

### 30.1 Environment Variables (`.env.local`)
```env
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/
MONGODB_DB=retaildemand_ai
```

### 30.2 Build, Seed & Start Commands
```bash
npm install
npm run seed          # Optional: seeds "Sample Retail Demand (synthetic)" (2,920 rows)
npx tsc --noEmit      # TypeScript check
npm run build         # Production Next.js build
npm run start         # Start production server (default port 3000)
```

---

## 31. Expected Results and Outputs

- **Seeded Benchmark (`Sample Retail Demand (synthetic)`, 2,920 rows, 4 products):**
  - `Cola 500ml` Linear Regression: **`MAPE = 5.537%`**, **`R² = 0.966`**.
  - Executive Report: **4 products analyzed**, **`AvgBestMape = 5.54%`**.
- **Small Custom Dataset Benchmark (`Vasanth`, 28 rows, `Cola 500ml`):**
  - Moving Average: `MAE = 24.286`, `RMSE = 27.961`, `MAPE = 13.865%`, `R² = -2.989`.
  - Promotion-Aware Linear Regression (Compact): `MAE = 10.375`, `RMSE = 11.386`, `MAPE = 5.985%`, `R² = 0.339` (explicitly capturing `promotion = +59.28`, `holiday = +12.03`, `isWeekend = +12.03`).

---

## 32. Project Limitations

1. **No Built-In Multi-User Login:** Currently operates as an open single-workspace application (`[NOT PROVIDED]`).
2. **Future Promotion/Holiday Assumptions:** Out-of-sample future horizon projections (`1–90` days) default future `promotion` and `holiday` flags to `0` and hold `price` at the last observed value unless extended with a future promo-calendar input.
3. **Linear Model Assumption:** OLS regression models additive linear effects rather than non-linear tree interactions (e.g., XGBoost/LightGBM).
4. **Minimum History Requirement:** `POST /api/forecast` requires at least `10` records per product.

---

## 33. Future Enhancements

1. **Authentication & RBAC:** Implement NextAuth.js with `Admin`, `Demand Analyst`, and `Business Viewer` roles.
2. **What-If Promotion Simulator:** Allow users to input planned future `price`, `promotion`, and `holiday` schedules for the forecast horizon.
3. **Python ML Sidecar (FastAPI):** Optional microservice running `statsmodels` SARIMAX / `scikit-learn` Random Forest / Prophet for non-linear demand patterns.
4. **Automated Test Suite:** Add Vitest unit tests for `lib/validation.ts`, `lib/forecast/`, and Playwright E2E tests.

---

## 34. Conclusion and References

### 34.1 Conclusion
**RetailDemand AI** successfully delivers an end-to-end, promotion-aware product sales forecasting engine built with **Next.js 15, TypeScript, Tailwind CSS, Recharts, and MongoDB Atlas**. By combining strict CSV validation, automated temporal/promotional feature engineering, ridge-regularized linear regression (with compact small-dataset support), multi-model backtesting, and executive reporting in a cohesive Royal Indigo & Gold interface, the system turns raw retail spreadsheets into actionable demand intelligence.

### 34.2 References
1. Next.js 15 Documentation — https://nextjs.org/docs
2. MongoDB Node.js Driver Documentation — https://www.mongodb.com/docs/drivers/node/current/
3. Recharts Documentation — https://recharts.org/en-US/
4. PapaParse CSV Parser — https://www.papaparse.com/docs
5. Hyndman, R.J., & Athanasopoulos, G. — *Forecasting: Principles and Practice* (3rd ed.) — https://otexts.com/fpp3/

---

## 35. Final Year Academic Project Report

> **Note:** Replace `[NOT PROVIDED]` fields below with your institution's official details before printing/submission.

### 35.1 Title & Bonafide Details
- **Project Title:** RetailDemand AI – Promotion-Aware Product Sales Forecasting Engine
- **Submitted By:** `[NOT PROVIDED — Student Name(s) & Register Number(s)]`
- **Degree / Branch:** `[NOT PROVIDED — e.g., B.E. / B.Tech / MCA / M.Sc. Computer Science]`
- **Institution:** `[NOT PROVIDED — College / University Name]`
- **Project Guide:** `[NOT PROVIDED — Guide Name & Designation]`
- **Academic Year:** `[NOT PROVIDED]`

### 35.2 Abstract
Retail demand forecasting is critical for inventory optimization and revenue planning, yet traditional moving averages fail when sales are driven by price changes, promotional discounts, holidays, and weekly seasonality. **RetailDemand AI** is a full-stack web application built with **Next.js 15, TypeScript, Recharts, and MongoDB Atlas** that guides users from CSV ingestion and automated validation through historical trend exploration, lag/rolling/calendar/price feature engineering, multi-model forecasting (**Seasonal Naive**, **Moving Average**, and **Promotion-Aware OLS Linear Regression**), chronological backtesting (`MAE`, `RMSE`, `MAPE`, `R²`), and executive promotion-lift reporting. Experimental evaluation on both a 2,920-row synthetic retail dataset (`MAPE = 5.54%`, `R² = 0.966`) and a 28-row custom dataset (`MAPE = 5.99%` vs. `13.87%` for Moving Average) demonstrates that explicit promotion-aware modeling significantly improves forecast accuracy.
