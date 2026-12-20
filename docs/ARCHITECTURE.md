# Avenir — System Architecture

## 1. Layered Design

Avenir strictly separates presentation, pure domain logic, database adapters/repositories, and environment-hardened infrastructure:

- **Presentation (`src/app/**`, `src/components/**`)**:
  - Next.js `16.5.3` App Router Server Components for direct SSR state hydration without full-page auth loading flashes or login/register full-page reloads (`router.replace` + `router.refresh`), paired with localized route `loading.tsx` skeletons (`/discover`, `/dashboard`, `/explore`, `/match`, `/compare`, `/programs/[slug]`).
  - Modular interactive workbenches including `DiscoverWorkbench` (`src/components/discover/*`), Server-Component `LandingShowcase` with isolated client islands (`HeroSearchBar`, `CatalogPreviewSection`, `InteractiveComparisonSection`, `JourneyAndScholarshipsSection`, and `FaqAccordion` inside `src/components/landing/*`), zero-dependency SVG charts (`ComparisonCostChart`, `FinancialCostChart`), dynamically loaded Leaflet + automatic tile-failure SVG fallback (`src/components/explore/*`), `MatchWorkbench`, `ProgramDetailView`, `DeadlineInboxBanner`, and `RoadmapCalendar`.
- **Pure Business Logic, Notifications & FX Sync (`src/lib/**`)**:
  - `src/lib/matching/engine.ts` — Deterministic compatibility scoring across academics, published requirements, budget fit (`USD`/`INR`), degree, specialization, country, intake, and experience without fabricated acceptance probabilities.
  - `src/lib/eligibility/engine.ts` — Rule engine comparing recorded profile attributes against published minimum criteria with explicit scale conversion disclosures.
  - `src/lib/notifications/dispatcher.ts` — Idempotent deadline alert dispatcher (`notification_deliveries` ledger, unique `dedupe_key` per user/milestone/date/channel, in-app `Mark read`, and SMTP email delivery with `2^(attempt-1) * 15m` exponential backoff up to 3 attempts).
  - `src/lib/currency/converter.ts` & `src/lib/currency/sync.ts` — Explicit FX snapshot conversion (`USD` base across `USD`, `GBP`, `EUR`, `CAD`, `CHF`, `AUD`, `SGD`, `SEK`, `JPY`, `INR`) and live exchange-rate sync fetching `Frankfurter / ECB` with `Open ExchangeRate-API` fallback, Zod payload validation, transactional `exchange_rates` + `fx_sync_runs` persistence, and cache invalidation.
  - `src/lib/finance/estimator.ts` — Separates confirmed tuition from editable living, visa, travel, and insurance estimates, computing both Year 1 and total multi-year program requirements.
  - `src/lib/deadlines/calculator.ts` — UTC date arithmetic classifying deadlines into `urgent`, `upcoming`, `planned`, `passed`, `rolling`, or `unverified`.
  - `src/lib/catalogue/integrity.ts` — Catalogue duplicate detection, stale-date flags, expired cycle deadline rollover queue, missing-data queues, and SSRF-safe public HTTPS hostname checks.
  - `src/lib/roadmap/generator.ts` — Generates chronologically ordered 10-phase milestones anchored to saved shortlists, scholarships, applications, and intake terms.
  - `src/lib/validation/schemas.ts` — Shared Zod v4 validation enforced on both client and server.
- **Unified Database Abstraction & Caching (`src/lib/db/**`)**:
  - `src/lib/db/adapter.ts` exposes a single async `DbClient` interface supporting both **PostgreSQL (`pg.Pool` / `@electric-sql/pglite`)** and **SQLite (`node:sqlite`)** through positional `$1..$n` SQL and atomic transactions (`BEGIN/COMMIT/ROLLBACK`).
  - `src/lib/db/postgres.ts` validates all `23` required production PostgreSQL tables (`REQUIRED_PG_TABLES`), handles `AVENIR_PG_SSL_REJECT_UNAUTHORIZED` TLS configuration, attaches `pool.on("error")` stability handlers, and provides test teardown cleanup (`closePgPoolForTests()`).
  - Fail-fast production contract (`src/lib/config/env.ts`): when `NODE_ENV=production` at server runtime, missing `DATABASE_URL` throws instead of silently falling back to SQLite unless `AVENIR_ALLOW_SQLITE_IN_PRODUCTION=true` is explicitly set.
  - Modular async repositories (`src/lib/db/repositories/catalogue.ts`, `users.ts`, `workspace.ts`, `admin.ts`) including SQL server-side pagination/filtering (`searchProgramsPaginated()` prioritizing active upcoming cutoffs on `deadline_asc`).
  - `src/lib/db/cache.ts` caches catalogue lookups keyed by active driver and target, with automatic invalidation on admin or FX sync updates.
- **Persistence, Auth, Cron, Email & Storage**:
  - **Zero-Config Local Mode**: `node:sqlite` (`data/avenir.db` with `WAL`, `busy_timeout = 5000`, `foreign_keys = ON`), scrypt-hashed passwords + HMAC-SHA256 session cookies with rotation (`src/lib/auth/session.ts`), and local isolated uploads (`data/storage/<userId>/`).
  - **Production Hardened Mode**: Complete PostgreSQL schema & migrations (`supabase/migrations/0001..0008`), Row-Level Security (`auth.uid()::text = user_id`), server-controlled `app_metadata.role` admin elevation guard, RFC 7636 `S256` PKCE + `timingSafeEqual` Google OAuth 2.0 (`/api/auth/google`, `/auth/callback`), distributed `rate_limit_entries` rate limiting, daily Vercel Cron routes (`/api/cron/exchange-rates` at `06:00 UTC`, `/api/cron/deadline-notifications` at `08:00 UTC` per Hobby plan limits) protected by constant-time `CRON_SECRET`, private Supabase `student-documents` storage (`src/lib/storage/supabase-storage.ts`), and `nodemailer` SMTP transport (`src/lib/email/mailer.ts`).

## 2. Security, Rate Limiting & Headers

- **Proxy Protection & CSRF Guard (`src/proxy.ts`, `src/lib/security/csrf.ts`)**: Guards workspace routes (`/dashboard`, `/match`, `/shortlist`, `/applications`, `/documents`, `/financial-planner`, `/roadmap`, `/profile`, `/admin`, `/onboarding`) and enforces same-origin `Origin` / `Referer` / `Sec-Fetch-Site` verification (`403`) on state-mutating `/api/*` requests.
- **API & Cron Authorization**: Protected student endpoints call `requireApiUser()` and enforce `user_id` ownership; admin endpoints require `requireAdminApiUser()` (`app_metadata.role === "admin"`, never `user_metadata.role`); scheduled cron endpoints require `authorizeCronOrAdmin()` verifying `CRON_SECRET` in constant time via `crypto.timingSafeEqual` (or an authenticated admin session).
- **Database-Backed Rate Limiting (`src/lib/security/rate-limit.ts`)**: Sliding-window per-client counters persisted in `rate_limit_entries` (atomic `ON CONFLICT ... RETURNING` in PostgreSQL and SQLite) return `429 Too Many Requests` + `Retry-After` on `/api/auth/login`, `/api/auth/register`, `/api/auth/reset-request`, and `/api/documents`.
- **HTTP Security Headers (`next.config.ts`)**: Enforces `Content-Security-Policy` (restricting `img-src` to `'self'`, `data:`, `blob:`, `https://tile.openstreetmap.org`, `https://*.tile.openstreetmap.org`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and `Strict-Transport-Security`.
- **Document Upload Validation (`src/lib/storage/documents.ts`)**: Enforces extension allowlisting (`.pdf`, `.docx`, `.png`, `.jpg`), MIME verification, 10 MB size ceiling, magic-byte file signature checks, and `Cache-Control: private, no-store` owner-only downloads.
