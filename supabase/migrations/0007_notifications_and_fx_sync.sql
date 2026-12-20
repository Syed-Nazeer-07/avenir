-- ============================================================================
-- Avenir — Phase 4 Notification Delivery Ledger & FX Sync Audit Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.notification_deliveries (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  milestone_id TEXT REFERENCES public.roadmap_milestones(id) ON DELETE SET NULL,
  dedupe_key TEXT NOT NULL UNIQUE,
  channel TEXT NOT NULL CHECK (channel IN ('in_app', 'email')),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  due_date DATE,
  status TEXT NOT NULL CHECK (status IN ('pending', 'sent', 'failed')),
  attempt_count INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 3,
  next_retry_at TIMESTAMPTZ,
  last_error TEXT,
  sent_at TIMESTAMPTZ,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.notification_deliveries ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'notification_deliveries'
      AND policyname = 'Own notification deliveries CRUD'
  ) THEN
    CREATE POLICY "Own notification deliveries CRUD"
      ON public.notification_deliveries
      FOR ALL
      USING (user_id = auth.uid()::text)
      WITH CHECK (user_id = auth.uid()::text);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_notifications_user_created
  ON public.notification_deliveries(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_retry
  ON public.notification_deliveries(status, next_retry_at);

CREATE TABLE IF NOT EXISTS public.fx_sync_runs (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('succeeded', 'failed')),
  rates_updated INTEGER NOT NULL DEFAULT 0,
  rate_date DATE,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.fx_sync_runs ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'fx_sync_runs'
      AND policyname = 'Admin read fx sync runs'
  ) THEN
    CREATE POLICY "Admin read fx sync runs"
      ON public.fx_sync_runs
      FOR SELECT
      USING (public.is_admin());
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'fx_sync_runs'
      AND policyname = 'Admin write fx sync runs'
  ) THEN
    CREATE POLICY "Admin write fx sync runs"
      ON public.fx_sync_runs
      FOR ALL
      USING (public.is_admin())
      WITH CHECK (public.is_admin());
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_fx_sync_runs_created
  ON public.fx_sync_runs(created_at DESC);
