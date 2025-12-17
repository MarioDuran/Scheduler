import express from "express";
import { z } from "zod";
import { query } from "../db.js";

export const professorsRouter = express.Router();

professorsRouter.get("/", async (req, res) => {
  const q = (req.query.q ? String(req.query.q) : "").trim();
  if (!q) {
    const r = await query("SELECT id, name FROM professors ORDER BY id LIMIT 50", []);
    res.json(r.rows);
    return;
  }
  const r = await query(
    `SELECT id, name
     FROM professors
     WHERE id ILIKE $1 OR name ILIKE $1
     ORDER BY name
     LIMIT 50`,
    [`%${q}%`]
  );
  res.json(r.rows);
});

professorsRouter.get("/:id", async (req, res) => {
  const id = String(req.params.id);

  const prof = await query("SELECT id, name FROM professors WHERE id=$1", [id]);
  if (prof.rows.length === 0) return res.status(404).json({ error: "Profesor no encontrado" });

  const constraints = await query(
    "SELECT professor_id, max_units, earliest_start, latest_end, allowed_days, notes FROM professor_constraints WHERE professor_id=$1",
    [id]
  );

  const offers = await query(
    `SELECT o.id, o.term_code, o.clave, o.unit_name, o.grupo, o.udceq
     FROM offerings o
     WHERE o.professor_id = $1
     ORDER BY o.term_code, o.clave, o.grupo`,
    [id]
  );

  const meetings = await query(
    `SELECT m.id, o.term_code, o.clave, o.grupo, m.day_of_week, m.start_time, m.end_time, m.salon
     FROM meetings m
     JOIN offerings o ON o.id = m.offering_id
     WHERE m.professor_id = $1
     ORDER BY o.term_code, m.day_of_week, m.start_time`,
    [id]
  );

  res.json({
    professor: prof.rows[0],
    constraints: constraints.rows[0] ?? null,
    offerings: offers.rows,
    meetings: meetings.rows
  });
});

const ProfessorCreate = z.object({
  id: z.string().min(1),
  name: z.string().min(1)
});

professorsRouter.post("/", async (req, res) => {
  const parsed = ProfessorCreate.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const { id, name } = parsed.data;
  await query(
    "INSERT INTO professors(id,name) VALUES($1,$2) ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name",
    [id, name]
  );
  res.json({ ok: true });
});

const ConstraintsUpdate = z.object({
  maxUnits: z.number().nullable().optional(),
  earliestStart: z.string().nullable().optional(), // "HH:MM"
  latestEnd: z.string().nullable().optional(),
  allowedDays: z.array(z.number().int()).nullable().optional(),
  notes: z.string().nullable().optional()
});

professorsRouter.put("/:id/constraints", async (req, res) => {
  const id = String(req.params.id);
  const parsed = ConstraintsUpdate.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  // ensure professor exists
  const prof = await query("SELECT id FROM professors WHERE id=$1", [id]);
  if (prof.rows.length === 0) return res.status(404).json({ error: "Profesor no encontrado" });

  const c = parsed.data;
  await query(
    `INSERT INTO professor_constraints(professor_id, max_units, earliest_start, latest_end, allowed_days, notes)
     VALUES($1,$2,$3,$4,$5,$6)
     ON CONFLICT (professor_id) DO UPDATE SET
       max_units = EXCLUDED.max_units,
       earliest_start = EXCLUDED.earliest_start,
       latest_end = EXCLUDED.latest_end,
       allowed_days = EXCLUDED.allowed_days,
       notes = EXCLUDED.notes`,
    [
      id,
      c.maxUnits ?? null,
      c.earliestStart ?? null,
      c.latestEnd ?? null,
      c.allowedDays ?? null,
      c.notes ?? null
    ]
  );

  res.json({ ok: true });
});

// Assign an existing offering to a professor (or unassign)
const AssignSchema = z.object({
  offeringId: z.number().int(),
  professorId: z.string().nullable()
});

professorsRouter.post("/assign", async (req, res) => {
  const parsed = AssignSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const { offeringId, professorId } = parsed.data;

  if (professorId) {
    const pr = await query("SELECT id FROM professors WHERE id=$1", [professorId]);
    if (pr.rows.length === 0) return res.status(400).json({ error: "Profesor no existe" });
  }

  await query("UPDATE offerings SET professor_id=$1 WHERE id=$2", [professorId, offeringId]);
  await query("UPDATE meetings SET professor_id=$1 WHERE offering_id=$2", [professorId, offeringId]);

  res.json({ ok: true });
});
