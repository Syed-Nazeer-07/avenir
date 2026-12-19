# Avenir — A world beyond borders.

**Avenir** is an international higher-education discovery, compatibility assessment, side-by-side comparison, financial planning, and application tracking platform engineered with Next.js App Router, TypeScript (`strict`), Tailwind CSS, unified asynchronous PostgreSQL + SQLite persistence, and verifiable institutional data.

![Avenir Landing Page](docs/screenshots/01-landing-1920.png)

---

## Key Capabilities & Product Modules

### Discovery, Mapping & Program Intelligence
- **Editorial Landing Showcase (`/`)**: Decomposed landing experience featuring sticky responsive navigation, accessible typeahead search (`role="listbox"`), 12 country spotlights, interactive multi-currency fee comparison preview (including `INR`), eligibility & cost examples, roadmap phase scrubber, scholarship ledger, and FAQ accordion (`prefers-reduced-motion` compliant).
- **Server-Paginated Program Workbench (`/discover`)**: Modular filter sidebar and mobile drawer filtering across `12` destinations, cities, degree levels (`bachelor`, `master`, `phd`), disciplines, specializations, study format (`coursework` / `research` / `hybrid`), duration bounds, USD tuition ceilings, intakes, GPA/IELTS/TOEFL floors, GRE policy, scholarships, deadlines, and shortlist status — backed by SQL server-side pagination (`searchProgramsPaginated()`, `24` rows/page), Card Grid vs. Dense Table views, saved presets, and shareable filter URLs.
- **Avenir Explore Geographic Discovery (`/explore`)**: Interactive university campus discovery powered by dynamically loaded Leaflet (`tile.openstreetmap.org`) over `50` verified institutional WGS84 coordinates, complete with an instant **zero-tile vector SVG world atlas** fallback (`GeographicFallbackView`), Grid view, Table view, budget/degree filters, and one-click shortlisting & comparison launch.
- **Individual Program Detail Pages (`/programs/[slug]`)**: Dedicated academic curriculum profiles separating department, admissions cycle, official format/duration, published academic & language prerequisites, GRE policy, deadlines, linked scholarships, field-level source references (`fieldSources`), explicit unavailable-data notices, and inline eligibility checks.
- **University & Country Guides (`/universities/[slug]`, `/destinations`, `/destinations/[slug]`)**: Institutional profiles and grading/work-visa summaries across **United States, United Kingdom, Canada, Germany, Switzerland, Australia, Netherlands, Singapore, Sweden, France, Japan, and Ireland**.

### Decision Engines & Student Workspace
- **Avenir Match (`/match`)**: Explainable profile-to-program compatibility scoring across academic standing, language/GRE rules, budget alignment (`USD` / `INR`), preferred degree, specialization, target countries, intake, and experience. Compatibility scores strictly measure fit against published criteria — **never fabricated admission odds or guarantees**.
- **Side-by-Side Comparison Engine (`/compare`)**: Compare 2–4 programs across `10` reference currencies (`USD`, `EUR`, `GBP`, `CAD`, `CHF`, `AUD`, `SGD`, `SEK`, `JPY`, `INR`) with dated FX disclosures (`2026-12-01`), difference highlighting, methodology warnings, and a lightweight custom SVG comparison chart (eliminating Recharts client bloat).
- **Explainable Eligibility (`/eligibility`)**: Rule-based status across `meets_minimum`, `partially_satisfied`, `does_not_meet`, and `insufficient_information` with grading-scale conversion caveats.
- **Multi-Year Study-Abroad Cost Estimator (`/financial-planner`)**: Separates `Confirmed institutional tuition` from user-overrideable accommodation, food, transit, insurance, visa, initial travel, and contingency lines across **Year 1 Annual** vs. **Full Program Duration** (`programDurationMonths`), adds `INR` currency conversion, custom SVG cost chart, and multi-scenario comparison tables.
- **Avenir Journey (`/roadmap`)**: Interactive 10-phase admissions timeline generated backwards from shortlisted deadlines, scholarship cutoffs, and application stages — with a monthly **Calendar view**, `.ics` calendar export, and configurable in-app / SMTP deadline reminder preferences.
- **Shortlist, Applications & Private Document Vault (`/shortlist`, `/applications`, `/documents`)**: Custom shortlist categories & notes, 10-stage Kanban + List application tracker with per-application checklist tasks, and encrypted-access document storage (magic-byte inspection, 10 MB cap, private owner-only download authorization).
- **Admin Data Stewardship & Verification Queue (`/admin`)**: Role-gated (`admin`) governance console with an automated integrity scanner (`auditCatalogueIntegrity()`), Verification Queue missing-data audit, one-click verification updates, SSRF-safe live HTTPS source checking, audit logs, and verified JSON export.

| Avenir Explore (Vector Atlas) | Program Detail (`/programs/[slug]`) |
| :---: | :---: |
| ![Avenir Explore Vector Atlas](docs/screenshots/11b-explore-vector-1440.png) | ![Program Detail Page](docs/screenshots/12-program-detail-1440.png) |

| Avenir Match (`/match`) | Cost Estimator (`INR` & Full Program) |
| :---: | :---: |
| ![Avenir Match](docs/screenshots/13-match-1440.png) | ![Financial Planner](docs/screenshots/09-financial-planner-1440.png) |

---

## Verified Dataset Statistics

- **Study Destinations**: `12` verified national guides with grading scale and post-study work rules
- **Universities**: `50` institutions enriched with verified WGS84 geographic coordinates and Wikimedia Commons photography (`64` licensed local images catalogued in `public/images/ATTRIBUTION.md`)
- **Academic Programs**: `210` verified programs spanning Computer Science, AI, Machine Learning, Software Engineering, Cybersecurity, Data Science, and ECE (`bachelor`, `master`, `phd`) with departmental provenance, admissions cycles, and field-level source links
- **Scholarships**: `64` unique verified funding opportunities separating `fully_funded`, `partially_funded`, and `tuition_only` awards
- **Currencies**: `10` supported currencies (`USD`, `EUR`, `GBP`, `CAD`, `CHF`, `AUD`, `SGD`, `SEK`, `JPY`, `INR`) anchored to explicit `2026-12-01` reference rates

---

## Technical Architecture & Security

- **Framework**: Next.js `16.5.3` (App Router, Turbopack, React `19.3.1`), TypeScript `5` (`strict: true`), Tailwind CSS `4`, Zod `4`
- **Unified Database Abstraction (`src/lib/db/adapter.ts`)**:
  - Single async `DbClient` powering all catalogue, user, workspace, admin, and security repositories across both **PostgreSQL (`pg.Pool` / `@electric-sql/pglite`)** and **SQLite (`node:sqlite`)**.
  - Fail-fast production guard (`src/lib/config/env.ts`): production server runtime requires `DATABASE_URL` and refuses silent fallback to SQLite unless `AVENIR_ALLOW_SQLITE_IN_PRODUCTION=true` is set explicitly.
  - Migrations `0001`–`0006` under `supabase/migrations/` validated against real PostgreSQL execution including Row-Level Security policies (`0002_rls_policies.sql`) and distributed rate limiting (`rate_limit_entries`).
- **Authentication, CSRF & Security Hardening**:
  - Same-origin CSRF check (`src/lib/security/csrf.ts` in `src/proxy.ts`) rejecting mismatched origins on mutating `/api/*` requests (`403`)
  - Strict `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `Strict-Transport-Security`
  - Scrypt password hashing, single-use reset tokens, HMAC/SHA-256 session cookies (`>=32`-char secret required in production), Google OAuth (`/api/auth/google`, `/auth/callback`), and DB-backed sliding-window `429` rate limiting
  - Demo accounts and dev reset URLs strictly disabled in real production runtime (`isProductionRuntime()`)

---

## Local Setup & Scripts

### Zero-Config Local Run (SQLite)

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). In local development (`NODE_ENV !== "production"`), Avenir initializes `data/avenir.db`, syncs all `12 / 50 / 210 / 64` verified records, and seeds local evaluation accounts:

| Role | Email | Password |
| :--- | :--- | :--- |
| Student | `student@avenir.edu` | `AvenirStudent2026!` |
| Data Steward Admin | `admin@avenir.edu` | `AvenirAdmin2026!` |

For PostgreSQL / Supabase deployment, copy `.env.example` to `.env.local` and follow [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

### Commands

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start Next.js development server |
| `npm run build` | Compile optimized Next.js production bundle |
| `npm run start` | Serve production build (requires `DATABASE_URL` or `AVENIR_ALLOW_SQLITE_IN_PRODUCTION=true`) |
| `npm run typecheck` | Run TypeScript `tsc --noEmit` |
| `npm run lint` | Run ESLint across workspace |
| `npm run test` | Run Vitest unit + SQLite integration + real PostgreSQL (`PGlite` + RLS) integration suites |
| `npm run test:e2e` | Run Playwright end-to-end, security, visual, and Axe WCAG 2.1 AA audits |

---

## Verification & Performance Benchmarks

- **TypeScript (`npm run typecheck`)**: `0` errors
- **ESLint (`npm run lint`)**: `0` errors (`1` pre-existing warning on `window.location.assign` reload helper in `AuthWorkspace.tsx`)
- **Unit & Database Integration Suite (`npm run test`)**: `8` test files, `31/31` tests passing (6 unit suites + real SQLite CRUD/ownership integration + real PostgreSQL `@electric-sql/pglite` migrations `0001..0006`, full repo CRUD, atomic rollback, CHECK constraints, distributed rate limits, and non-superuser PostgreSQL RLS isolation)
- **Playwright E2E & Accessibility (`npm run test:e2e`)**: `5/5` suites passing across desktop, 2K (`2560x1440`), mobile (`390x844`), zero console/first-party network errors, CSP/CSRF rejection, rate limiting, full authenticated lifecycle, Admin Verification Queue, and Axe WCAG 2.1 AA audits across `9` public and authenticated routes
- **Measured Browser Performance (`docs/perf-after.json` → `docs/perf-phase3-after.json`)**:
  - **Comparison Engine JS Bundle (`/compare`)**: reduced from `982.4 KB` → **`548.5 KB`** (-44.2%) after replacing Recharts with custom SVG visualizations (`CLS: 0`, Desktop `LCP: 476ms`)
  - **Desktop Discovery (`/discover`)**: `562.6 KB` JS, `LCP: 676ms`, `CLS: 0`
  - **Program Detail (`/programs/eth-msc-computer-science`)**: `553.1 KB` JS, Desktop `LCP: 500ms` (`1852ms` under CDP Fast 3G + 4x CPU throttling), `CLS: 0`
  - **Dashboard (`/dashboard`)**: `504.4 KB` JS, Desktop `LCP: 364ms` (`820ms` under CDP Fast 3G + 4x CPU throttling), `CLS: 0`
  - **Avenir Explore (`/explore`)**: dynamically loads Leaflet (`702.3 KB` JS total), Desktop `LCP: 892ms`, `CLS: 0.0018`, with instant zero-tile SVG world atlas fallback
- **CI Workflow**: `.github/workflows/ci.yml` executes `typecheck`, `lint`, `test`, and `build` automatically on push/PR.

---

## Known Limitations & External Deployment Prerequisites

1. **External Cloud Provisioning**: Local SQLite and PostgreSQL (`@electric-sql/pglite` + RLS) execution are fully tested locally; live remote deployment to Vercel + Supabase/Neon, live Google OAuth 2.0 client secrets, and external SMTP delivery require configuring your own free-tier cloud credentials ([docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)).
2. **External Map Tile Availability**: `/explore` queries public OpenStreetMap tiles (`tile.openstreetmap.org`); offline, corporate-firewalled, or rate-limited environments seamlessly switch to the built-in zero-tile WGS84 SVG atlas (`GeographicFallbackView`).
3. **FX Snapshot Rates**: Currency conversions reference the dated `2026-12-01` reference table; live daily institutional exchange rates are not fetched from paid FX APIs.
4. **Catalogue Coverage**: Expanding beyond `50` universities / `210` programs requires steward verification in `/admin` or canonical official feeds rather than unverified scraping ([docs/DATA_INTEGRITY.md](docs/DATA_INTEGRITY.md)).
