import { MongoClient, type Db } from "mongodb";

import { config } from "../config.js";

let client: MongoClient | null = null;

export async function getDb(): Promise<Db> {
  if (!client) {
    client = new MongoClient(config.mongoUri);
    await client.connect();
  }

  return client.db(config.mongoDbName);
}

export async function closeDbConnection(): Promise<void> {
  if (client) {
    await client.close();
    client = null;
  }
}
