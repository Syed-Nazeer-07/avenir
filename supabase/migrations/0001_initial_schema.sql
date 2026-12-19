-- ============================================================================
-- Avenir — PostgreSQL / Supabase Initial Relational Schema
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Users (mirrors auth.users in Supabase mode or standalone in custom PG)
CREATE TABLE IF NOT EXISTS public.users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Sessions (local / custom PostgreSQL session tracking)
CREATE TABLE IF NOT EXISTS public.sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Password Reset Tokens
CREATE TABLE IF NOT EXISTS public.password_reset_tokens (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Student Academic Profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  user_id TEXT PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  education_level TEXT,
  academic_background TEXT,
  gpa_value NUMERIC(6,2),
  gpa_scale TEXT NOT NULL DEFAULT '4.0' CHECK (gpa_scale IN ('4.0', '10.0', '100', 'uk_class', 'german_5', 'other')),
  preferred_degree TEXT CHECK (preferred_degree IN ('bachelor', 'master', 'phd')),
  field_of_study TEXT,
  target_countries JSONB NOT NULL DEFAULT '[]'::jsonb,
  target_intake TEXT,
  budget_amount_usd INTEGER,
  gre_quant INTEGER,
  gre_verbal INTEGER,
  gre_awa NUMERIC(3,1),
  ielts_score NUMERIC(3,1),
  toefl_score INTEGER,
  work_experience_months INTEGER,
  research_experience_summary TEXT,
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Verified Countries
CREATE TABLE IF NOT EXISTS public.countries (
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
  last_verified_date DATE NOT NULL,
  academic_year TEXT NOT NULL,
  verification_status TEXT NOT NULL CHECK (verification_status IN ('verified', 'partial', 'unverified'))
);

-- 6. Verified Universities
CREATE TABLE IF NOT EXISTS public.universities (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  country_slug TEXT NOT NULL REFERENCES public.countries(slug) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  city TEXT NOT NULL,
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
  last_verified_date DATE NOT NULL,
  academic_year TEXT NOT NULL,
  verification_status TEXT NOT NULL CHECK (verification_status IN ('verified', 'partial', 'unverified'))
);

-- 7. Verified Academic Programs
CREATE TABLE IF NOT EXISTS public.programs (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  university_id TEXT NOT NULL REFERENCES public.universities(id) ON DELETE CASCADE,
  university_slug TEXT NOT NULL,
  country_slug TEXT NOT NULL REFERENCES public.countries(slug) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  degree_level TEXT NOT NULL CHECK (degree_level IN ('bachelor', 'master', 'phd')),
  subject TEXT NOT NULL,
  specialization TEXT NOT NULL,
  duration_months INTEGER NOT NULL,
  delivery_language TEXT NOT NULL,
  intake_terms JSONB NOT NULL DEFAULT '[]'::jsonb,
  application_status TEXT NOT NULL CHECK (application_status IN ('open', 'upcoming', 'rolling', 'closed')),
  application_deadline DATE,
  deadline_notes TEXT NOT NULL,
  tuition_annual_amount INTEGER,
  currency TEXT NOT NULL,
  fee_category TEXT NOT NULL,
  tuition_notes TEXT NOT NULL,
  application_fee_amount INTEGER,
  application_fee_currency TEXT,
  min_gpa_4_scale NUMERIC(3,2),
  academic_requirement_summary TEXT NOT NULL,
  ielts_min NUMERIC(2,1),
  toefl_min INTEGER,
  language_policy_notes TEXT NOT NULL,
  gre_policy TEXT NOT NULL CHECK (gre_policy IN ('required', 'optional', 'not_required', 'program_dependent', 'unverified')),
  gre_min_quant INTEGER,
  gre_notes TEXT NOT NULL,
  scholarship_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  source_url TEXT NOT NULL,
  source_organization TEXT NOT NULL,
  last_verified_date DATE NOT NULL,
  academic_year TEXT NOT NULL,
  verification_status TEXT NOT NULL CHECK (verification_status IN ('verified', 'partial', 'unverified'))
);

-- 8. Verified Scholarships
CREATE TABLE IF NOT EXISTS public.scholarships (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  provider TEXT NOT NULL,
  country_slug TEXT NOT NULL,
  university_slug TEXT,
  funding_coverage TEXT NOT NULL CHECK (funding_coverage IN ('fully_funded', 'partially_funded', 'tuition_only')),
  amount_summary TEXT NOT NULL,
  degree_levels JSONB NOT NULL DEFAULT '[]'::jsonb,
  eligibility_summary TEXT NOT NULL,
  application_instructions TEXT NOT NULL,
  deadline DATE,
  deadline_notes TEXT NOT NULL,
  source_url TEXT NOT NULL,
  source_organization TEXT NOT NULL,
  last_verified_date DATE NOT NULL,
  academic_year TEXT NOT NULL,
  verification_status TEXT NOT NULL CHECK (verification_status IN ('verified', 'partial', 'unverified'))
);

-- 9. Shortlist Categories
CREATE TABLE IF NOT EXISTS public.shortlist_categories (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, name)
);

-- 10. Shortlists
CREATE TABLE IF NOT EXISTS public.shortlists (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  program_id TEXT NOT NULL REFERENCES public.programs(id) ON DELETE CASCADE,
  category_id TEXT REFERENCES public.shortlist_categories(id) ON DELETE SET NULL,
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('high', 'medium', 'low')),
  notes TEXT NOT NULL DEFAULT '',
  is_favorite BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, program_id)
);

-- 11. Applications
CREATE TABLE IF NOT EXISTS public.applications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  program_id TEXT NOT NULL REFERENCES public.programs(id) ON DELETE CASCADE,
  stage TEXT NOT NULL DEFAULT 'considering' CHECK (stage IN (
    'considering', 'preparing', 'ready_to_apply', 'submitted', 'under_review',
    'interview', 'offer_received', 'rejected', 'withdrawn', 'enrolled'
  )),
  target_intake TEXT NOT NULL,
  deadline_override DATE,
  application_fee_paid BOOLEAN NOT NULL DEFAULT FALSE,
  application_fee_amount INTEGER,
  application_fee_currency TEXT,
  portal_url TEXT,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Application Tasks
CREATE TABLE IF NOT EXISTS public.application_tasks (
  id TEXT PRIMARY KEY,
  application_id TEXT NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  due_date DATE,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0
);

-- 13. Student Documents
CREATE TABLE IF NOT EXISTS public.documents (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  application_id TEXT REFERENCES public.applications(id) ON DELETE SET NULL,
  category TEXT NOT NULL CHECK (category IN ('transcript', 'sop', 'lor', 'resume', 'exam_score', 'application_doc')),
  original_filename TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. Roadmap Milestones
CREATE TABLE IF NOT EXISTS public.roadmap_milestones (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  program_id TEXT REFERENCES public.programs(id) ON DELETE SET NULL,
  category TEXT NOT NULL CHECK (category IN (
    'academic_preparation', 'standardized_tests', 'language_examinations',
    'university_research', 'document_preparation', 'scholarship_applications',
    'university_applications', 'interviews', 'visa_preparation', 'pre_departure_planning'
  )),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  due_date DATE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed')),
  is_auto_generated BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. Financial Plans
CREATE TABLE IF NOT EXISTS public.financial_plans (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  program_id TEXT REFERENCES public.programs(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  currency TEXT NOT NULL,
  tuition_confirmed INTEGER NOT NULL DEFAULT 0,
  tuition_is_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
  accommodation_est INTEGER NOT NULL DEFAULT 0,
  food_est INTEGER NOT NULL DEFAULT 0,
  transport_est INTEGER NOT NULL DEFAULT 0,
  insurance_est INTEGER NOT NULL DEFAULT 0,
  visa_est INTEGER NOT NULL DEFAULT 0,
  travel_est INTEGER NOT NULL DEFAULT 0,
  other_est INTEGER NOT NULL DEFAULT 0,
  scholarship_offset INTEGER NOT NULL DEFAULT 0,
  notes TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. Saved Filters
CREATE TABLE IF NOT EXISTS public.saved_filters (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  query_json TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 17. Recently Viewed Programs
CREATE TABLE IF NOT EXISTS public.recently_viewed (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  program_id TEXT NOT NULL REFERENCES public.programs(id) ON DELETE CASCADE,
  viewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, program_id)
);

-- 18. Exchange Rates
CREATE TABLE IF NOT EXISTS public.exchange_rates (
  target_currency TEXT PRIMARY KEY,
  base_currency TEXT NOT NULL DEFAULT 'USD',
  rate_from_usd NUMERIC(12,6) NOT NULL,
  rate_date DATE NOT NULL,
  source_name TEXT NOT NULL
);

-- 19. Audit Logs (Admin Catalogue Modifications)
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id TEXT PRIMARY KEY,
  actor_user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  action TEXT NOT NULL,
  summary TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Performance indexes
CREATE INDEX IF NOT EXISTS idx_programs_country ON public.programs(country_slug);
CREATE INDEX IF NOT EXISTS idx_programs_degree ON public.programs(degree_level);
CREATE INDEX IF NOT EXISTS idx_programs_university ON public.programs(university_id);
CREATE INDEX IF NOT EXISTS idx_shortlists_user ON public.shortlists(user_id);
CREATE INDEX IF NOT EXISTS idx_applications_user ON public.applications(user_id);
CREATE INDEX IF NOT EXISTS idx_documents_user ON public.documents(user_id);
CREATE INDEX IF NOT EXISTS idx_roadmap_user ON public.roadmap_milestones(user_id);
CREATE INDEX IF NOT EXISTS idx_recent_user_time ON public.recently_viewed(user_id, viewed_at DESC);
