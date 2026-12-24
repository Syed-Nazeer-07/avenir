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
2. Apply the committed SQL migrations in filename order (including both `0009` files and the timestamped security/storage migration) via the Supabase SQL Editor or `supabase db push`:
   - `supabase/migrations/0001_initial_schema.sql` — relational schema, foreign keys, constraints, and triggers
   - `supabase/migrations/0002_rls_policies.sql` — Row-Level Security (`auth.uid()::text = user_id` and admin helpers)
   - `supabase/migrations/0003_storage_buckets.sql` — private `student-documents` Storage bucket + per-user folder policies
   - `supabase/migrations/0004_seed_verified_data.sql` — initial verified dataset (later migrations expand the catalogue)
   - `supabase/migrations/0005_study_format_and_indexes.sql` — `study_format` column + composite indexes (`idx_programs_country_degree`, `idx_programs_subject_degree`, `idx_programs_format`, `idx_applications_user_stage`)
   - `supabase/migrations/0006_phase3_features.sql` — university coordinates, `department`, `admissions_cycle`, `field_sources`, `notification_preferences`, `program_duration_months`, `schema_meta`, distributed `rate_limit_entries` (server-only RLS), and `INR` reference exchange rate
   - `supabase/migrations/0007_notifications_and_fx_sync.sql` — persistent `notification_deliveries` alert ledger (user-scoped RLS) and `fx_sync_runs` audit log (admin-only RLS), completing all `23` runtime tables
   - `supabase/migrations/0008_catalogue_accuracy_and_urls.sql` — idempotent forward catalogue URL remediation, Imperial MSc Computing staged/2027-tuition update, RWTH M.Sc. Software Systems Engineering phasing-out closure, and verified-record audit marker (`phase5_catalogue_audit`)
   - `supabase/migrations/0009_catalogue_global_expansion.sql` — additive catalogue expansion (apply after 0008; no user data changes)
   - `supabase/migrations/0009_restrict_direct_data_api_access.sql` — restrict direct REST access to application-owned tables
   - `supabase/migrations/0010_catalogue_photo_coverage.sql` — fill missing photo references without altering academic or student records
   - `supabase/migrations/20261224131652_secure_identity_and_document_storage.sql` — explicit identity linking and owner-scoped PostgreSQL document payloads
3. To test natively against any local/CI PostgreSQL 15+ instance via TCP (`pg.Pool`), run:
   - `AVENIR_NATIVE_PG_URL=postgresql://postgres:password@127.0.0.1:5432/avenir_ci npm run test:pg-native` (`.github/workflows/ci.yml` executes this automatically against `postgres:16-alpine` on every push).

### Step B: Configure Google OAuth (Two Supported Paths)

- **Supabase Google OAuth**: Enable Google under **Authentication → Providers** in Supabase and authorize `https://<your-domain>/auth/callback` (plus `https://<project>.supabase.co/auth/v1/callback`). Note: admin privileges require setting `role: "admin"` inside Supabase `app_metadata` (never client-editable `user_metadata`).
- **Direct Google OAuth 2.0 (RFC 7636 PKCE)**: Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH=true`, adding `https://<your-domain>/auth/callback` as an Authorized Redirect URI in Google Cloud Console.

### Step C: Configure Required Environment Variables & Cron Jobs

Set these variables in Vercel / your hosting environment:

- `NEXT_PUBLIC_APP_URL`: `https://your-avenir-domain.com`
- `AVENIR_DB_DRIVER`: `postgres`
- `DATABASE_URL`: PostgreSQL connection string (from Supabase **Settings → Database → Connection string**)
- `AVENIR_PG_SSL_REJECT_UNAUTHORIZED`: omit or `true` for verified TLS certificates (`false` only for self-signed custom hosts)
- `AVENIR_SESSION_SECRET`: 32+ byte random string (`openssl rand -hex 32`)
- `CRON_SECRET`: random Bearer secret used by Vercel Cron (`vercel.json`) to invoke `/api/cron/exchange-rates` (`0 6 * * *`, daily) and `/api/cron/deadline-notifications` (`0 8 * * *`, daily)
- `AVENIR_ENABLE_DEMO_ACCOUNTS`: `false` (strictly disabled in real production runtime)
- `AVENIR_ALLOW_DEV_RESET_URL`: `false` (strictly disabled in real production runtime)
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`: enable Supabase Storage private uploads (`student-documents`) and/or Supabase Auth. When the storage service key is absent, PostgreSQL provides private, durable document storage (4 MiB per file, 20 MiB per account and 100 MiB shared payload limit). Hosted file uploads are limited to 4 MiB to account for function payload limits.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`: enable live password reset & scheduled deadline digest emails via `nodemailer`. Password-reset requests explicitly report unavailability when no delivery service is configured; existing password accounts can connect Google from Profile & Settings after re-entering their password.

### Step D: Deploy & Verify `/api/health`

1. Deploy with `Framework Preset: Next.js` on Node.js `24.x`. Under Vercel's **Hobby** tier, legacy `vercel.json` cron jobs are capped at **once per day** per path (and serverless executions up to 300s), so `vercel.json` schedules daily runs at `06:00 UTC` (`/api/cron/exchange-rates`) and `08:00 UTC` (`/api/cron/deadline-notifications`); upgrade to Pro or use external schedulers only if sub-daily alerts are desired later.
2. Inspect `GET /api/health` to confirm:
   - `driver: "postgres"` and `postgres.valid: true` (25 tables verified)
   - `catalogue`: `16` countries, `60` universities, `250` programs, `64` scholarships
   - `security.demoMode: false`, `security.cronConfigured: true`, `fxRateDate`, and active `smtp` / `oauth` flags

### Step E: Remaining User Cloud Configuration Checklist

1. **Supabase**: Provision project, run all committed migrations, set `role: "admin"` inside Supabase `app_metadata` for steward accounts, and copy `DATABASE_URL` + Supabase API keys to Vercel.
2. **Vercel Hosting**: Import GitHub repository `Syed-Nazeer-07/avenir`, populate environment variables above (`AVENIR_DB_DRIVER=postgres`, `AVENIR_SESSION_SECRET`, `CRON_SECRET`), and deploy.
3. **Google OAuth & SMTP**: Register `https://<your-domain>/auth/callback` in Google Cloud Console (and Supabase Auth if using Supabase OAuth) and supply free-tier SMTP credentials (`SMTP_HOST` / `PORT` / `USER` / `PASS` / `SMTP_FROM`) for password reset & scheduled digests.


### Enable Google sign-in on the live Avenir deployment

Avenir supports the direct Google OAuth authorization-code flow with PKCE. In [Google Auth Platform](https://console.cloud.google.com/auth/clients), configure your app branding and audience, then create an OAuth client of type **Web application**. Set the authorized origin to `https://avenir-navy.vercel.app` and the exact authorized redirect URI to `https://avenir-navy.vercel.app/auth/callback`. For an External app in Testing, add the intended Google accounts as test users.

In Vercel, set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` for Production and confirm `NEXT_PUBLIC_APP_URL=https://avenir-navy.vercel.app`. Store the secret only in Vercel environment settings, never in the repository or chat. Redeploy, confirm `/api/health` reports `googleOAuth: true`, and test sign-in using a permitted Google account. The Google button is displayed only when the provider is configured.
