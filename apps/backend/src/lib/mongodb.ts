import mongoose from "mongoose";
import { config } from "../config.js";

export async function connectToDatabase(): Promise<void> {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  await mongoose.connect(config.mongoUri, {
    dbName: config.mongoDbName,
  });
}

export async function getDb(): Promise<any> {
  await connectToDatabase();
  return mongoose.connection.db;
}

export async function closeDbConnection(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
