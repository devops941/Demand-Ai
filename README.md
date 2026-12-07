# Demand-Ai

**RetailDemand AI – Promotion-Aware Product Sales Forecasting Engine** built with **Next.js 15**, **TypeScript**, **Tailwind CSS**, **Recharts**, and **MongoDB Atlas**.

## Features
1. **Dataset Upload & Validation** (`/upload`) — CSV validation, deduplication, and MongoDB persistence.
2. **Historical Trend Explorer** (`/explore`) — Interactive sales, price, promotion, and holiday charts.
3. **Feature Engineering** (`/features`) — Lag-7, 7-day rolling mean, trend, calendar, and price-change features.
4. **Prediction Model Management** (`/models`) — Seasonal Naive, Moving Average, and Promotion-Aware Linear Regression with chronological backtesting.
5. **Accuracy Dashboard** (`/dashboard`) — Multi-model comparison on MAE, RMSE, MAPE, and R².
6. **Executive Reports** (`/reports`) — Per-product promotion lift and best-model summary with CSV, JSON, and Print export.

## Getting Started
```bash
npm install
npm run seed   # optional: seed sample dataset into MongoDB
npm run dev
```

Documentation is available in `documentation/DOCUMENTATION.md` and `documentation/ER_DIAGRAM.md`.
