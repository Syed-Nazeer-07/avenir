import { randomUUID } from "node:crypto";
import { convertCurrency, DEFAULT_EXCHANGE_RATES } from "@/lib/currency/converter";
import {
  getDbClient,
  parseJsonArray,
  parseJsonObject,
  toIsoDate,
  toNullableNumber,
  toNumber,
} from "@/lib/db/adapter";
import { getCachedCatalogueValue } from "@/lib/db/cache";
import { ensureSeeded } from "@/lib/db/seed";
import type {
  CountryRecord,
  CurrencyCode,
  DegreeLevel,
  ExchangeRateSnapshot,
  ProgramFieldSources,
  ProgramRecord,
  ScholarshipRecord,
  StudyFormat,
  UniversityRecord,
} from "@/types/domain";

function mapCountry(row: Record<string, unknown>): CountryRecord {
  return {
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    code: String(row.code),
    currency: row.currency as CurrencyCode,
    region: String(row.region),
    heroImage: String(row.hero_image),
    overview: String(row.overview),
    gradingSystemSummary: String(row.grading_system_summary),
    postStudyWorkSummary: String(row.post_study_work_summary),
    officialStudyPortalUrl: String(row.official_study_portal_url),
    visaGuideUrl: String(row.visa_guide_url),
    estimatedLivingMinMonthly: toNumber(row.estimated_living_min_monthly),
    estimatedLivingMaxMonthly: toNumber(row.estimated_living_max_monthly),
    livingCostNotes: String(row.living_cost_notes),
    sourceUrl: String(row.source_url),
    sourceOrganization: String(row.source_organization),
    lastVerifiedDate: toIsoDate(row.last_verified_date) ?? "2026-12-01",
    academicYear: String(row.academic_year),
    verificationStatus: row.verification_status as CountryRecord["verificationStatus"],
  };
}

function mapUniversity(row: Record<string, unknown>): UniversityRecord {
  return {
    id: String(row.id),
    slug: String(row.slug),
    countrySlug: String(row.country_slug),
    name: String(row.name),
    shortName: String(row.short_name),
    city: String(row.city),
    latitude: toNumber(row.latitude, 0),
    longitude: toNumber(row.longitude, 0),
    institutionType: row.institution_type as UniversityRecord["institutionType"],
    foundedYear: toNumber(row.founded_year),
    heroImage: String(row.hero_image),
    overview: String(row.overview),
    officialWebsiteUrl: String(row.official_website_url),
    admissionsPortalUrl: String(row.admissions_portal_url),
    tuitionScheduleUrl: String(row.tuition_schedule_url),
    estimatedLivingAnnual: toNullableNumber(row.estimated_living_annual),
    livingCurrency: row.living_currency as CurrencyCode,
    livingCostNotes: String(row.living_cost_notes),
    rankingSummary: row.ranking_summary === null ? null : String(row.ranking_summary),
    rankingMethodologyNote:
      row.ranking_methodology_note === null ? null : String(row.ranking_methodology_note),
    campusNotes: String(row.campus_notes),
    sourceUrl: String(row.source_url),
    sourceOrganization: String(row.source_organization),
    lastVerifiedDate: toIsoDate(row.last_verified_date) ?? "2026-12-01",
    academicYear: String(row.academic_year),
    verificationStatus: row.verification_status as UniversityRecord["verificationStatus"],
  };
}

function mapProgram(row: Record<string, unknown>): ProgramRecord {
  return {
    id: String(row.id),
    slug: String(row.slug),
    universityId: String(row.university_id),
    universitySlug: String(row.university_slug),
    countrySlug: String(row.country_slug),
    name: String(row.name),
    degreeLevel: row.degree_level as DegreeLevel,
    subject: String(row.subject),
    specialization: String(row.specialization),
    department: row.department ? String(row.department) : `Department of ${String(row.subject)}`,
    durationMonths: toNumber(row.duration_months),
    studyFormat: (row.study_format ? String(row.study_format) : "coursework") as StudyFormat,
    deliveryLanguage: String(row.delivery_language),
    intakeTerms: parseJsonArray<string>(row.intake_terms),
    admissionsCycle: row.admissions_cycle ? String(row.admissions_cycle) : "2026-2027",
    applicationStatus: row.application_status as ProgramRecord["applicationStatus"],
    applicationDeadline: toIsoDate(row.application_deadline),
    deadlineNotes: String(row.deadline_notes),
    tuitionAnnualAmount: toNullableNumber(row.tuition_annual_amount),
    currency: row.currency as CurrencyCode,
    feeCategory: String(row.fee_category),
    tuitionNotes: String(row.tuition_notes),
    applicationFeeAmount: toNullableNumber(row.application_fee_amount),
    applicationFeeCurrency:
      row.application_fee_currency === null
        ? null
        : (String(row.application_fee_currency) as CurrencyCode),
    minGpa4Scale: toNullableNumber(row.min_gpa_4_scale),
    academicRequirementSummary: String(row.academic_requirement_summary),
    ieltsMin: toNullableNumber(row.ielts_min),
    toeflMin: toNullableNumber(row.toefl_min),
    languagePolicyNotes: String(row.language_policy_notes),
    grePolicy: row.gre_policy as ProgramRecord["grePolicy"],
    greMinQuant: toNullableNumber(row.gre_min_quant),
    greNotes: String(row.gre_notes),
    scholarshipIds: parseJsonArray<string>(row.scholarship_ids),
    fieldSources: parseJsonObject<Record<string, string | undefined>>(
      row.field_sources,
      {},
    ) as ProgramFieldSources,
    sourceUrl: String(row.source_url),
    sourceOrganization: String(row.source_organization),
    lastVerifiedDate: toIsoDate(row.last_verified_date) ?? "2026-12-01",
    academicYear: String(row.academic_year),
    verificationStatus: row.verification_status as ProgramRecord["verificationStatus"],
  };
}

function mapScholarship(row: Record<string, unknown>): ScholarshipRecord {
  return {
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    provider: String(row.provider),
    countrySlug: String(row.country_slug),
    universitySlug: row.university_slug === null ? null : String(row.university_slug),
    fundingCoverage: row.funding_coverage as ScholarshipRecord["fundingCoverage"],
    amountSummary: String(row.amount_summary),
    degreeLevels: parseJsonArray<DegreeLevel>(row.degree_levels),
    eligibilitySummary: String(row.eligibility_summary),
    applicationInstructions: String(row.application_instructions),
    deadline: toIsoDate(row.deadline),
    deadlineNotes: String(row.deadline_notes),
    sourceUrl: String(row.source_url),
    sourceOrganization: String(row.source_organization),
    lastVerifiedDate: toIsoDate(row.last_verified_date) ?? "2026-12-01",
    academicYear: String(row.academic_year),
    verificationStatus: row.verification_status as ScholarshipRecord["verificationStatus"],
  };
}

export interface EnrichedProgram {
  program: ProgramRecord;
  university: UniversityRecord;
  country: CountryRecord;
}

export interface ProgramFilterOptions {
  q?: string;
  country?: string;
  city?: string;
  degree?: string;
  subject?: string;
  specialization?: string;
  studyFormat?: string;
  minDurationMonths?: number;
  maxDurationMonths?: number;
  minTuitionUsd?: number;
  maxTuitionUsd?: number;
  intake?: string;
  maxMinGpa?: number;
  maxIelts?: number;
  maxToefl?: number;
  maxDeadlineDate?: string;
  grePolicy?: string;
  hasScholarship?: boolean;
  status?: string;
  sort?: "tuition_asc" | "tuition_desc" | "deadline_asc" | "duration_asc" | "name_asc";
}

export interface PaginatedProgramsResult {
  items: EnrichedProgram[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export async function getExchangeRates(): Promise<Record<CurrencyCode, ExchangeRateSnapshot>> {
  return getCachedCatalogueValue("exchange_rates", async () => {
    await ensureSeeded();
    const db = getDbClient();
    const rows = await db.query<Record<string, unknown>>("SELECT * FROM exchange_rates");
    if (rows.length === 0) return DEFAULT_EXCHANGE_RATES;
    const result = { ...DEFAULT_EXCHANGE_RATES };
    for (const r of rows) {
      const code = String(r.target_currency) as CurrencyCode;
      result[code] = {
        baseCurrency: "USD",
        targetCurrency: code,
        rateFromUsd: toNumber(r.rate_from_usd, 1),
        rateDate: toIsoDate(r.rate_date) ?? "2026-12-01",
        sourceName: String(r.source_name),
      };
    }
    return result;
  });
}

export async function getAllCountries(): Promise<CountryRecord[]> {
  return getCachedCatalogueValue("countries", async () => {
    await ensureSeeded();
    const db = getDbClient();
    const rows = await db.query<Record<string, unknown>>(
      "SELECT * FROM countries ORDER BY name ASC",
    );
    return rows.map(mapCountry);
  });
}

export async function getCountryBySlug(slug: string): Promise<CountryRecord | null> {
  const countries = await getAllCountries();
  return countries.find((c) => c.slug === slug) ?? null;
}

export async function getAllUniversities(): Promise<UniversityRecord[]> {
  return getCachedCatalogueValue("universities", async () => {
    await ensureSeeded();
    const db = getDbClient();
    const rows = await db.query<Record<string, unknown>>(
      "SELECT * FROM universities ORDER BY name ASC",
    );
    return rows.map(mapUniversity);
  });
}

export async function getUniversityBySlug(slug: string): Promise<UniversityRecord | null> {
  const universities = await getAllUniversities();
  return universities.find((u) => u.slug === slug) ?? null;
}

export async function getAllEnrichedPrograms(): Promise<EnrichedProgram[]> {
  return getCachedCatalogueValue("enriched_programs", async () => {
    await ensureSeeded();
    const db = getDbClient();
    const [countryList, universityList, rows] = await Promise.all([
      getAllCountries(),
      getAllUniversities(),
      db.query<Record<string, unknown>>("SELECT * FROM programs ORDER BY name ASC"),
    ]);

    const countries = new Map(countryList.map((c) => [c.slug, c]));
    const universities = new Map(universityList.map((u) => [u.id, u]));

    const items: EnrichedProgram[] = [];
    for (const row of rows) {
      const program = mapProgram(row);
      const university = universities.get(program.universityId);
      const country = countries.get(program.countrySlug);
      if (university && country) {
        items.push({ program, university, country });
      }
    }
    return items;
  });
}

export async function getProgramBySlug(slug: string): Promise<EnrichedProgram | null> {
  const all = await getAllEnrichedPrograms();
  return all.find((item) => item.program.slug === slug || item.program.id === slug) ?? null;
}

export async function getUniversityPrograms(universityId: string): Promise<EnrichedProgram[]> {
  const all = await getAllEnrichedPrograms();
  return all.filter((item) => item.university.id === universityId);
}

/**
 * Executes filtering, USD tuition normalization, sorting, and pagination directly
 * inside the active SQL database engine (SQLite or PostgreSQL).
 */
export async function searchProgramsPaginated(
  options: ProgramFilterOptions = {},
  page = 1,
  pageSize = 24,
): Promise<PaginatedProgramsResult> {
  await ensureSeeded();
  const db = getDbClient();

  const clauses: string[] = [];
  const params: unknown[] = [];

  const pushParam = (val: unknown): string => {
    params.push(val);
    return `$${params.length}`;
  };

  if (options.country && options.country !== "all") {
    clauses.push(`p.country_slug = ${pushParam(options.country)}`);
  }

  if (options.city && options.city !== "all" && options.city.trim()) {
    const p = pushParam(`%${options.city.trim().toLowerCase()}%`);
    clauses.push(`LOWER(u.city) LIKE ${p}`);
  }

  if (options.degree && options.degree !== "all") {
    clauses.push(`p.degree_level = ${pushParam(options.degree)}`);
  }

  if (options.subject && options.subject !== "all") {
    clauses.push(`p.subject = ${pushParam(options.subject)}`);
  }

  if (options.studyFormat && options.studyFormat !== "all") {
    clauses.push(`p.study_format = ${pushParam(options.studyFormat)}`);
  }

  if (options.specialization && options.specialization.trim()) {
    const p = pushParam(`%${options.specialization.trim().toLowerCase()}%`);
    clauses.push(`LOWER(p.specialization) LIKE ${p}`);
  }

  if (
    typeof options.minDurationMonths === "number" &&
    !Number.isNaN(options.minDurationMonths) &&
    options.minDurationMonths > 0
  ) {
    clauses.push(`p.duration_months >= ${pushParam(options.minDurationMonths)}`);
  }

  if (
    typeof options.maxDurationMonths === "number" &&
    !Number.isNaN(options.maxDurationMonths) &&
    options.maxDurationMonths > 0
  ) {
    clauses.push(`p.duration_months <= ${pushParam(options.maxDurationMonths)}`);
  }

  if (options.intake && options.intake !== "all" && options.intake.trim()) {
    const p = pushParam(`%${options.intake.trim().toLowerCase()}%`);
    clauses.push(`LOWER(CAST(p.intake_terms AS TEXT)) LIKE ${p}`);
  }

  if (options.status && options.status !== "all") {
    clauses.push(`p.application_status = ${pushParam(options.status)}`);
    if (options.status === "upcoming" || options.status === "open") {
      clauses.push("p.application_deadline IS NOT NULL");
    }
  }

  if (options.grePolicy && options.grePolicy !== "all") {
    clauses.push(`p.gre_policy = ${pushParam(options.grePolicy)}`);
  }

  if (options.hasScholarship) {
    clauses.push("CAST(p.scholarship_ids AS TEXT) <> '[]'");
  }

  if (typeof options.maxMinGpa === "number" && !Number.isNaN(options.maxMinGpa)) {
    clauses.push(`(p.min_gpa_4_scale IS NULL OR p.min_gpa_4_scale <= ${pushParam(options.maxMinGpa)})`);
  }

  if (typeof options.maxIelts === "number" && !Number.isNaN(options.maxIelts)) {
    clauses.push(`(p.ielts_min IS NULL OR p.ielts_min <= ${pushParam(options.maxIelts)})`);
  }

  if (
    typeof options.maxToefl === "number" &&
    !Number.isNaN(options.maxToefl) &&
    options.maxToefl > 0
  ) {
    clauses.push(`(p.toefl_min IS NULL OR p.toefl_min <= ${pushParam(options.maxToefl)})`);
  }

  if (options.maxDeadlineDate && options.maxDeadlineDate.trim()) {
    const p = pushParam(options.maxDeadlineDate.trim());
    clauses.push(`(p.application_deadline IS NOT NULL AND CAST(p.application_deadline AS TEXT) <= ${p})`);
  }

  const usdExpr =
    "(CAST(p.tuition_annual_amount AS DOUBLE PRECISION) / NULLIF(CAST(er.rate_from_usd AS DOUBLE PRECISION), 0))";

  if (
    typeof options.minTuitionUsd === "number" &&
    !Number.isNaN(options.minTuitionUsd) &&
    options.minTuitionUsd > 0
  ) {
    clauses.push(`(p.tuition_annual_amount IS NOT NULL AND ${usdExpr} >= ${pushParam(options.minTuitionUsd)})`);
  }

  if (
    typeof options.maxTuitionUsd === "number" &&
    !Number.isNaN(options.maxTuitionUsd) &&
    options.maxTuitionUsd >= 0
  ) {
    clauses.push(`(p.tuition_annual_amount IS NOT NULL AND ${usdExpr} <= ${pushParam(options.maxTuitionUsd)})`);
  }

  if (options.q && options.q.trim()) {
    const qParam = pushParam(`%${options.q.trim().toLowerCase()}%`);
    clauses.push(
      `(LOWER(p.name) LIKE ${qParam} OR LOWER(p.subject) LIKE ${qParam} OR LOWER(p.specialization) LIKE ${qParam} OR LOWER(p.department) LIKE ${qParam} OR LOWER(p.study_format) LIKE ${qParam} OR LOWER(u.name) LIKE ${qParam} OR LOWER(u.short_name) LIKE ${qParam} OR LOWER(u.city) LIKE ${qParam} OR LOWER(c.name) LIKE ${qParam})`,
    );
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
  const countParams = [...params];

  const sortMode = options.sort ?? "deadline_asc";
  let orderBySql = "";

  if (sortMode === "name_asc") {
    orderBySql = "u.name ASC, p.name ASC";
  } else if (sortMode === "duration_asc") {
    orderBySql = "p.duration_months ASC, u.name ASC";
  } else if (sortMode === "tuition_asc") {
    orderBySql = `CASE WHEN p.tuition_annual_amount IS NULL THEN 1 ELSE 0 END ASC, COALESCE(${usdExpr}, 999999999) ASC, u.name ASC`;
  } else if (sortMode === "tuition_desc") {
    orderBySql = `CASE WHEN p.tuition_annual_amount IS NULL THEN 1 ELSE 0 END ASC, COALESCE(${usdExpr}, 0) DESC, u.name ASC`;
  } else {
    const todayParam = pushParam(new Date().toISOString().slice(0, 10));
    orderBySql = `CASE WHEN p.application_deadline IS NOT NULL AND CAST(p.application_deadline AS TEXT) >= ${todayParam} THEN 0 WHEN p.application_deadline IS NULL THEN 1 ELSE 2 END ASC, CAST(p.application_deadline AS TEXT) ASC, u.name ASC`;
  }

  const baseFrom = `
    FROM programs p
    JOIN universities u ON u.id = p.university_id
    JOIN countries c ON c.slug = p.country_slug
    LEFT JOIN exchange_rates er ON er.target_currency = p.currency
    ${whereSql}
  `;

  const safePageSize = Math.min(250, Math.max(1, pageSize));
  const safePage = Math.max(1, page);
  const offset = (safePage - 1) * safePageSize;

  const limitParam = `$${params.length + 1}`;
  const offsetParam = `$${params.length + 2}`;

  const [countRow, rows, countryList, universityList] = await Promise.all([
    db.queryOne<{ total: number | string }>(`SELECT COUNT(*) AS total ${baseFrom}`, countParams),
    db.query<Record<string, unknown>>(
      `SELECT p.* ${baseFrom} ORDER BY ${orderBySql} LIMIT ${limitParam} OFFSET ${offsetParam}`,
      [...params, safePageSize, offset],
    ),
    getAllCountries(),
    getAllUniversities(),
  ]);

  const countries = new Map(countryList.map((c) => [c.slug, c]));
  const universities = new Map(universityList.map((u) => [u.id, u]));

  const items: EnrichedProgram[] = [];
  for (const row of rows) {
    const program = mapProgram(row);
    const university = universities.get(program.universityId);
    const country = countries.get(program.countrySlug);
    if (university && country) {
      items.push({ program, university, country });
    }
  }

  const total = toNumber(countRow?.total, 0);
  const totalPages = Math.max(1, Math.ceil(total / safePageSize));

  return {
    items,
    total,
    page: Math.min(safePage, totalPages),
    pageSize: safePageSize,
    totalPages,
  };
}

export async function filterPrograms(options: ProgramFilterOptions = {}): Promise<EnrichedProgram[]> {
  const [rates, all] = await Promise.all([getExchangeRates(), getAllEnrichedPrograms()]);
  const q = options.q?.trim().toLowerCase() ?? "";
  const city = options.city?.trim().toLowerCase() ?? "";
  const specialization = options.specialization?.trim().toLowerCase() ?? "";
  const intake = options.intake?.trim().toLowerCase() ?? "";

  const filtered = all.filter(({ program, university, country }) => {
    if (options.country && options.country !== "all" && program.countrySlug !== options.country) {
      return false;
    }
    if (city && city !== "all" && !university.city.toLowerCase().includes(city)) {
      return false;
    }
    if (options.degree && options.degree !== "all" && program.degreeLevel !== options.degree) {
      return false;
    }
    if (options.subject && options.subject !== "all" && program.subject !== options.subject) {
      return false;
    }
    if (options.studyFormat && options.studyFormat !== "all" && program.studyFormat !== options.studyFormat) {
      return false;
    }
    if (specialization && !program.specialization.toLowerCase().includes(specialization)) {
      return false;
    }
    if (
      typeof options.minDurationMonths === "number" &&
      !Number.isNaN(options.minDurationMonths) &&
      options.minDurationMonths > 0 &&
      program.durationMonths < options.minDurationMonths
    ) {
      return false;
    }
    if (
      typeof options.maxDurationMonths === "number" &&
      !Number.isNaN(options.maxDurationMonths) &&
      options.maxDurationMonths > 0 &&
      program.durationMonths > options.maxDurationMonths
    ) {
      return false;
    }
    if (
      intake &&
      intake !== "all" &&
      !program.intakeTerms.some((t) => t.toLowerCase().includes(intake))
    ) {
      return false;
    }
    if (options.status && options.status !== "all" && (program.applicationStatus !== options.status || ((options.status === "upcoming" || options.status === "open") && !program.applicationDeadline))) {
      return false;
    }
    if (options.grePolicy && options.grePolicy !== "all" && program.grePolicy !== options.grePolicy) {
      return false;
    }
    if (options.hasScholarship && program.scholarshipIds.length === 0) {
      return false;
    }
    if (
      typeof options.maxMinGpa === "number" &&
      !Number.isNaN(options.maxMinGpa) &&
      program.minGpa4Scale !== null &&
      program.minGpa4Scale > options.maxMinGpa
    ) {
      return false;
    }
    if (
      typeof options.maxIelts === "number" &&
      !Number.isNaN(options.maxIelts) &&
      program.ieltsMin !== null &&
      program.ieltsMin > options.maxIelts
    ) {
      return false;
    }
    if (
      typeof options.maxToefl === "number" &&
      !Number.isNaN(options.maxToefl) &&
      options.maxToefl > 0 &&
      program.toeflMin !== null &&
      program.toeflMin > options.maxToefl
    ) {
      return false;
    }
    if (options.maxDeadlineDate) {
      if (!program.applicationDeadline || program.applicationDeadline > options.maxDeadlineDate) {
        return false;
      }
    }
    if (
      typeof options.minTuitionUsd === "number" &&
      !Number.isNaN(options.minTuitionUsd) &&
      options.minTuitionUsd > 0
    ) {
      if (program.tuitionAnnualAmount === null) return false;
      const converted = convertCurrency(program.tuitionAnnualAmount, program.currency, "USD", rates);
      if (!converted || converted.amount < options.minTuitionUsd) return false;
    }
    if (
      typeof options.maxTuitionUsd === "number" &&
      !Number.isNaN(options.maxTuitionUsd) &&
      options.maxTuitionUsd >= 0
    ) {
      if (program.tuitionAnnualAmount === null) return false;
      const converted = convertCurrency(program.tuitionAnnualAmount, program.currency, "USD", rates);
      if (!converted || converted.amount > options.maxTuitionUsd) return false;
    }
    if (q) {
      const haystack = [
        program.name,
        program.subject,
        program.specialization,
        program.department,
        program.studyFormat,
        university.name,
        university.shortName,
        university.city,
        country.name,
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  const sortMode = options.sort ?? "deadline_asc";
  const todayIso = new Date().toISOString().slice(0, 10);
  filtered.sort((a, b) => {
    if (sortMode === "name_asc") {
      return a.university.name.localeCompare(b.university.name) || a.program.name.localeCompare(b.program.name);
    }
    if (sortMode === "duration_asc") {
      return a.program.durationMonths - b.program.durationMonths || a.university.name.localeCompare(b.university.name);
    }
    if (sortMode === "tuition_asc" || sortMode === "tuition_desc") {
      const aUsd =
        convertCurrency(a.program.tuitionAnnualAmount, a.program.currency, "USD", rates)?.amount ??
        Number.MAX_SAFE_INTEGER;
      const bUsd =
        convertCurrency(b.program.tuitionAnnualAmount, b.program.currency, "USD", rates)?.amount ??
        Number.MAX_SAFE_INTEGER;
      return sortMode === "tuition_asc" ? aUsd - bUsd : bUsd - aUsd;
    }
    const ad = a.program.applicationDeadline;
    const bd = b.program.applicationDeadline;
    const aBucket = ad ? (ad >= todayIso ? 0 : 2) : 1;
    const bBucket = bd ? (bd >= todayIso ? 0 : 2) : 1;
    if (aBucket !== bBucket) return aBucket - bBucket;
    return (ad ?? "9999-12-31").localeCompare(bd ?? "9999-12-31") || a.university.name.localeCompare(b.university.name);
  });

  return filtered;
}

export async function getProgramsByIds(ids: string[]): Promise<EnrichedProgram[]> {
  if (ids.length === 0) return [];
  const all = await getAllEnrichedPrograms();
  const allMap = new Map(all.map((item) => [item.program.id, item]));
  const result: EnrichedProgram[] = [];
  for (const id of ids) {
    const found = allMap.get(id) ?? all.find((x) => x.program.slug === id);
    if (found) result.push(found);
  }
  return result;
}

export async function getAllScholarships(): Promise<ScholarshipRecord[]> {
  return getCachedCatalogueValue("scholarships", async () => {
    await ensureSeeded();
    const db = getDbClient();
    const rows = await db.query<Record<string, unknown>>(
      "SELECT * FROM scholarships ORDER BY name ASC",
    );
    return rows.map(mapScholarship);
  });
}

export async function filterScholarships(params: {
  q?: string;
  country?: string;
  coverage?: string;
  degree?: string;
}): Promise<ScholarshipRecord[]> {
  const all = await getAllScholarships();
  const q = params.q?.trim().toLowerCase() ?? "";

  return all.filter((s) => {
    if (params.country && params.country !== "all" && s.countrySlug !== params.country) {
      return false;
    }
    if (params.coverage && params.coverage !== "all" && s.fundingCoverage !== params.coverage) {
      return false;
    }
    if (params.degree && params.degree !== "all" && !s.degreeLevels.includes(params.degree as DegreeLevel)) {
      return false;
    }
    if (q) {
      const hay = `${s.name} ${s.provider} ${s.amountSummary} ${s.eligibilitySummary}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export async function recordRecentlyViewed(userId: string, programId: string): Promise<void> {
  await ensureSeeded();
  const db = getDbClient();
  await db.execute(
    `INSERT INTO recently_viewed (id, user_id, program_id, viewed_at)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT(user_id, program_id) DO UPDATE SET viewed_at = EXCLUDED.viewed_at`,
    [randomUUID(), userId, programId, new Date().toISOString()],
  );
}

export async function getRecentlyViewedPrograms(
  userId: string,
  limit = 4,
): Promise<EnrichedProgram[]> {
  await ensureSeeded();
  const db = getDbClient();
  const rows = await db.query<{ program_id: string }>(
    `SELECT program_id FROM recently_viewed
     WHERE user_id = $1
     ORDER BY viewed_at DESC
     LIMIT $2`,
    [userId, limit],
  );
  return getProgramsByIds(rows.map((r) => r.program_id));
}

export async function getDistinctSubjects(): Promise<string[]> {
  const all = await getAllEnrichedPrograms();
  return [...new Set(all.map((item) => item.program.subject))].sort((a, b) => a.localeCompare(b));
}

export async function getDistinctCities(): Promise<string[]> {
  const unis = await getAllUniversities();
  return [...new Set(unis.map((u) => u.city))].sort((a, b) => a.localeCompare(b));
}

export async function getDistinctSpecializations(): Promise<string[]> {
  const all = await getAllEnrichedPrograms();
  return [...new Set(all.map((item) => item.program.specialization))].sort((a, b) =>
    a.localeCompare(b),
  );
}
