import "dotenv/config";
import { createApp } from "./app.js";
import { connectDatabase } from "./db/database.js";
import { seedDatabase } from "./db/seed.js";

const PORT = Number(process.env.PORT || 4000);
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/encore";

async function main() {
  await connectDatabase(MONGODB_URI);
  await seedDatabase();
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`Encore API (MongoDB) listening on http://localhost:${PORT}`);
  });
}

main().catch((err) => {
  console.error("Failed to start Encore API:", err);
  process.exit(1);
});
