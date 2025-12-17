import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { programsRouter } from "./routes/programs.js";
import { professorsRouter } from "./routes/professors.js";
import { coursesRouter } from "./routes/courses.js";
import { warningsRouter } from "./routes/warnings.js";
import { pool } from "./db.js";

dotenv.config();

const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
const CORS_ORIGIN = process.env.CORS_ORIGIN || "http://localhost:5173";

export async function startServer() {
  const app = express();

  app.use(cors({ origin: CORS_ORIGIN, credentials: false }));
  app.use(express.json({ limit: "2mb" }));

  app.get("/health", async (_req, res) => {
    try {
      await pool.query("SELECT 1");
      res.json({ ok: true });
    } catch {
      res.status(500).json({ ok: false });
    }
  });

  app.use("/api/programs", programsRouter);
  app.use("/api/professors", professorsRouter);
  app.use("/api/courses", coursesRouter);
  app.use("/api/warnings", warningsRouter);

  app.use((err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({ error: "Error interno" });
  });

  app.listen(PORT, () => {
    console.log(`API escuchando en http://localhost:${PORT}`);
    console.log(`CORS_ORIGIN=${CORS_ORIGIN}`);
  });
}

// If launched directly (not via start-render)
if (process.argv[1] && process.argv[1].endsWith("index.js")) {
  startServer().catch((err) => {
    console.error("Error iniciando servidor:", err);
    process.exit(1);
  });
}
