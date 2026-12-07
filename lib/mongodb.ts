import { MongoClient, Db, Collection, Document } from "mongodb";

/**
 * Cached MongoDB client. In Next.js dev the module can be re-evaluated on
 * hot reload, so we stash the client promise on globalThis to avoid opening
 * a new connection pool on every request.
 */

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || "retaildemand_ai";

if (!uri) {
  throw new Error(
    "MONGODB_URI is not set. Add it to .env.local (see .env.local example)."
  );
}

interface GlobalMongo {
  _mongoClientPromise?: Promise<MongoClient>;
}
const globalForMongo = globalThis as unknown as GlobalMongo;

let clientPromise: Promise<MongoClient>;

if (!globalForMongo._mongoClientPromise) {
  const client = new MongoClient(uri, {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 15000,
  });
  globalForMongo._mongoClientPromise = client.connect();
}
clientPromise = globalForMongo._mongoClientPromise;

export async function getDb(): Promise<Db> {
  const client = await clientPromise;
  return client.db(dbName);
}

export async function getCollection<T extends Document = Document>(
  name: string
): Promise<Collection<T>> {
  const db = await getDb();
  return db.collection<T>(name);
}

/** Collection name constants — single source of truth. */
export const COLLECTIONS = {
  datasets: "datasets",
  records: "records",
  forecasts: "forecasts",
} as const;

export default clientPromise;
