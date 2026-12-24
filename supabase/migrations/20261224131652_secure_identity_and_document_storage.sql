-- Server-only identity bindings and bounded private database document storage.
-- Existing account IDs, password hashes, and document metadata remain unchanged.
CREATE TABLE IF NOT EXISTS public.external_auth_identities (
  identity_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_external_auth_user ON public.external_auth_identities(user_id);
ALTER TABLE public.external_auth_identities ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.document_payloads (
  document_id TEXT PRIMARY KEY REFERENCES public.documents(id) ON DELETE CASCADE,
  payload BYTEA NOT NULL CHECK (octet_length(payload) BETWEEN 1 AND 4194304)
);
ALTER TABLE public.document_payloads ENABLE ROW LEVEL SECURITY;

-- No direct Data API access: the Node repository enforces membership and ownership.
REVOKE ALL ON public.external_auth_identities, public.document_payloads FROM PUBLIC;
DO $$
DECLARE client_role text;
BEGIN
  FOREACH client_role IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = client_role) THEN
      EXECUTE format('REVOKE ALL ON public.external_auth_identities, public.document_payloads FROM %I', client_role);
    END IF;
  END LOOP;
END $$;
