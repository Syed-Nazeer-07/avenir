# Avenir — A world beyond borders.

**Avenir** is an international higher-education discovery, compatibility assessment, side-by-side comparison, financial planning, and application tracking platform engineered with Next.js App Router, TypeScript (`strict`), Tailwind CSS, unified asynchronous PostgreSQL + SQLite persistence, and verifiable institutional data.

![Avenir Landing Page](docs/screenshots/01-landing-1920.png)

---

## Key Capabilities & Product Modules

### Discovery, Mapping & Program Intelligence
- **Editorial Landing Showcase (`/`)**: Server-Component landing architecture with isolated interactive client islands (`HeroSearchBar`, `CatalogPreviewSection`, `InteractiveComparisonSection`, `JourneyAndScholarshipsSection`, and `FaqAccordion`), WebP hero optimization (`fetchPriority="high"`), sticky responsive navigation, accessible typeahead search (`role="listbox"`), 12 country spotlights, multi-currency fee comparison preview (including `INR`), eligibility & cost examples, roadmap phase scrubber, scholarship ledger, and `prefers-reduced-motion` support.
- **Server-Paginated Program Workbench (`/discover`)**: Modular filter sidebar and mobile drawer filtering across `12` destinations, cities, degree levels (`bachelor`, `master`, `phd`), disciplines, specializations, study format (`coursework` / `research` / `hybrid`), duration bounds, USD tuition ceilings, intakes, GPA/IELTS/TOEFL floors, GRE policy, scholarships, deadlines, and shortlist status — backed by SQL server-side pagination (`searchProgramsPaginated()`, `24` rows/page, sorting active upcoming deadlines first), Card Grid vs. Dense Table views, saved presets, and shareable filter URLs.
- **Avenir Explore Geographic Discovery (`/explore`)**: Interactive university campus discovery powered by dynamically loaded Leaflet (`https://tile.openstreetmap.org`) over `60` institutional location markers, with **automatic tile-failure / timeout detection (`2.5s`)** that switches seamlessly to the built-in **zero-tile vector SVG world atlas** (`GeographicFallbackView`), Grid view, Table view, budget/degree filters, and one-click shortlisting & comparison launch.
- **Individual Program Detail Pages (`/programs/[slug]`)**: Dedicated academic curriculum profiles separating department, admissions cycle, official format/duration, published academic & language prerequisites, GRE policy, active vs. expired cycle deadline labels (`Cycle closed · verify next`), linked scholarships, field-level source references (`fieldSources`), explicit unavailable-data notices, and inline eligibility checks.
- **University & Country Guides (`/universities/[slug]`, `/destinations`, `/destinations/[slug]`)**: Institutional profiles and grading/work-visa summaries across **United States, United Kingdom, Canada, Germany, Switzerland, Australia, Netherlands, Singapore, Sweden, France, Japan, and Ireland**.

### Decision Engines & Student Workspace
- **Avenir Match (`/match`)**: Explainable profile-to-program compatibility scoring across academic standing, language/GRE rules, budget alignment (`USD` / `INR`), preferred degree, specialization, target countries, intake, and experience. Compatibility scores strictly measure fit against published criteria — **never fabricated admission odds or guarantees**.
- **Side-by-Side Comparison Engine (`/compare`)**: Compare 2–4 programs across `10` reference currencies (`USD`, `EUR`, `GBP`, `CAD`, `CHF`, `AUD`, `SGD`, `SEK`, `JPY`, `INR`) with dated FX disclosures and live Exchange Rate sync support, difference highlighting, methodology warnings, and a custom SVG comparison chart (zero Recharts dependency bloat).
- **Explainable Eligibility (`/eligibility`)**: Rule-based status across `meets_minimum`, `partially_satisfied`, `does_not_meet`, and `insufficient_information` with grading-scale conversion caveats.
- **Multi-Year Study-Abroad Cost Estimator (`/financial-planner`)**: Separates `Confirmed institutional tuition` from user-overrideable accommodation, food, transit, insurance, visa, initial travel, and contingency lines across **Year 1 Annual** vs. **Full Program Duration** (`programDurationMonths`), adds `INR` currency conversion, custom SVG cost chart, and multi-scenario comparison tables.
- **Avenir Journey & Deadline Notifications (`/roadmap`, `/dashboard`)**: Interactive 10-phase admissions timeline generated backwards from shortlisted deadlines, scholarship cutoffs, and application stages — with monthly **Calendar view**, `.ics` export, persisted in-app notification delivery ledger (`notification_deliveries`, `dedupe_key` deduplication, `Mark read`), SMTP email digest delivery with exponential backoff (`2^(attempt-1)*15m`, max 3 attempts), and Vercel Cron support (`/api/cron/deadline-notifications`).
- **Shortlist, Applications & Private Document Vault (`/shortlist`, `/applications`, `/documents`)**: Custom shortlist categories & notes, 10-stage Kanban + List application tracker with per-application checklist tasks, and private document storage (extension + MIME + magic-byte inspection, 10 MB cap, private owner-only download authorization).
- **Admin Data Stewardship & Verification Queue (`/admin`)**: Role-gated (`app_metadata.role === "admin"`) governance console with an automated integrity scanner (`auditCatalogueIntegrity()`), Verification Queue missing-data audit, **Expired Cycle Deadlines Requiring Rollover** queue, manual `Refresh FX` sync trigger (`Frankfurter / ECB` + `Open ER-API` fallback), SSRF-safe live HTTPS source checking, audit logs, and verified JSON export.

| Avenir Explore (Vector Atlas) | Program Detail (`/programs/[slug]`) |
| :---: | :---: |
| ![Avenir Explore Vector Atlas](docs/screenshots/11b-explore-vector-1440.png) | ![Program Detail Page](docs/screenshots/12-program-detail-1440.png) |

| Avenir Match (`/match`) | Cost Estimator (`INR` & Full Program) |
| :---: | :---: |
| ![Avenir Match](docs/screenshots/13-match-1440.png) | ![Financial Planner](docs/screenshots/09-financial-planner-1440.png) |

---

## Verified Dataset Statistics (`npm run catalogue:audit`)

- **Study Destinations**: `16` source-linked national guides with grading scale and post-study work rules
- **Universities**: `60` institutions with approximate campus location markers and real, individually reviewed, locally hosted campus photography. All 16 destinations also have licensed photography.
- **Academic Programs**: `250` source-linked programs (`153` verified, `97` partial, `0` unverified) spanning Computer Science, AI, Machine Learning, Software Engineering, Cybersecurity, Data Science, and ECE (`bachelor`, `master`, `phd`) with departmental provenance, admissions cycles, and field-level source links
- **Scholarships**: `64` unique verified funding opportunities separating `fully_funded`, `partially_funded`, and `tuition_only` awards
- **Previous 210-program release audit (`npm run catalogue:audit -- --check-links`)**: `0` duplicates, `0` invalid link syntaxes, `0` currency mismatches, `0` stale (`>180d`) records; `62` past cycle deadlines (`53` programs, `9` scholarships) sorted below active upcoming cycles (`deadline_asc`) and flagged in `/admin` for next-cycle rollover; **`448` unique URLs verified (`391` HTTP 2xx, `57` WAF HTTP 403, `0` HTTP 404/410, `0` DNS `ENOTFOUND`)**
- **Currencies**: `10` supported currencies (`USD`, `EUR`, `GBP`, `CAD`, `CHF`, `AUD`, `SGD`, `SEK`, `JPY`, `INR`) anchored to `2026-12-01` seed rates and updatable via `/api/cron/exchange-rates`

---

## Technical Architecture & Security

- **Framework**: Next.js `16.5.3` (App Router, Turbopack, React `19.3.1`), TypeScript `5` (`strict: true`), Tailwind CSS `4`, Zod `4`
- **Unified Database Abstraction (`src/lib/db/adapter.ts`)**:
  - Single async `DbClient` powering all catalogue, user, workspace, notification, FX sync, admin, and security repositories across both **PostgreSQL (`pg.Pool` / `@electric-sql/pglite`)** and **SQLite (`node:sqlite`)**.
  - Fail-fast production guard (`src/lib/config/env.ts`): production server runtime requires `DATABASE_URL` and refuses silent fallback to SQLite unless `AVENIR_ALLOW_SQLITE_IN_PRODUCTION=true` is set explicitly.
  - Forward migrations `0001`–`0008` under `supabase/migrations/` across `23` tables validated against PostgreSQL execution including Row-Level Security (`0002_rls_policies.sql`, `0007_notifications_and_fx_sync.sql`), forward catalogue remediation (`0008_catalogue_accuracy_and_urls.sql`), and server-only `rate_limit_entries`.
- **Authentication, OAuth PKCE, CSRF & Cron Security**:
  - Same-origin CSRF check (`src/lib/security/csrf.ts` in `src/proxy.ts`) rejecting mismatched origins on mutating `/api/*` requests (`403`)
  - Strict `Content-Security-Policy` (`tile.openstreetmap.org`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `Strict-Transport-Security`
  - Scrypt password hashing, single-use reset tokens, HMAC-SHA256 session cookies (`>=32`-char secret required in production) with prior-session rotation on login, server-controlled `app_metadata.role` admin checks (never `user_metadata.role`), RFC 7636 `S256` PKCE + `timingSafeEqual` OAuth state (`/api/auth/google`, `/auth/callback`), constant-time `CRON_SECRET` cron authorization, and DB-backed sliding-window `429` rate limiting
  - Smooth client navigation (`router.replace` + `router.refresh`) without full-page reloads on login/registration, and strict demo-account lockout in production runtime (`isProductionRuntime()`)

---

## Local Setup & Scripts

### Zero-Config Local Run (SQLite)

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). In local development (`NODE_ENV !== "production"`), Avenir initializes `data/avenir.db`, syncs all `16 / 60 / 250 / 64` catalogue records, and seeds local evaluation accounts:

| Role | Email | Password |
| :--- | :--- | :--- |
| Student | `student@avenir.edu` | `AvenirStudent2026!` |
| Data Steward Admin | `admin@avenir.edu` | `AvenirAdmin2026!` |

For PostgreSQL / Supabase deployment, copy `.env.example` to `.env.local` and follow [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

### Commands

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start Next.js development server |
| `npm run build` | Compile optimized Next.js production bundle (`49` routes) |
| `npm run start` | Serve production build (requires `DATABASE_URL` or `AVENIR_ALLOW_SQLITE_IN_PRODUCTION=true`) |
| `npm run typecheck` | Run TypeScript `tsc --noEmit` |
| `npm run lint` | Run ESLint across workspace (`0` errors, `0` warnings) |
| `npm run catalogue:audit` | Validate integrity counts, duplicates, link syntax, expired deadlines (`--check-links` for HTTP reachability) |
| `npm run test` | Run Vitest unit + SQLite + PGlite/RLS suites (and native PG suite when `AVENIR_NATIVE_PG_URL` is set) |
| `npm run test:pg-native` | Run `tests/integration/postgres-native.integration.test.ts` directly against PostgreSQL 16 TCP (`pg.Pool`) |
| `npm run test:e2e` | Run Playwright end-to-end, security, visual, auto-fallback, keyboard nav, and Axe WCAG 2.1 AA audits |

---

## Verification & Performance Benchmarks

- **Security Dependency Audit (`npm audit --audit-level=moderate`)**: `0` vulnerabilities across `513` packages
- **TypeScript (`npm run typecheck`)**: `0` errors
- **ESLint (`npm run lint`)**: `0` errors, `0` warnings
- **Unit & Database Integration Suite**:
  - Local (`npm run test`): unit + SQLite + PGlite/RLS suites across `0001..0008` (`3` native-PG tests cleanly skipped locally when `AVENIR_NATIVE_PG_URL` is unset on hosts without local PostgreSQL).
  - CI (`.github/workflows/ci.yml` on `ubuntu-latest` + `postgres:16-alpine`): runs `npm run typecheck`, `npm run lint`, `npm run catalogue:audit`, `npm run test`, **`npm run test:pg-native`** (all `23` tables, concurrent `pg.Pool` TCP writes, notifications, FX sync, transactions, and non-superuser RLS isolation across `0001..0008`), and `npm run build`.
- **Playwright E2E & Accessibility (`npm run test:e2e`)**: `5/5` suites passing across all 6 viewports (`390x844` to `2560x1440`), `prefers-reduced-motion`, keyboard `Tab` focus traversal (`/`, `/compare`, `/discover`, `/auth`), mobile filter drawer + comparison scroll cue, zero console/first-party HTTP errors, automatic `/explore` OSM tile-failure fallback, CSP/CSRF rejection, rate limiting, full authenticated student lifecycle (`Register` -> `Onboard` -> `Match` -> `Shortlist` -> `Applications` -> `Documents` -> `INR Finance` -> `Roadmap` digest alerts), Admin Verification Queue + Expired Deadlines, and Axe WCAG 2.1 AA audits across `9` public and authenticated routes.
- **Measured Production Performance (`docs/perf-phase5-after.json`, Next.js `start`, isolated Cold context + 3-run Warm median)**:

| Route | Desktop Cold LCP | Desktop Warm Median LCP | Throttled Mobile Cold LCP (`390x844`, Fast 3G + 4x CPU) | Mobile Warm Median LCP | JS Transfer (KB) | Warm CLS |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `/` | `1876ms` | **`456ms`** | **`1772ms`** | **`564ms`** | `568.9 KB` | `0` |
| `/discover` | `672ms` | `376ms` | `1732ms` | `1908ms` | `562.8 KB` | `0` |
| `/explore` | `716ms` | `432ms` | — | — | `702.7 KB` | `0` |
| `/compare` | `408ms` | `388ms` | — | — | `548.4 KB` | `0` |
| `/programs/eth-msc-computer-science` | `380ms` | `264ms` | `1636ms` | `708ms` | `553.0 KB` | `0` |
| `/dashboard` | `308ms` | `232ms` | `584ms` | `1160ms` | `508.1 KB` | `0` |
| `/match` | `464ms` | `420ms` | — | — | `522.8 KB` | `0` |

> `/` Client JS transfer dropped `-34.4 KB` (`603.3 KB` -> `568.9 KB`), Desktop cold LCP improved `2024ms` -> `1876ms` (`492ms` -> `456ms` warm), and Throttled Mobile `/` cold LCP improved `2280ms` -> `1772ms` (`1092ms` -> `564ms` warm, `-48.4%`) with `CLS = 0` after extracting Server Components on `/`.

---

## Known Limitations & External Deployment Prerequisites

1. **External Cloud Provisioning**: Zero-config SQLite (`node:sqlite`), in-process PostgreSQL (`PGlite`), and GitHub Actions PostgreSQL 16 CI (`postgres:16-alpine`) are verified; live remote deployment to **Vercel**, **Supabase Cloud** (DB + Storage bucket), **Google Cloud OAuth 2.0**, and **SMTP email delivery** require supplying your own credentials ([docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)). Note Vercel Hobby tier limits legacy `vercel.json` crons to daily schedules (`06:00 UTC` FX sync and `08:00 UTC` deadline notifications).
2. **External Map Tile Availability**: `/explore` queries public OpenStreetMap tiles (`tile.openstreetmap.org`); offline or rate-limited networks trigger automatic switch-over (`2.5s` / tile error handler) to the built-in zero-tile WGS84 SVG atlas (`GeographicFallbackView`).
3. **Past Cycle Rollovers & WAF Links**: `62` records carry past 2025/2026 application cutoffs sorted below active intakes and surfaced in `/admin` for next-cycle date rollover; `57` official university/government domains apply Cloudflare/Akamai bot filtering (`HTTP 403` to headless probes) while remaining live for browsers, and all `448` unique URLs returned `0` `404`/`ENOTFOUND` errors.
4. **Catalogue Coverage**: Expanding beyond `60` universities / `250` programs requires steward verification in `/admin` or canonical official feeds rather than unverified scraping ([docs/DATA_INTEGRITY.md](docs/DATA_INTEGRITY.md)).
