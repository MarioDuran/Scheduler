import fs from "node:fs";
import path from "node:path";
import { parse } from "csv-parse";
import dotenv from "dotenv";
import { pool } from "./db.js";
import { parseDayCode } from "./utils/days.js";

dotenv.config();

function normalizeTime(t) {
  if (!t) return null;
  const s = String(t).trim();
  if (!s) return null;
  // Accept "7:00" and convert to "07:00"
  const m = s.match(/^([0-2]?\d):(\d\d)$/);
  if (!m) return null;
  const hh = m[1].padStart(2, "0");
  const mm = m[2];
  return `${hh}:${mm}`;
}

function baseClaveFrom(clave) {
  if (!clave) return null;
  const s = String(clave).trim();
  if (!s) return null;
  return s.split(".")[0];
}

function normalizeCourseTitle(unitName) {
  if (!unitName) return "Sin título";
  const s = String(unitName).trim();
  // remove trailing parenthetical like "(Coordinación)" or "(M1 - ...)"
  return s.replace(/\s*\([^)]*\)\s*$/g, "").trim() || s;
}

function parsePrograms(programRaw) {
  if (!programRaw) return [];
  const s = String(programRaw).replace(/^"|"$/g, "").trim();
  if (!s) return [];
  // Some rows look like: "IID19,IIS19,IMT19,ITC19"
  return s.split(",").map(x => x.trim()).filter(Boolean);
}

async function isAlreadySeeded() {
  const res = await pool.query("SELECT value FROM app_meta WHERE key='seeded' LIMIT 1");
  return res.rows.length > 0 && res.rows[0].value === "true";
}

async function markSeeded() {
  await pool.query("INSERT INTO app_meta(key,value) VALUES('seeded','true') ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value");
}

async function upsertTerm(code) {
  await pool.query("INSERT INTO terms(code) VALUES($1) ON CONFLICT (code) DO NOTHING", [code]);
}

async function upsertProgram(code) {
  await pool.query("INSERT INTO programs(code,name) VALUES($1,$1) ON CONFLICT (code) DO NOTHING", [code]);
}

async function upsertProfessor(id) {
  if (!id) return;
  await pool.query(
    "INSERT INTO professors(id,name) VALUES($1,$2) ON CONFLICT (id) DO NOTHING",
    [id, `Profesor ${id}`]
  );
}

async function upsertCourse(baseClave, title) {
  if (!baseClave) return;
  await pool.query(
    "INSERT INTO courses(base_clave,title) VALUES($1,$2) ON CONFLICT (base_clave) DO NOTHING",
    [baseClave, title]
  );
}

async function insertOffering(row) {
  const {
    term_code, clave, base_clave, unit_name, semester_number, udca, classification, pronostico,
    grupo, modalidad, idioma, departamento, roster_percent, udceq, periodo,
    day_raw, start_time, end_time, salon, professor_id
  } = row;

  const res = await pool.query(
    `INSERT INTO offerings(
      term_code, clave, base_clave, unit_name, semester_number, udca, classification, pronostico,
      grupo, modalidad, idioma, departamento, roster_percent, udceq, periodo,
      day_raw, start_time, end_time, salon, professor_id
    ) VALUES (
      $1,$2,$3,$4,$5,$6,$7,$8,
      $9,$10,$11,$12,$13,$14,$15,
      $16,$17,$18,$19,$20
    ) RETURNING id`,
    [
      term_code, clave, base_clave, unit_name, semester_number, udca, classification, pronostico,
      grupo, modalidad, idioma, departamento, roster_percent, udceq, periodo,
      day_raw, start_time, end_time, salon, professor_id
    ]
  );
  return res.rows[0].id;
}

async function insertOfferingPrograms(offeringId, programCodes) {
  for (const p of programCodes) {
    await upsertProgram(p);
    await pool.query(
      "INSERT INTO offering_programs(offering_id, program_code) VALUES($1,$2) ON CONFLICT DO NOTHING",
      [offeringId, p]
    );
  }
}

async function insertMeetings(offeringId, dayRaw, startTime, endTime, salon, professorId) {
  const days = parseDayCode(dayRaw);
  for (const d of days) {
    await pool.query(
      "INSERT INTO meetings(offering_id, day_of_week, start_time, end_time, salon, professor_id) VALUES($1,$2,$3,$4,$5,$6)",
      [offeringId, d, startTime, endTime, salon, professorId]
    );
  }
}

async function main() {
  const csvPath = process.env.CSV_PATH || path.join(process.cwd(), "data", "courses.csv");
  if (!fs.existsSync(csvPath)) {
    console.error(`No se encontró el CSV en: ${csvPath}`);
    console.error("Coloque su archivo en backend/data/courses.csv o configure CSV_PATH.");
    process.exit(1);
  }

  // Ensure schema exists
  const migrateSql = fs.readFileSync(path.join(process.cwd(), "sql", "001_init.sql"), "utf-8");
  await pool.query(migrateSql);

  if (await isAlreadySeeded()) {
    console.log("Seed omitido: la BD ya está marcada como seeded.");
    await pool.end();
    return;
  }

  console.log("Iniciando importación CSV:", csvPath);

  const parser = fs
    .createReadStream(csvPath)
    .pipe(parse({ columns: true, relax_quotes: true, relax_column_count: true, skip_empty_lines: true }));

  let inserted = 0;

  for await (const rec of parser) {
    // CSV has two "Semestre" columns; the library maps duplicate headers with suffixes like "Semestre" and "Semestre_1"
    // We'll try several possibilities robustly:
    const termCode = (rec["Semestre"] ?? rec["Semestre_1"] ?? "").trim();
    const model = (rec["Modelo"] ?? "").trim();
    const programRaw = rec["Programa"];
    const semesterNumberRaw = rec["Semestre_1"] ?? rec["Semestre (2)"] ?? rec["Semestre2"] ?? rec["Semestre__1"] ?? rec["Semestre.1"] ?? rec["Semestre_2"] ?? rec["Semestre"] ?? "";
    // The above is best-effort; when columns are duplicated, termCode usually is in first "Semestre" and numeric semester in the second.
    // If termCode looks numeric, swap.
    let term = termCode;
    let semesterNumber = parseInt(String(rec["Semestre_1"] ?? rec["Semestre (2)"] ?? rec["Semestre2"] ?? rec["Semestre__1"] ?? rec["Semestre.1"] ?? rec["Semestre_2"] ?? "").trim(), 10);
    if (!term || /^[0-9]+$/.test(term)) {
      term = String(rec["Semestre"]).trim();
    }
    if (!Number.isFinite(semesterNumber)) {
      const maybe = String(rec["Semestre_1"] ?? "").trim();
      const v = parseInt(maybe, 10);
      if (Number.isFinite(v)) semesterNumber = v;
      else {
        // fallback: if the first Semestre is numeric and the second isn't
        const v2 = parseInt(String(rec["Semestre"]).trim(), 10);
        semesterNumber = Number.isFinite(v2) ? v2 : null;
      }
    }

    const clave = String(rec["Clave"] ?? "").trim();
    const unitName = String(rec["Unidad de formación/Módulo"] ?? rec["Unidad de formación/Módulo "] ?? "").trim();
    const udca = rec["UdCA"] !== undefined && rec["UdCA"] !== "" ? Number(rec["UdCA"]) : null;
    const classification = String(rec["Clasificación"] ?? "").trim();
    const pronostico = rec["Pronóstico"] !== undefined && rec["Pronóstico"] !== "" ? parseInt(rec["Pronóstico"], 10) : null;
    const grupo = String(rec["Grupo"] ?? "").trim();
    const modalidad = String(rec["Modalidad"] ?? "").trim();
    const idioma = String(rec["Idioma"] ?? "").trim();
    const departamento = String(rec["Departamento"] ?? "").trim();
    const rosterPercent = rec["% Roster"] !== undefined && rec["% Roster"] !== "" ? Number(rec["% Roster"]) : null;
    const nomina = String(rec["Nómina"] ?? "").trim() || null;
    const udceq = rec["UdCeq"] !== undefined && rec["UdCeq"] !== "" ? Number(rec["UdCeq"]) : null;
    const periodo = String(rec["Período"] ?? "").trim();
    const dayRaw = String(rec["Día"] ?? "").trim();
    const startTime = normalizeTime(rec["Hora inicio"]);
    const endTime = normalizeTime(rec["Hora fin"]);
    const salon = String(rec["Salón"] ?? "").trim();

    if (!term || !clave) continue;

    const baseClave = baseClaveFrom(clave);
    const courseTitle = normalizeCourseTitle(unitName);
    const programs = parsePrograms(programRaw);

    await upsertTerm(term);
    await upsertCourse(baseClave, courseTitle);
    if (nomina) await upsertProfessor(nomina);

    const offeringId = await insertOffering({
      term_code: term,
      clave,
      base_clave: baseClave,
      unit_name: unitName || courseTitle,
      semester_number: Number.isFinite(semesterNumber) ? semesterNumber : null,
      udca: udca ?? null,
      classification: classification || null,
      pronostico: pronostico ?? null,
      grupo: grupo || null,
      modalidad: modalidad || null,
      idioma: idioma || null,
      departamento: departamento || null,
      roster_percent: rosterPercent ?? null,
      udceq: udceq ?? null,
      periodo: periodo || null,
      day_raw: dayRaw || null,
      start_time: startTime,
      end_time: endTime,
      salon: salon || null,
      professor_id: nomina
    });

    await insertOfferingPrograms(offeringId, programs);
    if (dayRaw && startTime && endTime) {
      await insertMeetings(offeringId, dayRaw, startTime, endTime, salon || null, nomina);
    }

    inserted += 1;
    if (inserted % 500 === 0) console.log(`Importados: ${inserted}`);
  }

  await markSeeded();
  console.log(`Seed finalizado. Filas importadas: ${inserted}`);
  await pool.end();
}

main().catch((err) => {
  console.error("Error en seed:", err);
  process.exit(1);
});
