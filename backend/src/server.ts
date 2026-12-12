import "dotenv/config";
import path from "node:path";
import { createApp } from "./app.js";
import { openDatabase } from "./db/database.js";
import { seedDatabase } from "./db/seed.js";

const PORT = Number(process.env.PORT || 4000);
const DB_PATH = process.env.DATABASE_PATH || path.resolve(process.cwd(), "data/encore.db");

const db = openDatabase(DB_PATH);
seedDatabase(db);

const app = createApp(db);

app.listen(PORT, () => {
  console.log(`Encore API listening on http://localhost:${PORT}`);
});

