# Avenir — Data Integrity & Sourcing Standard

## 1. Provenance Metadata

Every country (`16`), university (`60`), academic program (`250`), and scholarship (`64`) record stores explicit institutional provenance:

- `sourceUrl` — direct official university, department, scholarship portal, or government immigration link
- `sourceOrganization` — authoring institutional office (e.g., *MIT Student Financial Services*, *ETH Zurich Admissions Office*, *TU Delft Education & Student Affairs*)
- `department` & `admissionsCycle` — academic department/faculty and target intake cohort (`2026–2027`)
- `fieldSources` — field-level JSON provenance linking `tuition`, `eligibility`, `language`, and `deadlines` to sub-pages where applicable
- `lastVerifiedDate` — explicit `YYYY-MM-DD` audit date
- `academicYear` — applicable tuition/curriculum cohort year
- `verificationStatus` — `verified` (`153` programs), `partial` (`97` programs), or `unverified` (`0` programs)
- `feeCategory`, `currency`, & `studyFormat` — distinguishes international vs. EEA/EU tuition tiers, per-credit billing vs. flat annual tuition, tuition-free German/Swedish doctoral tracks, and `coursework` / `research` / `hybrid` study formats

## 2. Handling Missing, Non-Comparable, or Expired Data

- **Holistic Admissions**: Programs without rigid minimum 4.0 GPA cutoffs store `minGpa4Scale: null` with explicit prose rather than fabricated thresholds.
- **Variable & Per-Credit Tuition**: Variable or per-credit billing models store `tuitionAnnualAmount: null` alongside the official billing formula in `tuitionNotes`.
- **Rolling, Staged & Phased-Out Programs**: Rolling admissions and Imperial College London's staged-round computing tracks store `applicationDeadline: null` and `applicationStatus: "rolling"` with round dates explained in `deadlineNotes`. Confirmed discontinued intakes (e.g., RWTH Aachen `M.Sc. Software Systems Engineering`) are marked `applicationStatus: "closed"`. Records whose published `2025–2026`/`2026` cutoff precedes the current UTC date (`62` items: `53` programs, `9` scholarships) remain clearly marked `"Cycle closed · verify next"`, sort behind upcoming deadlines under `deadline_asc`, and appear in the `/admin` **Expired Cycle Deadlines Requiring Rollover** queue rather than silently masquerading as open deadlines.
- **Grading Scales**: Non-4.0 scales (`10.0` CGPA, `100%`, UK Honours, German `1.0–5.0`) surface explicit methodological notes when normalized for 4.0-based comparisons.
- **Living Costs vs. Confirmed Fees**: Fixed institutional tuition is clearly tagged `Confirmed institutional fee`; housing, food, transit, health cover, visa fees, and initial travel remain clearly marked `Estimated` and user-overrideable.

## 3. Stewardship & Automated Audit Pipeline

- **CLI Integrity Audit (`npm run catalogue:audit` / `--check-links`)**: Executes `auditCatalogueIntegrity()` directly against `src/data/catalogue/*.ts` via `scripts/audit-catalogue.mjs`, in the previous release confirming `12 / 50 / 210 / 64` counts, `0` duplicates, `0` invalid link syntaxes, `0` currency mismatches, `0` stale (`>180d`) records, `62` expired cycle deadlines flagged for rollover, `118` explicit holistic/partial missing-data disclosures, and full live HTTP reachability across all **`448` unique URLs** spanning country guides, university portals, academic programs, field-level `fieldSources`, and scholarships (`391` HTTP 2xx, `57` university/government WAF HTTP 403, `0` HTTP 404/410, `0` DNS `ENOTFOUND`, `0` network/TLS errors).
- **Automated Admin Integrity Scanner (`src/lib/catalogue/integrity.ts`)**: Surfaces duplicate slugs/program tuples, invalid URLs, stale records, expired deadlines, and missing-data queues inside the `/admin` **Verification Queue** tab.
- **Live HTTPS Source Checker (`GET /api/admin/catalogue?action=check_links`)**: Restricted to authenticated admins using `isPublicHttpsHostname()` SSRF filtering (blocking localhost/private IPv4 ranges) to sample official university source links.
- **Live FX Rate Synchronization (`src/lib/currency/sync.ts`)**: Fetches `Frankfurter / ECB Reference Feed` with `Open ExchangeRate-API` fallback, validates all 10 currencies via Zod, updates `exchange_rates` + `fx_sync_runs` transactionally, and logs timestamped run results cleanly.
- **Verification Logging**: Steward reviews (`PATCH /api/admin/catalogue`) write timestamped entries into `audit_logs` and immediately invalidate cached catalogue entries.

## 4. Media Licensing

All `78` campus, city, and editorial photographs under `public/images/` originate from Wikimedia Commons; replacements were individually selected and visually inspected, verified for file signatures and usable resolution. `scripts/fetch-verified-media.mjs` restores missing files only by their exact reviewed file titles, and documented with artist, license, and source URLs in [public/images/ATTRIBUTION.md](../public/images/ATTRIBUTION.md) and `src/data/media-manifest.json`.

### December 21 catalogue expansion
Added source-linked guides for Finland, Belgium, Austria and Italy, plus 10 universities and 40 graduate programs (16 / 60 / 250 / 64 total). New records are partial: unknown fees, dates and admissions cutoffs remain null. All 16 destinations and 60 universities now have individually reviewed open-license photos. 23 unsuitable existing photos were replaced and 14 missing photos added. Academic verification status remains independent of photo coverage. Programme duration and official links are recorded; selected confirmed fees and dates include provenance. The prior 448-link reachability audit does not cover the new records; rerun the live audit before marking new entries fully verified.
