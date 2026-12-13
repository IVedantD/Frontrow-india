import "dotenv/config";
import { createApp } from "./app.js";
import { connectDatabase } from "./db/database.js";
import { seedDatabase } from "./db/seed.js";

const PORT = Number(process.env.PORT || 4000);
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/frontrow";

async function main() {
  await connectDatabase(MONGODB_URI);
  await seedDatabase();
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`FrontRow API (MongoDB) listening on http://localhost:${PORT}`);
  });
}

main().catch((err) => {
  console.error("Failed to start FrontRow API:", err);
  process.exit(1);
});
