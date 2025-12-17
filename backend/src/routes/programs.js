import express from "express";
import { query } from "../db.js";

export const programsRouter = express.Router();

programsRouter.get("/", async (_req, res) => {
  const r = await query("SELECT code, name FROM programs ORDER BY code", []);
  res.json(r.rows);
});

programsRouter.get("/:code/semesters", async (req, res) => {
  const code = req.params.code;
  const r = await query(
    `SELECT DISTINCT o.semester_number AS semester
     FROM offerings o
     JOIN offering_programs op ON op.offering_id = o.id
     WHERE op.program_code = $1 AND o.semester_number IS NOT NULL
     ORDER BY o.semester_number`,
    [code]
  );
  res.json(r.rows.map(x => x.semester));
});

programsRouter.get("/:code/semesters/:semester/offers", async (req, res) => {
  const code = req.params.code;
  const semester = parseInt(req.params.semester, 10);
  const term = req.query.term ? String(req.query.term) : null;

  const params = [code, semester];
  let termFilter = "";
  if (term) {
    params.push(term);
    termFilter = ` AND o.term_code = $3`;
  }

  const r = await query(
    `SELECT
       o.id, o.term_code, o.clave, o.base_clave, o.unit_name, o.classification,
       o.grupo, o.modalidad, o.idioma, o.departamento, o.pronostico,
       o.udca, o.udceq, o.periodo, o.day_raw, o.start_time, o.end_time, o.salon,
       p.id AS professor_id, p.name AS professor_name
     FROM offerings o
     JOIN offering_programs op ON op.offering_id = o.id
     LEFT JOIN professors p ON p.id = o.professor_id
     WHERE op.program_code = $1 AND o.semester_number = $2 ${termFilter}
     ORDER BY o.term_code, o.base_clave, o.clave, o.grupo`,
    params
  );

  res.json(r.rows);
});

programsRouter.get("/terms", async (_req, res) => {
  const r = await query("SELECT code FROM terms ORDER BY code", []);
  res.json(r.rows.map(x => x.code));
});
