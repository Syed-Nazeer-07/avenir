-- ============================================================================
-- Avenir — Phase 3 Schema Additions, Coordinates, Match, INR & Rate Limiting
-- ============================================================================

-- 1. University geographic coordinates for Avenir Explore
ALTER TABLE public.universities
  ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;

-- 2. Program department, admissions cycle, and field-level source attribution
ALTER TABLE public.programs
  ADD COLUMN IF NOT EXISTS department TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS admissions_cycle TEXT NOT NULL DEFAULT '2026-2027',
  ADD COLUMN IF NOT EXISTS field_sources JSONB NOT NULL DEFAULT '{}'::jsonb;

-- 3. Notification preferences on profiles for Avenir Journey deadline alerts
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS notification_preferences JSONB NOT NULL DEFAULT '{"inAppDeadlines":true,"emailDeadlines":false,"leadDays":14}'::jsonb;

-- 4. Program duration in financial plans for total-program cost comparison
ALTER TABLE public.financial_plans
  ADD COLUMN IF NOT EXISTS program_duration_months INTEGER NOT NULL DEFAULT 12;

-- 5. Schema metadata table (catalogue versioning parity with SQLite)
CREATE TABLE IF NOT EXISTS public.schema_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

ALTER TABLE public.schema_meta ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'schema_meta' AND policyname = 'Public read schema_meta'
  ) THEN
    CREATE POLICY "Public read schema_meta" ON public.schema_meta FOR SELECT USING (TRUE);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'schema_meta' AND policyname = 'Admin write schema_meta'
  ) THEN
    CREATE POLICY "Admin write schema_meta" ON public.schema_meta FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
  END IF;
END $$;

-- 6. Distributed rate limiting table (no client RLS read/write policies -> server-only)
CREATE TABLE IF NOT EXISTS public.rate_limit_entries (
  bucket_key TEXT NOT NULL,
  window_start TIMESTAMPTZ NOT NULL,
  hit_count INTEGER NOT NULL DEFAULT 1,
  expires_at TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (bucket_key, window_start)
);

ALTER TABLE public.rate_limit_entries ENABLE ROW LEVEL SECURITY;

-- 7. Performance & verification indexes
CREATE INDEX IF NOT EXISTS idx_universities_geo ON public.universities(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_programs_cycle_verified ON public.programs(admissions_cycle, last_verified_date);
CREATE INDEX IF NOT EXISTS idx_rate_limit_expires ON public.rate_limit_entries(expires_at);

-- 8. INR display currency rate snapshot
INSERT INTO public.exchange_rates (target_currency, base_currency, rate_from_usd, rate_date, source_name)
VALUES ('INR', 'USD', 84.6, '2026-12-01', 'RBI / Federal Reserve Reference Snapshot')
ON CONFLICT (target_currency) DO UPDATE SET
  rate_from_usd = EXCLUDED.rate_from_usd,
  rate_date = EXCLUDED.rate_date,
  source_name = EXCLUDED.source_name;
