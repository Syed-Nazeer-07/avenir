import fs from "node:fs";
import path from "node:path";
import type { DatabaseSync } from "node:sqlite";
import { invalidateCatalogueCache } from "@/lib/db/cache";

type SqliteModule = {
  DatabaseSync: new (location: string) => DatabaseSync;
};

const SCHEMA_SQL = `
PRAGMA busy_timeout = 5000;
PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS external_auth_identities (
  identity_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_external_auth_user ON external_auth_identities(user_id);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  consumed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS profiles (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  education_level TEXT,
  academic_background TEXT,
  gpa_value REAL,
  gpa_scale TEXT NOT NULL DEFAULT '4.0' CHECK (gpa_scale IN ('4.0', '10.0', '100', 'uk_class', 'german_5', 'other')),
  preferred_degree TEXT CHECK (preferred_degree IS NULL OR preferred_degree IN ('bachelor', 'master', 'phd')),
  field_of_study TEXT,
  target_countries TEXT NOT NULL DEFAULT '[]',
  target_intake TEXT,
  budget_amount_usd INTEGER,
  gre_quant INTEGER,
  gre_verbal INTEGER,
  gre_awa REAL,
  ielts_score REAL,
  toefl_score INTEGER,
  work_experience_months INTEGER,
  research_experience_summary TEXT,
  notification_preferences TEXT NOT NULL DEFAULT '{"inAppDeadlines":true,"emailDeadlines":false,"leadDays":14}',
  onboarding_completed INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS countries (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  code TEXT NOT NULL,
  currency TEXT NOT NULL,
  region TEXT NOT NULL,
  hero_image TEXT NOT NULL,
  overview TEXT NOT NULL,
  grading_system_summary TEXT NOT NULL,
  post_study_work_summary TEXT NOT NULL,
  official_study_portal_url TEXT NOT NULL,
  visa_guide_url TEXT NOT NULL,
  estimated_living_min_monthly INTEGER NOT NULL,
  estimated_living_max_monthly INTEGER NOT NULL,
  living_cost_notes TEXT NOT NULL,
  source_url TEXT NOT NULL,
  source_organization TEXT NOT NULL,
  last_verified_date TEXT NOT NULL,
  academic_year TEXT NOT NULL,
  verification_status TEXT NOT NULL CHECK (verification_status IN ('verified', 'partial', 'unverified'))
);

CREATE TABLE IF NOT EXISTS universities (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  country_slug TEXT NOT NULL REFERENCES countries(slug) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  city TEXT NOT NULL,
  latitude REAL,
  longitude REAL,
  institution_type TEXT NOT NULL CHECK (institution_type IN ('public', 'private_nonprofit')),
  founded_year INTEGER NOT NULL,
  hero_image TEXT NOT NULL,
  overview TEXT NOT NULL,
  official_website_url TEXT NOT NULL,
  admissions_portal_url TEXT NOT NULL,
  tuition_schedule_url TEXT NOT NULL,
  estimated_living_annual INTEGER,
  living_currency TEXT NOT NULL,
  living_cost_notes TEXT NOT NULL,
  ranking_summary TEXT,
  ranking_methodology_note TEXT,
  campus_notes TEXT NOT NULL,
  source_url TEXT NOT NULL,
  source_organization TEXT NOT NULL,
  last_verified_date TEXT NOT NULL,
  academic_year TEXT NOT NULL,
  verification_status TEXT NOT NULL CHECK (verification_status IN ('verified', 'partial', 'unverified'))
);

CREATE TABLE IF NOT EXISTS programs (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  university_id TEXT NOT NULL REFERENCES universities(id) ON DELETE CASCADE,
  university_slug TEXT NOT NULL,
  country_slug TEXT NOT NULL REFERENCES countries(slug) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  degree_level TEXT NOT NULL CHECK (degree_level IN ('bachelor', 'master', 'phd')),
  subject TEXT NOT NULL,
  specialization TEXT NOT NULL,
  department TEXT NOT NULL DEFAULT '',
  duration_months INTEGER NOT NULL,
  study_format TEXT NOT NULL DEFAULT 'coursework' CHECK (study_format IN ('coursework', 'research', 'hybrid')),
  delivery_language TEXT NOT NULL,
  intake_terms TEXT NOT NULL DEFAULT '[]',
  admissions_cycle TEXT NOT NULL DEFAULT '2026-2027',
  application_status TEXT NOT NULL CHECK (application_status IN ('open', 'upcoming', 'rolling', 'closed')),
  application_deadline TEXT,
  deadline_notes TEXT NOT NULL,
  tuition_annual_amount INTEGER,
  currency TEXT NOT NULL,
  fee_category TEXT NOT NULL,
  tuition_notes TEXT NOT NULL,
  application_fee_amount INTEGER,
  application_fee_currency TEXT,
  min_gpa_4_scale REAL,
  academic_requirement_summary TEXT NOT NULL,
  ielts_min REAL,
  toefl_min INTEGER,
  language_policy_notes TEXT NOT NULL,
  gre_policy TEXT NOT NULL CHECK (gre_policy IN ('required', 'optional', 'not_required', 'program_dependent', 'unverified')),
  gre_min_quant INTEGER,
  gre_notes TEXT NOT NULL,
  scholarship_ids TEXT NOT NULL DEFAULT '[]',
  field_sources TEXT NOT NULL DEFAULT '{}',
  source_url TEXT NOT NULL,
  source_organization TEXT NOT NULL,
  last_verified_date TEXT NOT NULL,
  academic_year TEXT NOT NULL,
  verification_status TEXT NOT NULL CHECK (verification_status IN ('verified', 'partial', 'unverified'))
);

CREATE TABLE IF NOT EXISTS scholarships (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  provider TEXT NOT NULL,
  country_slug TEXT NOT NULL,
  university_slug TEXT,
  funding_coverage TEXT NOT NULL CHECK (funding_coverage IN ('fully_funded', 'partially_funded', 'tuition_only')),
  amount_summary TEXT NOT NULL,
  degree_levels TEXT NOT NULL DEFAULT '[]',
  eligibility_summary TEXT NOT NULL,
  application_instructions TEXT NOT NULL,
  deadline TEXT,
  deadline_notes TEXT NOT NULL,
  source_url TEXT NOT NULL,
  source_organization TEXT NOT NULL,
  last_verified_date TEXT NOT NULL,
  academic_year TEXT NOT NULL,
  verification_status TEXT NOT NULL CHECK (verification_status IN ('verified', 'partial', 'unverified'))
);

CREATE TABLE IF NOT EXISTS shortlist_categories (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (user_id, name)
);

CREATE TABLE IF NOT EXISTS shortlists (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  program_id TEXT NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  category_id TEXT REFERENCES shortlist_categories(id) ON DELETE SET NULL,
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('high', 'medium', 'low')),
  notes TEXT NOT NULL DEFAULT '',
  is_favorite INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (user_id, program_id)
);

CREATE TABLE IF NOT EXISTS applications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  program_id TEXT NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  stage TEXT NOT NULL DEFAULT 'considering' CHECK (stage IN (
    'considering', 'preparing', 'ready_to_apply', 'submitted', 'under_review',
    'interview', 'offer_received', 'rejected', 'withdrawn', 'enrolled'
  )),
  target_intake TEXT NOT NULL,
  deadline_override TEXT,
  application_fee_paid INTEGER NOT NULL DEFAULT 0,
  application_fee_amount INTEGER,
  application_fee_currency TEXT,
  portal_url TEXT,
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS application_tasks (
  id TEXT PRIMARY KEY,
  application_id TEXT NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  due_date TEXT,
  completed INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS documents (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  application_id TEXT REFERENCES applications(id) ON DELETE SET NULL,
  category TEXT NOT NULL CHECK (category IN ('transcript', 'sop', 'lor', 'resume', 'exam_score', 'application_doc')),
  original_filename TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS document_payloads (
  document_id TEXT PRIMARY KEY REFERENCES documents(id) ON DELETE CASCADE,
  payload BLOB NOT NULL CHECK (length(payload) BETWEEN 1 AND 4194304)
);

CREATE TABLE IF NOT EXISTS roadmap_milestones (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  program_id TEXT REFERENCES programs(id) ON DELETE SET NULL,
  category TEXT NOT NULL CHECK (category IN (
    'academic_preparation', 'standardized_tests', 'language_examinations',
    'university_research', 'document_preparation', 'scholarship_applications',
    'university_applications', 'interviews', 'visa_preparation', 'pre_departure_planning'
  )),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  due_date TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed')),
  is_auto_generated INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS financial_plans (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  program_id TEXT REFERENCES programs(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  currency TEXT NOT NULL,
  tuition_confirmed INTEGER NOT NULL DEFAULT 0,
  tuition_is_confirmed INTEGER NOT NULL DEFAULT 0,
  program_duration_months INTEGER NOT NULL DEFAULT 12,
  accommodation_est INTEGER NOT NULL DEFAULT 0,
  food_est INTEGER NOT NULL DEFAULT 0,
  transport_est INTEGER NOT NULL DEFAULT 0,
  insurance_est INTEGER NOT NULL DEFAULT 0,
  visa_est INTEGER NOT NULL DEFAULT 0,
  travel_est INTEGER NOT NULL DEFAULT 0,
  other_est INTEGER NOT NULL DEFAULT 0,
  scholarship_offset INTEGER NOT NULL DEFAULT 0,
  notes TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS saved_filters (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  query_json TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS recently_viewed (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  program_id TEXT NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  viewed_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (user_id, program_id)
);

CREATE TABLE IF NOT EXISTS exchange_rates (
  target_currency TEXT PRIMARY KEY,
  base_currency TEXT NOT NULL DEFAULT 'USD',
  rate_from_usd REAL NOT NULL,
  rate_date TEXT NOT NULL,
  source_name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  actor_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  action TEXT NOT NULL,
  summary TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS rate_limit_entries (
  bucket_key TEXT NOT NULL,
  window_start TEXT NOT NULL,
  hit_count INTEGER NOT NULL DEFAULT 1,
  expires_at TEXT NOT NULL,
  PRIMARY KEY (bucket_key, window_start)
);

CREATE TABLE IF NOT EXISTS schema_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS notification_deliveries (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  milestone_id TEXT REFERENCES roadmap_milestones(id) ON DELETE SET NULL,
  dedupe_key TEXT NOT NULL UNIQUE,
  channel TEXT NOT NULL CHECK (channel IN ('in_app', 'email')),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  due_date TEXT,
  status TEXT NOT NULL CHECK (status IN ('pending', 'sent', 'failed')),
  attempt_count INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 3,
  next_retry_at TEXT,
  last_error TEXT,
  sent_at TEXT,
  read_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS fx_sync_runs (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('succeeded', 'failed')),
  rates_updated INTEGER NOT NULL DEFAULT 0,
  rate_date TEXT,
  error_message TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_created ON notification_deliveries(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_retry ON notification_deliveries(status, next_retry_at);
CREATE INDEX IF NOT EXISTS idx_fx_sync_runs_created ON fx_sync_runs(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_programs_country ON programs(country_slug);
CREATE INDEX IF NOT EXISTS idx_programs_degree ON programs(degree_level);
CREATE INDEX IF NOT EXISTS idx_programs_university ON programs(university_id);
CREATE INDEX IF NOT EXISTS idx_programs_country_degree ON programs(country_slug, degree_level);
CREATE INDEX IF NOT EXISTS idx_programs_subject_degree ON programs(subject, degree_level);
CREATE INDEX IF NOT EXISTS idx_shortlists_user ON shortlists(user_id);
CREATE INDEX IF NOT EXISTS idx_applications_user ON applications(user_id);
CREATE INDEX IF NOT EXISTS idx_applications_user_stage ON applications(user_id, stage);
CREATE INDEX IF NOT EXISTS idx_documents_user ON documents(user_id);
CREATE INDEX IF NOT EXISTS idx_roadmap_user ON roadmap_milestones(user_id);
CREATE INDEX IF NOT EXISTS idx_recent_user_time ON recently_viewed(user_id, viewed_at DESC);
CREATE INDEX IF NOT EXISTS idx_rate_limit_expires ON rate_limit_entries(expires_at);
`;

const globalCache = globalThis as unknown as {
  __avenirSqliteDb?: DatabaseSync;
  __avenirSqlitePath?: string;
};

export function getDatabasePath(): string {
  const configured = process.env.AVENIR_DB_PATH;
  if (configured) {
    return path.isAbsolute(configured)
      ? configured
      : path.join(/*turbopackIgnore: true*/ process.cwd(), configured);
  }
  return path.join(/*turbopackIgnore: true*/ process.cwd(), "data", "avenir.db");
}

function loadSqliteModule(): SqliteModule {
  const builtin = process.getBuiltinModule?.("node:sqlite") as SqliteModule | undefined;
  if (!builtin?.DatabaseSync) {
    throw new Error("Node 22+/24 built-in node:sqlite module is unavailable in this runtime.");
  }
  return builtin;
}

function ensureColumn(
  db: DatabaseSync,
  table: string,
  column: string,
  alterSql: string,
): void {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  if (!columns.some((c) => c.name === column)) {
    try {
      db.exec(alterSql);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.toLowerCase().includes("duplicate column")) {
        throw err;
      }
    }
  }
}

export function getDb(): DatabaseSync {
  const dbPath = getDatabasePath();

  if (globalCache.__avenirSqliteDb && globalCache.__avenirSqlitePath === dbPath) {
    return globalCache.__avenirSqliteDb;
  }

  if (dbPath !== ":memory:") {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const { DatabaseSync } = loadSqliteModule();
  const db = new DatabaseSync(dbPath);
  db.exec(SCHEMA_SQL);

  // Additive migrations for pre-existing local SQLite databases
  ensureColumn(
    db,
    "programs",
    "study_format",
    "ALTER TABLE programs ADD COLUMN study_format TEXT NOT NULL DEFAULT 'coursework' CHECK (study_format IN ('coursework', 'research', 'hybrid'));",
  );
  ensureColumn(
    db,
    "programs",
    "department",
    "ALTER TABLE programs ADD COLUMN department TEXT NOT NULL DEFAULT '';",
  );
  ensureColumn(
    db,
    "programs",
    "admissions_cycle",
    "ALTER TABLE programs ADD COLUMN admissions_cycle TEXT NOT NULL DEFAULT '2026-2027';",
  );
  ensureColumn(
    db,
    "programs",
    "field_sources",
    "ALTER TABLE programs ADD COLUMN field_sources TEXT NOT NULL DEFAULT '{}';",
  );
  ensureColumn(
    db,
    "universities",
    "latitude",
    "ALTER TABLE universities ADD COLUMN latitude REAL;",
  );
  ensureColumn(
    db,
    "universities",
    "longitude",
    "ALTER TABLE universities ADD COLUMN longitude REAL;",
  );
  ensureColumn(
    db,
    "profiles",
    "notification_preferences",
    `ALTER TABLE profiles ADD COLUMN notification_preferences TEXT NOT NULL DEFAULT '{"inAppDeadlines":true,"emailDeadlines":false,"leadDays":14}';`,
  );
  ensureColumn(
    db,
    "financial_plans",
    "program_duration_months",
    "ALTER TABLE financial_plans ADD COLUMN program_duration_months INTEGER NOT NULL DEFAULT 12;",
  );

  db.exec("CREATE INDEX IF NOT EXISTS idx_programs_format ON programs(study_format);");
  db.exec("CREATE INDEX IF NOT EXISTS idx_programs_cycle_verified ON programs(admissions_cycle, last_verified_date);");

  globalCache.__avenirSqliteDb = db;
  globalCache.__avenirSqlitePath = dbPath;

  return db;
}

export function resetDbCacheForTests(): void {
  if (globalCache.__avenirSqliteDb) {
    try {
      globalCache.__avenirSqliteDb.close();
    } catch {
      // ignore close errors
    }
  }
  globalCache.__avenirSqliteDb = undefined;
  globalCache.__avenirSqlitePath = undefined;
  const g = globalThis as unknown as {
    __avenirSeededKeys?: Set<string>;
    __avenirSeedInflight?: Map<string, Promise<void>>;
  };
  g.__avenirSeededKeys?.clear();
  g.__avenirSeedInflight?.clear();
  invalidateCatalogueCache();
}
