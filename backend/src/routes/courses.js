import express from "express";
import { query } from "../db.js";

export const coursesRouter = express.Router();

coursesRouter.get("/search", async (req, res) => {
  const clave = (req.query.clave ? String(req.query.clave) : "").trim();
  if (!clave) return res.status(400).json({ error: "clave requerida" });

  const like = clave.includes("%") ? clave : `${clave}%`;

  const r = await query(
    `SELECT
       o.id, o.term_code, o.clave, o.base_clave, o.unit_name, o.classification, o.semester_number,
       o.grupo, o.day_raw, o.start_time, o.end_time, o.salon,
       p.id AS professor_id, p.name AS professor_name
     FROM offerings o
     LEFT JOIN professors p ON p.id = o.professor_id
     WHERE o.clave ILIKE $1 OR o.base_clave ILIKE $1
     ORDER BY o.term_code, o.clave, o.grupo
     LIMIT 200`,
    [like]
  );

  res.json(r.rows);
});

coursesRouter.get("/:baseClave", async (req, res) => {
  const base = String(req.params.baseClave);
  const course = await query("SELECT base_clave, title FROM courses WHERE base_clave=$1", [base]);
  if (course.rows.length === 0) return res.status(404).json({ error: "Curso no encontrado" });

  const offers = await query(
    `SELECT
       o.id, o.term_code, o.clave, o.unit_name, o.classification, o.semester_number,
       o.grupo, o.day_raw, o.start_time, o.end_time, o.salon,
       p.id AS professor_id, p.name AS professor_name
     FROM offerings o
     LEFT JOIN professors p ON p.id = o.professor_id
     WHERE o.base_clave = $1
     ORDER BY o.term_code, o.clave, o.grupo`,
    [base]
  );

  const programs = await query(
    `SELECT DISTINCT op.program_code
     FROM offering_programs op
     JOIN offerings o ON o.id = op.offering_id
     WHERE o.base_clave = $1
     ORDER BY op.program_code`,
    [base]
  );

  res.json({ course: course.rows[0], programs: programs.rows.map(x => x.program_code), offerings: offers.rows });
});
