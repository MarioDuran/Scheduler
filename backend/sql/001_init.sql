-- Idempotent schema for Horarios app
CREATE TABLE IF NOT EXISTS programs (
  code TEXT PRIMARY KEY,
  name TEXT
);

CREATE TABLE IF NOT EXISTS terms (
  code TEXT PRIMARY KEY
);

CREATE TABLE IF NOT EXISTS professors (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS professor_constraints (
  professor_id TEXT PRIMARY KEY REFERENCES professors(id) ON DELETE CASCADE,
  max_units NUMERIC,
  earliest_start TIME,
  latest_end TIME,
  allowed_days SMALLINT[], -- 1=Mon ... 7=Sun
  notes TEXT
);

CREATE TABLE IF NOT EXISTS courses (
  base_clave TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS offerings (
  id BIGSERIAL PRIMARY KEY,
  term_code TEXT REFERENCES terms(code) ON DELETE RESTRICT,
  clave TEXT NOT NULL,
  base_clave TEXT REFERENCES courses(base_clave) ON DELETE SET NULL,
  unit_name TEXT,
  semester_number INT,
  udca NUMERIC,
  classification TEXT,
  pronostico INT,
  grupo TEXT,
  modalidad TEXT,
  idioma TEXT,
  departamento TEXT,
  roster_percent NUMERIC,
  udceq NUMERIC,
  periodo TEXT,
  day_raw TEXT,
  start_time TIME,
  end_time TIME,
  salon TEXT,
  professor_id TEXT REFERENCES professors(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS offering_programs (
  offering_id BIGINT REFERENCES offerings(id) ON DELETE CASCADE,
  program_code TEXT REFERENCES programs(code) ON DELETE CASCADE,
  PRIMARY KEY (offering_id, program_code)
);

CREATE TABLE IF NOT EXISTS meetings (
  id BIGSERIAL PRIMARY KEY,
  offering_id BIGINT REFERENCES offerings(id) ON DELETE CASCADE,
  day_of_week SMALLINT NOT NULL, -- 1=Mon ... 7=Sun
  start_time TIME,
  end_time TIME,
  salon TEXT,
  professor_id TEXT REFERENCES professors(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS app_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- Helpful indexes
CREATE INDEX IF NOT EXISTS idx_offerings_term_sem ON offerings(term_code, semester_number);
CREATE INDEX IF NOT EXISTS idx_offering_programs_program ON offering_programs(program_code);
CREATE INDEX IF NOT EXISTS idx_meetings_room_day ON meetings(salon, day_of_week, start_time, end_time);
CREATE INDEX IF NOT EXISTS idx_meetings_prof_day ON meetings(professor_id, day_of_week, start_time, end_time);
