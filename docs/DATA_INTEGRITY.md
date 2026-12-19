# Avenir — Data Integrity & Sourcing Standard

## 1. Provenance Metadata

Every country (`12`), university (`50`), academic program (`210`), and scholarship (`64`) record stores explicit institutional provenance:

- `sourceUrl` — direct official university, department, scholarship portal, or government immigration link
- `sourceOrganization` — authoring institutional office (e.g., *MIT Student Financial Services*, *ETH Zurich Admissions Office*, *TU Delft Education & Student Affairs*)
- `department` & `admissionsCycle` — academic department/faculty and target intake cohort (`2026–2027`)
- `fieldSources` — field-level JSON provenance linking `tuition`, `eligibility`, `language`, and `deadlines` to sub-pages where applicable
- `lastVerifiedDate` — explicit `YYYY-MM-DD` audit date
- `academicYear` — applicable tuition/curriculum cohort year
- `verificationStatus` — `verified`, `partial`, or `unverified`
- `feeCategory`, `currency`, & `studyFormat` — distinguishes international vs. EEA/EU tuition tiers, per-credit billing vs. flat annual tuition, tuition-free German/Swedish doctoral tracks, and `coursework` / `research` / `hybrid` study formats

## 2. Handling Missing or Non-Comparable Data

- **Holistic Admissions**: Programs without rigid minimum 4.0 GPA cutoffs store `minGpa4Scale: null` with explicit prose rather than fabricated thresholds.
- **Variable & Per-Credit Tuition**: Variable or per-credit billing models store `tuitionAnnualAmount: null` alongside the official billing formula in `tuitionNotes`.
- **Rolling vs. Fixed Deadlines**: Rolling admissions store `applicationDeadline: null` and `applicationStatus: "rolling"`.
- **Grading Scales**: Non-4.0 scales (`10.0` CGPA, `100%`, UK Honours, German `1.0–5.0`) surface explicit methodological notes when normalized for 4.0-based comparisons.
- **Living Costs vs. Confirmed Fees**: Fixed institutional tuition is clearly tagged `Confirmed institutional fee`; housing, food, transit, health cover, visa fees, and initial travel remain clearly marked `Estimated` and user-overrideable.

## 3. Stewardship & Automated Audit Pipeline

- **Automated Integrity Scanner (`src/lib/catalogue/integrity.ts`)**: Surfaces duplicate slugs/program tuples, invalid URLs, stale records exceeding verification thresholds, and unpublished required attributes inside the `/admin` **Verification Queue** tab.
- **Live HTTPS Source Checker (`GET /api/admin/catalogue?action=check_links`)**: Restricted to authenticated admins using `isPublicHttpsHostname()` SSRF filtering (blocking localhost/private IPv4 ranges) to sample official university source links.
- **Verification Logging**: Steward reviews (`PATCH /api/admin/catalogue`) write timestamped entries into `audit_logs` and immediately clear cached catalogue entries.

## 4. Media Licensing

All `64` campus, city, and editorial photographs under `public/images/` were retrieved via `scripts/fetch-verified-media.mjs` from Wikimedia Commons, validated for image signatures and landscape resolution, and documented with artist, license, and source URLs in [public/images/ATTRIBUTION.md](../public/images/ATTRIBUTION.md) and `src/data/media-manifest.json`.
