-- ============================================================================
-- Avenir Phase 2 Migration: Study Format & Composite Query Indexes
-- ============================================================================

ALTER TABLE public.programs
  ADD COLUMN IF NOT EXISTS study_format TEXT NOT NULL DEFAULT 'coursework'
  CHECK (study_format IN ('coursework', 'research', 'hybrid'));

CREATE TABLE IF NOT EXISTS public.schema_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_programs_country_degree
  ON public.programs (country_slug, degree_level);

CREATE INDEX IF NOT EXISTS idx_programs_subject_degree
  ON public.programs (subject, degree_level);

CREATE INDEX IF NOT EXISTS idx_programs_format
  ON public.programs (study_format);

CREATE INDEX IF NOT EXISTS idx_applications_user_stage
  ON public.applications (user_id, stage);
