# RetailDemand AI — Entity-Relationship (ER) Diagram

**Database:** `retaildemand_ai` (MongoDB Atlas)

```mermaid
erDiagram
    DATASETS ||--o{ RECORDS : "contains (1:N)"
    DATASETS ||--o{ FORECASTS : "generates (1:N)"

    DATASETS {
        ObjectId _id PK "Primary Key"
        string name "Dataset title"
        string uploadedAt "ISO-8601 timestamp"
        number rowCount "Valid deduplicated rows"
        string[] products "Distinct product names"
        object dateRange "start and end YYYY-MM-DD"
        string[] columns "CSV headers"
        string status "ready or invalid"
        object validation "ValidationSummary & issues[]"
    }

    RECORDS {
        ObjectId _id PK "Primary Key"
        string datasetId FK "References DATASETS._id"
        string date "ISO date YYYY-MM-DD"
        string product "Product name"
        number sales "Units sold (non-negative)"
        number price "Unit price (non-negative)"
        number promotion "0 or 1 flag"
        number holiday "0 or 1 flag"
    }

    FORECASTS {
        ObjectId _id PK "Primary Key"
        string datasetId FK "References DATASETS._id"
        string datasetName "Cached dataset name"
        string product "Target product name"
        string modelType "seasonal_naive | moving_average | linear_regression"
        string createdAt "ISO-8601 timestamp"
        number horizon "Future days (1..90)"
        number testFraction "Hold-out ratio (0.05..0.5)"
        object metrics "mae, rmse, mape, r2, n"
        array series "date, actual, predicted[]"
        array weights "feature, weight[] (Linear Regression)"
        object params "season, maWindow, trainSize, testSize"
    }
```

## Relationships & Indexes

| Relationship | Cardinality | Foreign Key | Index | Delete Behavior |
|---|---|---|---|---|
| `DATASETS` $\rightarrow$ `RECORDS` | `1 : N` | `records.datasetId` $\rightarrow$ `datasets._id` | `{ datasetId: 1, product: 1, date: 1 }` | Cascade deleted via `deleteDataset()` |
| `DATASETS` $\rightarrow$ `FORECASTS` | `1 : N` | `forecasts.datasetId` $\rightarrow$ `datasets._id` | `{ datasetId: 1, createdAt: -1 }` | Cascade deleted via `deleteDataset()` |
