-- Avenir's catalogue and student data are served through the trusted Node.js
-- PostgreSQL repository layer. Supabase Auth and Storage use separate schemas.
-- Prevent direct Data API clients from bypassing application authorization,
-- including self-promotion through the public.users UPDATE policy.
DO $$
DECLARE client_role text;
BEGIN
  FOREACH client_role IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = client_role) THEN
      EXECUTE format('REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA public FROM %I', client_role);
      EXECUTE format('REVOKE ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public FROM %I', client_role);
      EXECUTE format('REVOKE EXECUTE ON FUNCTION public.is_admin() FROM %I', client_role);
    END IF;
  END LOOP;
END $$;
REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA public FROM PUBLIC;
REVOKE ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC;
ALTER FUNCTION public.is_admin() SET search_path = '';
