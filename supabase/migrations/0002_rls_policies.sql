-- ============================================================================
-- Avenir — Supabase Row-Level Security (RLS) Policies
-- ============================================================================

-- Enable RLS across all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.password_reset_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.countries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.universities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scholarships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shortlist_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shortlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roadmap_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financial_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_filters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recently_viewed ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exchange_rates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Helper: check if authenticated user holds admin role
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users
    WHERE id = auth.uid()::text AND role = 'admin'
  );
$$;

-- Public verified catalogue tables: anyone can read; only admins can mutate
CREATE POLICY "Public read countries" ON public.countries FOR SELECT USING (TRUE);
CREATE POLICY "Admin write countries" ON public.countries FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public read universities" ON public.universities FOR SELECT USING (TRUE);
CREATE POLICY "Admin write universities" ON public.universities FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public read programs" ON public.programs FOR SELECT USING (TRUE);
CREATE POLICY "Admin write programs" ON public.programs FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public read scholarships" ON public.scholarships FOR SELECT USING (TRUE);
CREATE POLICY "Admin write scholarships" ON public.scholarships FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "Public read exchange rates" ON public.exchange_rates FOR SELECT USING (TRUE);
CREATE POLICY "Admin write exchange rates" ON public.exchange_rates FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- User & Profile isolation
CREATE POLICY "Users read own account" ON public.users FOR SELECT USING (id = auth.uid()::text OR public.is_admin());
CREATE POLICY "Users update own name" ON public.users FOR UPDATE USING (id = auth.uid()::text) WITH CHECK (id = auth.uid()::text);

CREATE POLICY "Own profile CRUD" ON public.profiles
  FOR ALL USING (user_id = auth.uid()::text) WITH CHECK (user_id = auth.uid()::text);

CREATE POLICY "Own shortlist categories CRUD" ON public.shortlist_categories
  FOR ALL USING (user_id = auth.uid()::text) WITH CHECK (user_id = auth.uid()::text);

CREATE POLICY "Own shortlists CRUD" ON public.shortlists
  FOR ALL USING (user_id = auth.uid()::text) WITH CHECK (user_id = auth.uid()::text);

CREATE POLICY "Own applications CRUD" ON public.applications
  FOR ALL USING (user_id = auth.uid()::text) WITH CHECK (user_id = auth.uid()::text);

CREATE POLICY "Own application tasks CRUD" ON public.application_tasks
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.applications a
      WHERE a.id = application_id AND a.user_id = auth.uid()::text
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.applications a
      WHERE a.id = application_id AND a.user_id = auth.uid()::text
    )
  );

CREATE POLICY "Own documents CRUD" ON public.documents
  FOR ALL USING (user_id = auth.uid()::text) WITH CHECK (user_id = auth.uid()::text);

CREATE POLICY "Own roadmap milestones CRUD" ON public.roadmap_milestones
  FOR ALL USING (user_id = auth.uid()::text) WITH CHECK (user_id = auth.uid()::text);

CREATE POLICY "Own financial plans CRUD" ON public.financial_plans
  FOR ALL USING (user_id = auth.uid()::text) WITH CHECK (user_id = auth.uid()::text);

CREATE POLICY "Own saved filters CRUD" ON public.saved_filters
  FOR ALL USING (user_id = auth.uid()::text) WITH CHECK (user_id = auth.uid()::text);

CREATE POLICY "Own recently viewed CRUD" ON public.recently_viewed
  FOR ALL USING (user_id = auth.uid()::text) WITH CHECK (user_id = auth.uid()::text);

CREATE POLICY "Admin read audit logs" ON public.audit_logs
  FOR SELECT USING (public.is_admin());
CREATE POLICY "Admin insert audit logs" ON public.audit_logs
  FOR INSERT WITH CHECK (public.is_admin());
