import express from "express";
import { getWarnings } from "../warnings.js";

export const warningsRouter = express.Router();

warningsRouter.get("/", async (req, res) => {
  const limit = req.query.limit ? parseInt(String(req.query.limit), 10) : 100;
  const warnings = await getWarnings({ limit: Number.isFinite(limit) ? limit : 100 });
  res.json(warnings);
});
