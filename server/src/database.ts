import { MongoClient, type Db } from "mongodb";

let client: MongoClient | undefined;
let database: Db | undefined;

export async function connectDatabase(): Promise<Db> {
  const uri = process.env.MONGODB_URI;
  const databaseName = process.env.MONGODB_DB_NAME;

  if (!uri || !databaseName) {
    throw new Error("MONGODB_URI and MONGODB_DB_NAME must be configured.");
  }

  if (database) return database;

  const nextClient = new MongoClient(uri, {
    appName: "class-nexus-api",
    maxPoolSize: 20,
    serverSelectionTimeoutMS: 10_000
  });

  await nextClient.connect();
  await nextClient.db(databaseName).command({ ping: 1 });

  client = nextClient;
  database = nextClient.db(databaseName);
  return database;
}

export function getDatabase(): Db {
  if (!database) throw new Error("Database has not been connected.");
  return database;
}

export async function closeDatabase(): Promise<void> {
  await client?.close();
  client = undefined;
  database = undefined;
}
