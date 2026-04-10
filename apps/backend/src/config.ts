export const config = {
  port: Number(process.env.PORT ?? 3001),
  mongoUri: process.env.MONGODB_URI ?? "mongodb://localhost:27017",
  mongoDbName: process.env.MONGODB_DB_NAME ?? "indoor_navigation",
  seedOnStartup: process.env.SEED_DB_ON_STARTUP === "true",
};
