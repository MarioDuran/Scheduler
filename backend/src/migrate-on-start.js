import fs from "node:fs";
import path from "node:path";
import { pool } from "./db.js";

async function migrate() {
  const sqlPath = path.join(process.cwd(), "sql", "001_init.sql");
  const sql = fs.readFileSync(sqlPath, "utf-8");
  await pool.query(sql);
  console.log("Migración aplicada en arranque.");
}

migrate()
  .then(async () => {
    // Start server after migration
    const { startServer } = await import("./index.js");
    await startServer();
  })
  .catch((err) => {
    console.error("Error aplicando migración en arranque:", err);
    process.exit(1);
  });
