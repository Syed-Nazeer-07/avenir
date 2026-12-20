#!/usr/bin/env node
import { auditCatalogueIntegrity } from "../src/lib/catalogue/integrity.ts";

async function main() {
  const checkLinks = process.argv.includes("--check-links");

  const { VERIFIED_COUNTRIES } = await import("../src/data/catalogue/countries.ts");
  const { VERIFIED_UNIVERSITIES } = await import("../src/data/catalogue/universities.ts");
  const { LEGACY_VERIFIED_PROGRAMS } = await import("../src/data/catalogue/programs-core.ts");
  const { EXPANSION_PROGRAMS_AMERICAS_UK } = await import("../src/data/catalogue/programs-expansion-americas-uk.ts");
  const { EXPANSION_PROGRAMS_EUR_APAC } = await import("../src/data/catalogue/programs-expansion-eur-apac.ts");
  const { EXPANSION_PROGRAMS_POSTGRAD } = await import("../src/data/catalogue/programs-expansion-postgrad.ts");
  const { VERIFIED_SCHOLARSHIPS } = await import("../src/data/catalogue/scholarships.ts");

  const rawPrograms = [
    ...LEGACY_VERIFIED_PROGRAMS,
    ...EXPANSION_PROGRAMS_AMERICAS_UK,
    ...EXPANSION_PROGRAMS_EUR_APAC,
    ...EXPANSION_PROGRAMS_POSTGRAD,
  ];
  const uniById = new Map(VERIFIED_UNIVERSITIES.map((u) => [u.id, u]));
  const programs = rawPrograms.map((p) => ({
    ...p,
    department: p.department || `Department of ${p.subject}`,
    admissionsCycle: p.admissionsCycle || "2026-2027",
    fieldSources: p.fieldSources ?? {
      tuition: uniById.get(p.universityId)?.tuitionScheduleUrl,
      deadlines: p.sourceUrl,
      eligibility: p.sourceUrl,
      language: uniById.get(p.universityId)?.admissionsPortalUrl,
    },
  }));

  const report = auditCatalogueIntegrity({
    universities: VERIFIED_UNIVERSITIES,
    programs,
    scholarships: VERIFIED_SCHOLARSHIPS,
  });

  const countryCur = new Map(VERIFIED_COUNTRIES.map((c) => [c.slug, c.currency]));
  const currencyMismatches = programs.filter((p) => p.currency !== countryCur.get(p.countrySlug));

  let sampleLinkCheck = null;
  if (checkLinks) {
    const sampleUrls = [...new Set(programs.slice(0, 12).map((p) => p.sourceUrl))];
    const checked = await Promise.all(
      sampleUrls.map(async (url) => {
        try {
          const res = await fetch(url, { method: "HEAD", signal: AbortSignal.timeout(5000) });
          return { url, ok: res.ok || res.status === 405 || res.status === 403, status: res.status };
        } catch (err) {
          return { url, ok: false, error: err instanceof Error ? err.message : "Network error" };
        }
      }),
    );
    sampleLinkCheck = checked;
  }

  console.log(
    JSON.stringify(
      {
        checkedAt: report.checkedAt,
        counts: {
          countries: VERIFIED_COUNTRIES.length,
          ...report.counts,
        },
        duplicates: report.duplicates.length,
        invalidLinks: report.invalidLinks.length,
        currencyMismatches: currencyMismatches.length,
        staleRecords: report.staleRecords.length,
        expiredDeadlines: report.expiredDeadlines.length,
        expiredBreakdown: {
          programs: report.expiredDeadlines.filter((e) => e.entityType === "program").length,
          scholarships: report.expiredDeadlines.filter((e) => e.entityType === "scholarship").length,
        },
        missingDataQueue: report.missingDataQueue.length,
        ...(sampleLinkCheck ? { sampleLinkCheck } : {}),
      },
      null,
      2,
    ),
  );

  if (report.duplicates.length > 0 || report.invalidLinks.length > 0) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
