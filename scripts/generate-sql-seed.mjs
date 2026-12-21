#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const outPath = path.join(ROOT, "supabase", "migrations", "0004_seed_verified_data.sql");

function sqlStr(val) {
  if (val === null || val === undefined) return "NULL";
  return `'${String(val).replace(/'/g, "''")}'`;
}

function sqlNum(val) {
  if (val === null || val === undefined) return "NULL";
  return String(Number(val));
}

function sqlJson(val) {
  return `'${JSON.stringify(val ?? []).replace(/'/g, "''")}'::jsonb`;
}

function sqlJsonObj(val) {
  return `'${JSON.stringify(val ?? {}).replace(/'/g, "''")}'::jsonb`;
}

async function main() {
  const { VERIFIED_COUNTRIES } = await import("../src/data/catalogue/countries.ts");
  const { VERIFIED_UNIVERSITIES } = await import("../src/data/catalogue/universities.ts");
  const { LEGACY_VERIFIED_PROGRAMS } = await import("../src/data/catalogue/programs-core.ts");
  const { EXPANSION_PROGRAMS_AMERICAS_UK } = await import("../src/data/catalogue/programs-expansion-americas-uk.ts");
  const { EXPANSION_PROGRAMS_EUR_APAC } = await import("../src/data/catalogue/programs-expansion-eur-apac.ts");
  const { EXPANSION_PROGRAMS_POSTGRAD } = await import("../src/data/catalogue/programs-expansion-postgrad.ts");
  const { EXPANSION_PROGRAMS_GLOBAL } = await import("../src/data/catalogue/programs-expansion-global.ts");
  const { VERIFIED_SCHOLARSHIPS } = await import("../src/data/catalogue/scholarships.ts");
  const { DEFAULT_EXCHANGE_RATES } = await import("../src/lib/currency/converter.ts");

  const uniMap = new Map(VERIFIED_UNIVERSITIES.map((u) => [u.id, u]));

  const RAW_PROGRAMS = [
    ...LEGACY_VERIFIED_PROGRAMS,
    ...EXPANSION_PROGRAMS_AMERICAS_UK,
    ...EXPANSION_PROGRAMS_EUR_APAC,
    ...EXPANSION_PROGRAMS_POSTGRAD,
    ...EXPANSION_PROGRAMS_GLOBAL,
  ];

  const VERIFIED_PROGRAMS = RAW_PROGRAMS.map((p) => {
    const uni = uniMap.get(p.universityId);
    const department = p.department || `Department of ${p.subject}`;
    const admissionsCycle = p.admissionsCycle || (p.intakeTerms.some((t) => t.includes("2027")) ? "2026-2027" : "2025-2026");
    const fieldSources = p.fieldSources || {
      tuition: uni?.tuitionScheduleUrl || p.sourceUrl,
      admissions: uni?.admissionsPortalUrl || p.sourceUrl,
      deadlines: p.sourceUrl,
      language: uni?.admissionsPortalUrl || p.sourceUrl,
    };
    return { ...p, department, admissionsCycle, fieldSources };
  });

  const lines = [
    "-- ============================================================================",
    "-- Avenir — Verified Seed Dataset (Auto-generated from catalogue files)",
    "-- ============================================================================",
    "",
    "ALTER TABLE public.programs ADD COLUMN IF NOT EXISTS study_format TEXT NOT NULL DEFAULT 'coursework';",
    "ALTER TABLE public.programs ADD COLUMN IF NOT EXISTS department TEXT NOT NULL DEFAULT '';",
    "ALTER TABLE public.programs ADD COLUMN IF NOT EXISTS admissions_cycle TEXT NOT NULL DEFAULT '2026-2027';",
    "ALTER TABLE public.programs ADD COLUMN IF NOT EXISTS field_sources JSONB NOT NULL DEFAULT '{}'::jsonb;",
    "ALTER TABLE public.universities ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION;",
    "ALTER TABLE public.universities ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;",
    "",
  ];

  for (const c of VERIFIED_COUNTRIES) {
    lines.push(
      `INSERT INTO public.countries (id, slug, name, code, currency, region, hero_image, overview, grading_system_summary, post_study_work_summary, official_study_portal_url, visa_guide_url, estimated_living_min_monthly, estimated_living_max_monthly, living_cost_notes, source_url, source_organization, last_verified_date, academic_year, verification_status) VALUES (${sqlStr(c.id)}, ${sqlStr(c.slug)}, ${sqlStr(c.name)}, ${sqlStr(c.code)}, ${sqlStr(c.currency)}, ${sqlStr(c.region)}, ${sqlStr(c.heroImage)}, ${sqlStr(c.overview)}, ${sqlStr(c.gradingSystemSummary)}, ${sqlStr(c.postStudyWorkSummary)}, ${sqlStr(c.officialStudyPortalUrl)}, ${sqlStr(c.visaGuideUrl)}, ${sqlNum(c.estimatedLivingMinMonthly)}, ${sqlNum(c.estimatedLivingMaxMonthly)}, ${sqlStr(c.livingCostNotes)}, ${sqlStr(c.sourceUrl)}, ${sqlStr(c.sourceOrganization)}, ${sqlStr(c.lastVerifiedDate)}, ${sqlStr(c.academicYear)}, ${sqlStr(c.verificationStatus)}) ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, hero_image = EXCLUDED.hero_image, last_verified_date = EXCLUDED.last_verified_date, verification_status = EXCLUDED.verification_status;`,
    );
  }

  lines.push("");
  for (const u of VERIFIED_UNIVERSITIES) {
    lines.push(
      `INSERT INTO public.universities (id, slug, country_slug, name, short_name, city, latitude, longitude, institution_type, founded_year, hero_image, overview, official_website_url, admissions_portal_url, tuition_schedule_url, estimated_living_annual, living_currency, living_cost_notes, ranking_summary, ranking_methodology_note, campus_notes, source_url, source_organization, last_verified_date, academic_year, verification_status) VALUES (${sqlStr(u.id)}, ${sqlStr(u.slug)}, ${sqlStr(u.countrySlug)}, ${sqlStr(u.name)}, ${sqlStr(u.shortName)}, ${sqlStr(u.city)}, ${sqlNum(u.latitude)}, ${sqlNum(u.longitude)}, ${sqlStr(u.institutionType)}, ${sqlNum(u.foundedYear)}, ${sqlStr(u.heroImage)}, ${sqlStr(u.overview)}, ${sqlStr(u.officialWebsiteUrl)}, ${sqlStr(u.admissionsPortalUrl)}, ${sqlStr(u.tuitionScheduleUrl)}, ${sqlNum(u.estimatedLivingAnnual)}, ${sqlStr(u.livingCurrency)}, ${sqlStr(u.livingCostNotes)}, ${sqlStr(u.rankingSummary)}, ${sqlStr(u.rankingMethodologyNote)}, ${sqlStr(u.campusNotes)}, ${sqlStr(u.sourceUrl)}, ${sqlStr(u.sourceOrganization)}, ${sqlStr(u.lastVerifiedDate)}, ${sqlStr(u.academicYear)}, ${sqlStr(u.verificationStatus)}) ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, latitude = EXCLUDED.latitude, longitude = EXCLUDED.longitude, hero_image = EXCLUDED.hero_image, last_verified_date = EXCLUDED.last_verified_date, verification_status = EXCLUDED.verification_status;`,
    );
  }

  lines.push("");
  for (const p of VERIFIED_PROGRAMS) {
    lines.push(
      `INSERT INTO public.programs (id, slug, university_id, university_slug, country_slug, name, degree_level, subject, specialization, department, duration_months, study_format, delivery_language, intake_terms, admissions_cycle, application_status, application_deadline, deadline_notes, tuition_annual_amount, currency, fee_category, tuition_notes, application_fee_amount, application_fee_currency, min_gpa_4_scale, academic_requirement_summary, ielts_min, toefl_min, language_policy_notes, gre_policy, gre_min_quant, gre_notes, scholarship_ids, field_sources, source_url, source_organization, last_verified_date, academic_year, verification_status) VALUES (${sqlStr(p.id)}, ${sqlStr(p.slug)}, ${sqlStr(p.universityId)}, ${sqlStr(p.universitySlug)}, ${sqlStr(p.countrySlug)}, ${sqlStr(p.name)}, ${sqlStr(p.degreeLevel)}, ${sqlStr(p.subject)}, ${sqlStr(p.specialization)}, ${sqlStr(p.department)}, ${sqlNum(p.durationMonths)}, ${sqlStr(p.studyFormat)}, ${sqlStr(p.deliveryLanguage)}, ${sqlJson(p.intakeTerms)}, ${sqlStr(p.admissionsCycle)}, ${sqlStr(p.applicationStatus)}, ${sqlStr(p.applicationDeadline)}, ${sqlStr(p.deadlineNotes)}, ${sqlNum(p.tuitionAnnualAmount)}, ${sqlStr(p.currency)}, ${sqlStr(p.feeCategory)}, ${sqlStr(p.tuitionNotes)}, ${sqlNum(p.applicationFeeAmount)}, ${sqlStr(p.applicationFeeCurrency)}, ${sqlNum(p.minGpa4Scale)}, ${sqlStr(p.academicRequirementSummary)}, ${sqlNum(p.ieltsMin)}, ${sqlNum(p.toeflMin)}, ${sqlStr(p.languagePolicyNotes)}, ${sqlStr(p.grePolicy)}, ${sqlNum(p.greMinQuant)}, ${sqlStr(p.greNotes)}, ${sqlJson(p.scholarshipIds)}, ${sqlJsonObj(p.fieldSources)}, ${sqlStr(p.sourceUrl)}, ${sqlStr(p.sourceOrganization)}, ${sqlStr(p.lastVerifiedDate)}, ${sqlStr(p.academicYear)}, ${sqlStr(p.verificationStatus)}) ON CONFLICT (id) DO UPDATE SET department = EXCLUDED.department, admissions_cycle = EXCLUDED.admissions_cycle, field_sources = EXCLUDED.field_sources, study_format = EXCLUDED.study_format, tuition_annual_amount = EXCLUDED.tuition_annual_amount, last_verified_date = EXCLUDED.last_verified_date, verification_status = EXCLUDED.verification_status;`,
    );
  }

  lines.push("");
  for (const s of VERIFIED_SCHOLARSHIPS) {
    lines.push(
      `INSERT INTO public.scholarships (id, slug, name, provider, country_slug, university_slug, funding_coverage, amount_summary, degree_levels, eligibility_summary, application_instructions, deadline, deadline_notes, source_url, source_organization, last_verified_date, academic_year, verification_status) VALUES (${sqlStr(s.id)}, ${sqlStr(s.slug)}, ${sqlStr(s.name)}, ${sqlStr(s.provider)}, ${sqlStr(s.countrySlug)}, ${sqlStr(s.universitySlug)}, ${sqlStr(s.fundingCoverage)}, ${sqlStr(s.amountSummary)}, ${sqlJson(s.degreeLevels)}, ${sqlStr(s.eligibilitySummary)}, ${sqlStr(s.applicationInstructions)}, ${sqlStr(s.deadline)}, ${sqlStr(s.deadlineNotes)}, ${sqlStr(s.sourceUrl)}, ${sqlStr(s.sourceOrganization)}, ${sqlStr(s.lastVerifiedDate)}, ${sqlStr(s.academicYear)}, ${sqlStr(s.verificationStatus)}) ON CONFLICT (id) DO UPDATE SET amount_summary = EXCLUDED.amount_summary, last_verified_date = EXCLUDED.last_verified_date;`,
    );
  }

  lines.push("");
  for (const r of Object.values(DEFAULT_EXCHANGE_RATES)) {
    lines.push(
      `INSERT INTO public.exchange_rates (target_currency, base_currency, rate_from_usd, rate_date, source_name) VALUES (${sqlStr(r.targetCurrency)}, ${sqlStr(r.baseCurrency)}, ${sqlNum(r.rateFromUsd)}, ${sqlStr(r.rateDate)}, ${sqlStr(r.sourceName)}) ON CONFLICT (target_currency) DO UPDATE SET rate_from_usd = EXCLUDED.rate_from_usd, rate_date = EXCLUDED.rate_date;`,
    );
  }

  fs.writeFileSync(outPath, lines.join("\n") + "\n", "utf8");
  console.log(`Generated ${outPath} (${VERIFIED_COUNTRIES.length} countries, ${VERIFIED_UNIVERSITIES.length} universities, ${VERIFIED_PROGRAMS.length} programs, ${VERIFIED_SCHOLARSHIPS.length} scholarships).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
