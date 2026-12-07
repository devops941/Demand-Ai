import { ObjectId, WithId, Document } from "mongodb";
import { COLLECTIONS, getCollection } from "./mongodb";
import { Dataset, Forecast, RecordDoc, SalesRecord } from "./types";

/** Convert a Mongo document's _id (ObjectId) into a string field. */
function serialize<T>(doc: WithId<Document>): T {
  const { _id, ...rest } = doc;
  return { _id: _id.toString(), ...rest } as T;
}

function toObjectId(id: string): ObjectId | null {
  return ObjectId.isValid(id) ? new ObjectId(id) : null;
}

// ---------- Datasets ----------

export async function listDatasets(): Promise<Dataset[]> {
  const col = await getCollection(COLLECTIONS.datasets);
  const docs = await col.find({}).sort({ uploadedAt: -1 }).toArray();
  return docs.map((d) => serialize<Dataset>(d));
}

export async function getDataset(id: string): Promise<Dataset | null> {
  const oid = toObjectId(id);
  if (!oid) return null;
  const col = await getCollection(COLLECTIONS.datasets);
  const doc = await col.findOne({ _id: oid });
  return doc ? serialize<Dataset>(doc) : null;
}

export async function insertDataset(
  dataset: Omit<Dataset, "_id">,
  records: SalesRecord[]
): Promise<string> {
  const datasetsCol = await getCollection(COLLECTIONS.datasets);
  const result = await datasetsCol.insertOne(dataset as Document);
  const datasetId = result.insertedId.toString();

  if (records.length > 0) {
    const recordsCol = await getCollection<RecordDoc>(COLLECTIONS.records);
    const docs: RecordDoc[] = records.map((r) => ({ ...r, datasetId }));
    // Insert in chunks to stay within request/BSON limits.
    const CHUNK = 5000;
    for (let i = 0; i < docs.length; i += CHUNK) {
      await recordsCol.insertMany(docs.slice(i, i + CHUNK));
    }
  }
  return datasetId;
}

export async function deleteDataset(id: string): Promise<boolean> {
  const oid = toObjectId(id);
  if (!oid) return false;
  const datasetsCol = await getCollection(COLLECTIONS.datasets);
  const recordsCol = await getCollection(COLLECTIONS.records);
  const forecastsCol = await getCollection(COLLECTIONS.forecasts);
  await recordsCol.deleteMany({ datasetId: id });
  await forecastsCol.deleteMany({ datasetId: id });
  const res = await datasetsCol.deleteOne({ _id: oid });
  return res.deletedCount > 0;
}

// ---------- Records ----------

export async function getRecords(
  datasetId: string,
  product?: string
): Promise<SalesRecord[]> {
  const col = await getCollection<RecordDoc>(COLLECTIONS.records);
  const query: Record<string, unknown> = { datasetId };
  if (product) query.product = product;
  const docs = await col
    .find(query)
    .sort({ date: 1 })
    .project({ _id: 0, datasetId: 0 })
    .toArray();
  return docs as unknown as SalesRecord[];
}

// ---------- Forecasts ----------

export async function listForecasts(datasetId?: string): Promise<Forecast[]> {
  const col = await getCollection(COLLECTIONS.forecasts);
  const query = datasetId ? { datasetId } : {};
  const docs = await col.find(query).sort({ createdAt: -1 }).toArray();
  return docs.map((d) => serialize<Forecast>(d));
}

export async function insertForecast(
  forecast: Omit<Forecast, "_id">
): Promise<Forecast> {
  const col = await getCollection(COLLECTIONS.forecasts);
  const result = await col.insertOne(forecast as Document);
  return { ...forecast, _id: result.insertedId.toString() };
}

export async function deleteForecast(id: string): Promise<boolean> {
  const oid = toObjectId(id);
  if (!oid) return false;
  const col = await getCollection(COLLECTIONS.forecasts);
  const res = await col.deleteOne({ _id: oid });
  return res.deletedCount > 0;
}
