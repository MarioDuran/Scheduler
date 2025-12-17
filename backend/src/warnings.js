import { query } from "./db.js";
import { dayName } from "./utils/days.js";

function overlap(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && bStart < aEnd;
}

export async function getWarnings({ limit = 100 } = {}) {
  const warnings = [];

  // Unassigned
  const unassigned = await query(
    `SELECT o.id, o.term_code, o.clave, o.grupo, o.unit_name
     FROM offerings o
     WHERE o.professor_id IS NULL
     ORDER BY o.term_code, o.clave
     LIMIT $1`,
    [Math.min(limit, 200)]
  );
  for (const r of unassigned.rows) {
    warnings.push({
      type: "UNASSIGNED_PROFESSOR",
      severity: "warning",
      message: `Sin profesor: ${r.clave}${r.grupo ? " (G" + r.grupo + ")" : ""} - ${r.unit_name ?? ""}`.trim(),
      entity: { offeringId: r.id }
    });
  }

  // Room overlaps (use window function to compare with previous meeting)
  const roomOverlaps = await query(
    `WITH ordered AS (
       SELECT
         m.id,
         m.day_of_week,
         m.salon,
         m.start_time,
         m.end_time,
         m.offering_id,
         o.term_code,
         o.clave,
         o.grupo,
         o.unit_name,
         LAG(m.id) OVER (PARTITION BY o.term_code, m.day_of_week, m.salon ORDER BY m.start_time, m.id) AS prev_id
       FROM meetings m
       JOIN offerings o ON o.id = m.offering_id
       WHERE m.salon IS NOT NULL AND m.salon <> '' AND m.start_time IS NOT NULL AND m.end_time IS NOT NULL
     )
     SELECT cur.*, prev.start_time AS prev_start, prev.end_time AS prev_end, prev.clave AS prev_clave, prev.grupo AS prev_grupo, prev.unit_name AS prev_unit
     FROM ordered cur
     JOIN ordered prev ON prev.id = cur.prev_id
     WHERE cur.start_time < prev.end_time
     ORDER BY cur.term_code, cur.salon, cur.day_of_week, cur.start_time
     LIMIT $1`,
    [Math.min(limit, 200)]
  );
  for (const r of roomOverlaps.rows) {
    warnings.push({
      type: "ROOM_OVERLAP",
      severity: "error",
      message: `Empalme de salón ${r.salon} (${r.term_code}) - ${dayName(r.day_of_week)}: ` +
               `${r.prev_clave}${r.prev_grupo ? " G" + r.prev_grupo : ""} (${r.prev_start}-${r.prev_end}) ` +
               `con ${r.clave}${r.grupo ? " G" + r.grupo : ""} (${r.start_time}-${r.end_time})`,
      entity: { room: r.salon, dayOfWeek: r.day_of_week, meetingId: r.id, offeringId: r.offering_id }
    });
  }

  // Professor overlaps
  const profOverlaps = await query(
    `WITH ordered AS (
       SELECT
         m.id,
         m.day_of_week,
         m.professor_id,
         m.start_time,
         m.end_time,
         m.offering_id,
         o.term_code,
         o.clave,
         o.grupo,
         o.unit_name,
         LAG(m.id) OVER (PARTITION BY o.term_code, m.professor_id, m.day_of_week ORDER BY m.start_time, m.id) AS prev_id
       FROM meetings m
       JOIN offerings o ON o.id = m.offering_id
       WHERE m.professor_id IS NOT NULL AND m.start_time IS NOT NULL AND m.end_time IS NOT NULL
     )
     SELECT cur.*, prev.start_time AS prev_start, prev.end_time AS prev_end, prev.clave AS prev_clave, prev.grupo AS prev_grupo, prev.unit_name AS prev_unit
     FROM ordered cur
     JOIN ordered prev ON prev.id = cur.prev_id
     WHERE cur.start_time < prev.end_time
     ORDER BY cur.term_code, cur.professor_id, cur.day_of_week, cur.start_time
     LIMIT $1`,
    [Math.min(limit, 200)]
  );
  for (const r of profOverlaps.rows) {
    warnings.push({
      type: "PROFESSOR_OVERLAP",
      severity: "error",
      message: `Empalme de profesor ${r.professor_id} (${r.term_code}) - ${dayName(r.day_of_week)}: ` +
               `${r.prev_clave}${r.prev_grupo ? " G" + r.prev_grupo : ""} (${r.prev_start}-${r.prev_end}) ` +
               `con ${r.clave}${r.grupo ? " G" + r.grupo : ""} (${r.start_time}-${r.end_time})`,
      entity: { professorId: r.professor_id, dayOfWeek: r.day_of_week, meetingId: r.id, offeringId: r.offering_id }
    });
  }

  // Load excess
  const loadExcess = await query(
    `SELECT
       p.id AS professor_id,
       p.name,
       pc.max_units,
       COALESCE(SUM(COALESCE(o.udceq, 0)), 0) AS total_units
     FROM professors p
     JOIN professor_constraints pc ON pc.professor_id = p.id
     LEFT JOIN offerings o ON o.professor_id = p.id
     GROUP BY p.id, p.name, pc.max_units
     HAVING pc.max_units IS NOT NULL AND COALESCE(SUM(COALESCE(o.udceq, 0)), 0) > pc.max_units
     ORDER BY total_units DESC
     LIMIT $1`,
    [Math.min(limit, 200)]
  );
  for (const r of loadExcess.rows) {
    warnings.push({
      type: "LOAD_EXCESS",
      severity: "warning",
      message: `Exceso de carga: ${r.name} (${r.professor_id}) total ${r.total_units} > máximo ${r.max_units}`,
      entity: { professorId: r.professor_id }
    });
  }

  // Outside allowed hours/days
  const outside = await query(
    `SELECT
       m.id AS meeting_id,
       m.day_of_week,
       m.start_time,
       m.end_time,
       m.salon,
       m.professor_id,
       o.term_code,
       o.clave,
       o.grupo,
       pc.earliest_start,
       pc.latest_end,
       pc.allowed_days
     FROM meetings m
     JOIN offerings o ON o.id = m.offering_id
     JOIN professor_constraints pc ON pc.professor_id = m.professor_id
     WHERE
       (pc.earliest_start IS NOT NULL AND m.start_time < pc.earliest_start)
       OR (pc.latest_end IS NOT NULL AND m.end_time > pc.latest_end)
       OR (pc.allowed_days IS NOT NULL AND NOT (m.day_of_week = ANY(pc.allowed_days)))
     ORDER BY o.term_code, m.professor_id, m.day_of_week, m.start_time
     LIMIT $1`,
    [Math.min(limit, 200)]
  );
  for (const r of outside.rows) {
    warnings.push({
      type: "OUTSIDE_ALLOWED_TIME",
      severity: "warning",
      message: `Fuera de restricción: profesor ${r.professor_id} (${r.term_code}) - ${r.clave}${r.grupo ? " G" + r.grupo : ""} ` +
               `${dayName(r.day_of_week)} ${r.start_time}-${r.end_time}`,
      entity: { professorId: r.professor_id, meetingId: r.meeting_id }
    });
  }

  return warnings.slice(0, limit);
}
