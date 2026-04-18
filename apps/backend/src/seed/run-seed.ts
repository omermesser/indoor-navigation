import { closeDbConnection, connectToDatabase } from "../lib/mongodb.js";
import { getSeedStats, seedTinyMapData } from "./seed-db.js";

async function run(): Promise<void> {
  await connectToDatabase();
  await seedTinyMapData();
  const stats = await getSeedStats();
  console.log("Tiny seed completed", stats);
}

run()
  .catch((error) => {
    console.error("Tiny seed failed", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDbConnection();
  });
