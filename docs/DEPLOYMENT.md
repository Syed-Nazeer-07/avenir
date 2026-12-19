# Avenir — Deployment Guide (Vercel / Node + PostgreSQL / Supabase)

## 1. Local Development Verification (Zero-Config SQLite)

1. Optionally copy `.env.example` to `.env.local` (omitting cloud credentials runs Avenir automatically on local SQLite `data/avenir.db` in development/test).
2. Install dependencies: `npm install`
3. Start development server: `npm run dev`
4. Or run a single-node local production preview:
   - `npm run build`
   - `AVENIR_ALLOW_SQLITE_IN_PRODUCTION=true npm run start`

> **Production Safety Guard**: Without `DATABASE_URL`, production server startup (`NODE_ENV=production`) refuses to silently fall back to SQLite unless `AVENIR_ALLOW_SQLITE_IN_PRODUCTION=true` is explicitly provided.

## 2. Free-Tier Production Architecture (Vercel + Supabase + SMTP)

### Step A: Provision Supabase PostgreSQL, Auth & Private Storage

1. Create a free-tier Supabase project at `https://supabase.com`.
2. Apply all six SQL migrations in strict numerical order (`0001` through `0006`) via the Supabase SQL Editor or `supabase db push`:
   - `supabase/migrations/0001_initial_schema.sql` — relational schema, foreign keys, constraints, and triggers
   - `supabase/migrations/0002_rls_policies.sql` — Row-Level Security (`auth.uid()::text = user_id` and admin helpers)
   - `supabase/migrations/0003_storage_buckets.sql` — private `student-documents` Storage bucket + per-user folder policies
   - `supabase/migrations/0004_seed_verified_data.sql` — verified dataset (`12` countries, `50` universities with WGS84 coordinates, `210` programs, `64` scholarships)
   - `supabase/migrations/0005_study_format_and_indexes.sql` — `study_format` column + composite indexes (`idx_programs_country_degree`, `idx_programs_subject_degree`, `idx_programs_format`, `idx_applications_user_stage`)
   - `supabase/migrations/0006_phase3_features.sql` — university coordinates, `department`, `admissions_cycle`, `field_sources`, `notification_preferences`, `program_duration_months`, `schema_meta`, distributed `rate_limit_entries` (server-only RLS), and `INR` reference exchange rate
3. Alternatively, execute the same schema on any standard PostgreSQL 15+ instance (e.g., Neon, Supabase, Railway) using a minimal `auth.uid()` shim if not using Supabase Auth (`tests/integration/postgres.integration.test.ts` verifies this flow directly on PostgreSQL/PGlite).

### Step B: Configure Google OAuth (Two Supported Paths)

- **Supabase Google OAuth**: Enable Google under **Authentication → Providers** in Supabase and authorize `https://<your-domain>/auth/callback` (plus `https://<project>.supabase.co/auth/v1/callback`).
- **Direct Google OAuth 2.0**: Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH=true`, adding `https://<your-domain>/auth/callback` as an Authorized Redirect URI in Google Cloud Console.

### Step C: Configure Required Environment Variables

Set these variables in Vercel / your hosting environment:

- `NEXT_PUBLIC_APP_URL`: `https://your-avenir-domain.com`
- `AVENIR_DB_DRIVER`: `postgres`
- `DATABASE_URL`: PostgreSQL connection string (from Supabase **Settings → Database → Connection string**)
- `AVENIR_SESSION_SECRET`: 32+ byte random string (`openssl rand -hex 32`)
- `AVENIR_ENABLE_DEMO_ACCOUNTS`: `false` (strictly disabled in real production runtime)
- `AVENIR_ALLOW_DEV_RESET_URL`: `false` (strictly disabled in real production runtime)
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`: enable Supabase Storage private uploads (`student-documents`) and/or Supabase Auth
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`: enable live password reset & deadline alert emails via `nodemailer` (e.g., Brevo / Resend SMTP free tier)

### Step D: Deploy & Verify `/api/health`

1. Deploy with `Framework Preset: Next.js` on Node.js `24.x`.
2. Inspect `GET /api/health` to confirm:
   - `driver: "postgres"` and `postgres.valid: true`
   - `catalogue`: `12` countries, `50` universities, `210` programs, `64` scholarships
   - `security.demoMode: false` and configured `smtp` / `oauth` statuses
