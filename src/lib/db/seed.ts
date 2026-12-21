import {
  VERIFIED_COUNTRIES,
  VERIFIED_PROGRAMS,
  VERIFIED_SCHOLARSHIPS,
  VERIFIED_UNIVERSITIES,
} from "@/data/verified-catalogue";
import { hashPassword } from "@/lib/auth/password";
import { isDemoModeEnabled } from "@/lib/config/env";
import { DEFAULT_EXCHANGE_RATES } from "@/lib/currency/converter";
import { getDbClient, toNumber, type DbClient } from "@/lib/db/adapter";
import { invalidateCatalogueCache } from "@/lib/db/cache";

const CATALOGUE_VERSION = "2026.12.v5";

const globalSeed = globalThis as unknown as {
  __avenirSeededKeys?: Set<string>;
  __avenirSeedInflight?: Map<string, Promise<void>>;
};

function getSeededKeys(): Set<string> {
  if (!globalSeed.__avenirSeededKeys) {
    globalSeed.__avenirSeededKeys = new Set();
  }
  return globalSeed.__avenirSeededKeys;
}

function getSeedInflight(): Map<string, Promise<void>> {
  if (!globalSeed.__avenirSeedInflight) {
    globalSeed.__avenirSeedInflight = new Map();
  }
  return globalSeed.__avenirSeedInflight;
}

export function resetSeedStateForTests(): void {
  getSeededKeys().clear();
  getSeedInflight().clear();
  invalidateCatalogueCache();
}

function getSeedScopeKey(driver: "postgres" | "sqlite"): string {
  if (driver === "postgres") {
    return `postgres:${process.env.DATABASE_URL ?? "pg-executor"}`;
  }
  return `sqlite:${process.env.AVENIR_DB_PATH ?? "default"}`;
}

async function seedCatalogue(db: DbClient): Promise<void> {
  const rates = Object.values(DEFAULT_EXCHANGE_RATES);
  const currencies = rates.map((_, i) => "$" + (i + 1)).join(", ");
  const state = await db.queryOne<{ cnt: number | string; version: string | null; rate_count: number | string }>(
    `SELECT (SELECT COUNT(*) FROM countries) AS cnt,
      (SELECT value FROM schema_meta WHERE key = 'catalogue_version') AS version,
      (SELECT COUNT(*) FROM exchange_rates WHERE target_currency IN (${currencies})) AS rate_count`,
    rates.map((r) => r.targetCurrency),
  );
  const existingCountriesCount = toNumber(state?.cnt, 0);
  const currentVersion = state?.version;

  // v4 already contains the expanded catalogue. Fill only missing media references
  // rather than rewriting hundreds of admissions records or touching student data.
  if (currentVersion === "2026.12.v4" && existingCountriesCount === VERIFIED_COUNTRIES.length) {
    await db.transaction(async (tx) => {
      await tx.execute(
        "UPDATE countries SET hero_image = '/images/destinations/' || slug || '.jpg' WHERE hero_image = '' AND slug IN ('finland', 'belgium', 'austria', 'italy')",
        [],
      );
      await tx.execute(
        "UPDATE universities SET hero_image = '/images/universities/' || slug || '.jpg' WHERE hero_image = '' AND slug IN ('aalto', 'helsinki', 'kuleuven', 'ghent', 'polimi', 'bologna', 'tuwien', 'vienna', 'harvard', 'bristol')",
        [],
      );
      await tx.execute("UPDATE schema_meta SET value = $1 WHERE key = 'catalogue_version'", [CATALOGUE_VERSION]);
    });
    invalidateCatalogueCache();
  } else if (existingCountriesCount === 0 || currentVersion !== CATALOGUE_VERSION) {
    await db.transaction(async (tx) => {
      for (const c of VERIFIED_COUNTRIES) {
        await tx.execute(
          `INSERT INTO countries (
            id, slug, name, code, currency, region, hero_image, overview,
            grading_system_summary, post_study_work_summary, official_study_portal_url,
            visa_guide_url, estimated_living_min_monthly, estimated_living_max_monthly,
            living_cost_notes, source_url, source_organization, last_verified_date,
            academic_year, verification_status
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20)
          ON CONFLICT(id) DO UPDATE SET
            name = EXCLUDED.name,
            hero_image = EXCLUDED.hero_image,
            overview = EXCLUDED.overview,
            estimated_living_min_monthly = EXCLUDED.estimated_living_min_monthly,
            estimated_living_max_monthly = EXCLUDED.estimated_living_max_monthly,
            last_verified_date = EXCLUDED.last_verified_date`,
          [
            c.id,
            c.slug,
            c.name,
            c.code,
            c.currency,
            c.region,
            c.heroImage,
            c.overview,
            c.gradingSystemSummary,
            c.postStudyWorkSummary,
            c.officialStudyPortalUrl,
            c.visaGuideUrl,
            c.estimatedLivingMinMonthly,
            c.estimatedLivingMaxMonthly,
            c.livingCostNotes,
            c.sourceUrl,
            c.sourceOrganization,
            c.lastVerifiedDate,
            c.academicYear,
            c.verificationStatus,
          ],
        );
      }

      for (const u of VERIFIED_UNIVERSITIES) {
        await tx.execute(
          `INSERT INTO universities (
            id, slug, country_slug, name, short_name, city, latitude, longitude, institution_type,
            founded_year, hero_image, overview, official_website_url,
            admissions_portal_url, tuition_schedule_url, estimated_living_annual,
            living_currency, living_cost_notes, ranking_summary, ranking_methodology_note,
            campus_notes, source_url, source_organization, last_verified_date,
            academic_year, verification_status
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26)
          ON CONFLICT(id) DO UPDATE SET
            name = EXCLUDED.name,
            latitude = EXCLUDED.latitude,
            longitude = EXCLUDED.longitude,
            hero_image = EXCLUDED.hero_image,
            overview = EXCLUDED.overview,
            estimated_living_annual = EXCLUDED.estimated_living_annual,
            last_verified_date = EXCLUDED.last_verified_date`,
          [
            u.id,
            u.slug,
            u.countrySlug,
            u.name,
            u.shortName,
            u.city,
            u.latitude,
            u.longitude,
            u.institutionType,
            u.foundedYear,
            u.heroImage,
            u.overview,
            u.officialWebsiteUrl,
            u.admissionsPortalUrl,
            u.tuitionScheduleUrl,
            u.estimatedLivingAnnual,
            u.livingCurrency,
            u.livingCostNotes,
            u.rankingSummary,
            u.rankingMethodologyNote,
            u.campusNotes,
            u.sourceUrl,
            u.sourceOrganization,
            u.lastVerifiedDate,
            u.academicYear,
            u.verificationStatus,
          ],
        );
      }

      for (const p of VERIFIED_PROGRAMS) {
        await tx.execute(
          `INSERT INTO programs (
            id, slug, university_id, university_slug, country_slug, name,
            degree_level, subject, specialization, department, duration_months, study_format, delivery_language,
            intake_terms, admissions_cycle, application_status, application_deadline, deadline_notes,
            tuition_annual_amount, currency, fee_category, tuition_notes,
            application_fee_amount, application_fee_currency, min_gpa_4_scale,
            academic_requirement_summary, ielts_min, toefl_min, language_policy_notes,
            gre_policy, gre_min_quant, gre_notes, scholarship_ids, field_sources,
            source_url, source_organization, last_verified_date, academic_year,
            verification_status
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29, $30, $31, $32, $33, $34, $35, $36, $37, $38, $39)
          ON CONFLICT(id) DO UPDATE SET
            name = EXCLUDED.name,
            department = EXCLUDED.department,
            admissions_cycle = EXCLUDED.admissions_cycle,
            field_sources = EXCLUDED.field_sources,
            study_format = EXCLUDED.study_format,
            tuition_annual_amount = EXCLUDED.tuition_annual_amount,
            application_deadline = EXCLUDED.application_deadline,
            scholarship_ids = EXCLUDED.scholarship_ids,
            verification_status = EXCLUDED.verification_status,
            last_verified_date = EXCLUDED.last_verified_date`,
          [
            p.id,
            p.slug,
            p.universityId,
            p.universitySlug,
            p.countrySlug,
            p.name,
            p.degreeLevel,
            p.subject,
            p.specialization,
            p.department,
            p.durationMonths,
            p.studyFormat,
            p.deliveryLanguage,
            JSON.stringify(p.intakeTerms),
            p.admissionsCycle,
            p.applicationStatus,
            p.applicationDeadline,
            p.deadlineNotes,
            p.tuitionAnnualAmount,
            p.currency,
            p.feeCategory,
            p.tuitionNotes,
            p.applicationFeeAmount,
            p.applicationFeeCurrency,
            p.minGpa4Scale,
            p.academicRequirementSummary,
            p.ieltsMin,
            p.toeflMin,
            p.languagePolicyNotes,
            p.grePolicy,
            p.greMinQuant,
            p.greNotes,
            JSON.stringify(p.scholarshipIds),
            JSON.stringify(p.fieldSources ?? {}),
            p.sourceUrl,
            p.sourceOrganization,
            p.lastVerifiedDate,
            p.academicYear,
            p.verificationStatus,
          ],
        );
      }

      for (const s of VERIFIED_SCHOLARSHIPS) {
        await tx.execute(
          `INSERT INTO scholarships (
            id, slug, name, provider, country_slug, university_slug,
            funding_coverage, amount_summary, degree_levels, eligibility_summary,
            application_instructions, deadline, deadline_notes, source_url,
            source_organization, last_verified_date, academic_year, verification_status
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
          ON CONFLICT(id) DO UPDATE SET
            amount_summary = EXCLUDED.amount_summary,
            deadline = EXCLUDED.deadline,
            last_verified_date = EXCLUDED.last_verified_date`,
          [
            s.id,
            s.slug,
            s.name,
            s.provider,
            s.countrySlug,
            s.universitySlug,
            s.fundingCoverage,
            s.amountSummary,
            JSON.stringify(s.degreeLevels),
            s.eligibilitySummary,
            s.applicationInstructions,
            s.deadline,
            s.deadlineNotes,
            s.sourceUrl,
            s.sourceOrganization,
            s.lastVerifiedDate,
            s.academicYear,
            s.verificationStatus,
          ],
        );
      }

      await tx.execute(
        `INSERT INTO schema_meta (key, value) VALUES ('catalogue_version', $1)
         ON CONFLICT(key) DO UPDATE SET value = EXCLUDED.value`,
        [CATALOGUE_VERSION],
      );
    });
    invalidateCatalogueCache();
  }

  // Only initialize missing currencies; never overwrite rates refreshed by the cron job.
  if (toNumber(state?.rate_count, 0) < rates.length) {
    const tuples = rates.map((_, i) => `(${Array.from({ length: 5 }, (_, j) => "$" + (i * 5 + j + 1)).join(", ")})`);
    await db.execute(
      `INSERT INTO exchange_rates (target_currency, base_currency, rate_from_usd, rate_date, source_name)
       VALUES ${tuples.join(", ")} ON CONFLICT(target_currency) DO NOTHING`,
      rates.flatMap((r) => [r.targetCurrency, r.baseCurrency, r.rateFromUsd, r.rateDate, r.sourceName]),
    );
  }
}

async function seedDemoAccounts(db: DbClient): Promise<void> {
  if (!isDemoModeEnabled()) return;

  const demoStudentId = "user-demo-student";
  const demoAdminId = "user-demo-admin";

  const hasStudent = await db.queryOne<{ id: string }>(
    "SELECT id FROM users WHERE email = $1",
    ["student@avenir.edu"],
  );

  if (!hasStudent) {
    await db.transaction(async (tx) => {
      await tx.execute(
        "INSERT INTO users (id, email, password_hash, full_name, role) VALUES ($1, $2, $3, $4, $5)",
        [
          demoStudentId,
          "student@avenir.edu",
          hashPassword("AvenirStudent2026!"),
          "Aarav Mehta",
          "student",
        ],
      );

      await tx.execute(
        `INSERT INTO profiles (
          user_id, education_level, academic_background, gpa_value, gpa_scale,
          preferred_degree, field_of_study, target_countries, target_intake,
          budget_amount_usd, gre_quant, gre_verbal, gre_awa, ielts_score,
          toefl_score, work_experience_months, research_experience_summary,
          notification_preferences, onboarding_completed
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)`,
        [
          demoStudentId,
          "Final-year BTech (Computer Science)",
          "BTech in Computer Science & Engineering with undergraduate research in distributed ML systems.",
          3.78,
          "4.0",
          "master",
          "Computer Science",
          JSON.stringify(["switzerland", "united-kingdom", "netherlands", "germany"]),
          "Autumn 2027",
          45000,
          166,
          158,
          4.5,
          7.5,
          106,
          14,
          "Published one workshop paper on federated optimization and completed summer systems internship.",
          JSON.stringify({ inAppDeadlines: true, emailDeadlines: false, leadDays: 14 }),
          true,
        ],
      );

      await tx.execute(
        "INSERT INTO shortlist_categories (id, user_id, name) VALUES ($1, $2, $3)",
        ["cat-demo-reach", demoStudentId, "Primary Research Targets"],
      );
      await tx.execute(
        "INSERT INTO shortlist_categories (id, user_id, name) VALUES ($1, $2, $3)",
        ["cat-demo-eu", demoStudentId, "European Public Tuition"],
      );

      await tx.execute(
        "INSERT INTO shortlists (id, user_id, program_id, category_id, priority, notes, is_favorite) VALUES ($1, $2, $3, $4, $5, $6, $7)",
        [
          "sl-demo-1",
          demoStudentId,
          "prog-eth-msc-cs",
          "cat-demo-eu",
          "high",
          "GRE official score via institution code 3331 required before November 30 cutoff; apply for ESOP simultaneously.",
          true,
        ],
      );
      await tx.execute(
        "INSERT INTO shortlists (id, user_id, program_id, category_id, priority, notes, is_favorite) VALUES ($1, $2, $3, $4, $5, $6, $7)",
        [
          "sl-demo-2",
          demoStudentId,
          "prog-oxford-msc-ac",
          "cat-demo-reach",
          "high",
          "January deadline qualifies automatically for Clarendon consideration.",
          true,
        ],
      );
      await tx.execute(
        "INSERT INTO shortlists (id, user_id, program_id, category_id, priority, notes, is_favorite) VALUES ($1, $2, $3, $4, $5, $6, $7)",
        [
          "sl-demo-3",
          demoStudentId,
          "prog-delft-msc-cs",
          "cat-demo-eu",
          "medium",
          "Submit MSc + van Effen scholarship application before December 1.",
          false,
        ],
      );
      await tx.execute(
        "INSERT INTO shortlists (id, user_id, program_id, category_id, priority, notes, is_favorite) VALUES ($1, $2, $3, $4, $5, $6, $7)",
        [
          "sl-demo-4",
          demoStudentId,
          "prog-tum-msc-informatics",
          "cat-demo-eu",
          "medium",
          "Verify VPD timeline via uni-assist and GRE requirement exemption check.",
          false,
        ],
      );

      await tx.execute(
        `INSERT INTO applications (
          id, user_id, program_id, stage, target_intake, deadline_override,
          application_fee_paid, application_fee_amount, application_fee_currency, portal_url, notes
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [
          "app-demo-1",
          demoStudentId,
          "prog-oxford-msc-ac",
          "preparing",
          "Michaelmas 2027",
          "2027-01-08",
          false,
          75,
          "GBP",
          "https://www.ox.ac.uk/admissions/graduate",
          "Academic referees confirmed; drafting 500-word Statement of Purpose.",
        ],
      );
      await tx.execute(
        `INSERT INTO applications (
          id, user_id, program_id, stage, target_intake, deadline_override,
          application_fee_paid, application_fee_amount, application_fee_currency, portal_url, notes
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [
          "app-demo-2",
          demoStudentId,
          "prog-delft-msc-cs",
          "ready_to_apply",
          "September 2027",
          "2027-04-01",
          false,
          100,
          "EUR",
          "https://www.tudelft.nl/en/education/admission-and-application",
          "Official transcripts and IELTS PDF validated; finalizing scholarship essay.",
        ],
      );
      await tx.execute(
        `INSERT INTO applications (
          id, user_id, program_id, stage, target_intake, deadline_override,
          application_fee_paid, application_fee_amount, application_fee_currency, portal_url, notes
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [
          "app-demo-3",
          demoStudentId,
          "prog-eth-msc-cs",
          "considering",
          "Autumn 2027",
          "2027-11-30",
          false,
          150,
          "CHF",
          "https://ethz.ch/en/studies/master/application/international-bachelor.html",
          "Mapping course syllabus credit descriptions for theoretical CS prerequisites.",
        ],
      );

      await tx.execute(
        "INSERT INTO application_tasks (id, application_id, title, due_date, completed, sort_order) VALUES ($1, $2, $3, $4, $5, $6)",
        ["task-demo-1", "app-demo-1", "Finalize 500-word Statement of Purpose", "2026-12-28", false, 1],
      );
      await tx.execute(
        "INSERT INTO application_tasks (id, application_id, title, due_date, completed, sort_order) VALUES ($1, $2, $3, $4, $5, $6)",
        ["task-demo-2", "app-demo-1", "Confirm all 3 referee portal uploads", "2027-01-04", false, 2],
      );
      await tx.execute(
        "INSERT INTO application_tasks (id, application_id, title, due_date, completed, sort_order) VALUES ($1, $2, $3, $4, $5, $6)",
        ["task-demo-3", "app-demo-2", "Upload certified course module syllabus", "2027-02-15", true, 1],
      );

      await tx.execute(
        `INSERT INTO financial_plans (
          id, user_id, program_id, title, currency, tuition_confirmed, tuition_is_confirmed,
          program_duration_months, accommodation_est, food_est, transport_est, insurance_est,
          visa_est, travel_est, other_est, scholarship_offset, notes
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)`,
        [
          "fin-demo-1",
          demoStudentId,
          "prog-eth-msc-cs",
          "ETH Zurich MSc CS — Full Program Budget",
          "CHF",
          4380,
          true,
          24,
          12600,
          5400,
          960,
          1440,
          380,
          1400,
          1600,
          0,
          "Tuition reflects CHF 2,190/sem international rate (Autumn 2025 onward); housing and food are annual estimates.",
        ],
      );

      await tx.execute(
        `INSERT INTO roadmap_milestones (
          id, user_id, program_id, category, title, description, due_date, status, is_auto_generated
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          "rm-demo-1",
          demoStudentId,
          "prog-oxford-msc-ac",
          "document_preparation",
          "Submit Oxford MSc Advanced Computer Science (Clarendon round)",
          "Ensure Statement of Purpose and three academic references are submitted prior to January 8.",
          "2027-01-08",
          "in_progress",
          true,
        ],
      );
      await tx.execute(
        `INSERT INTO roadmap_milestones (
          id, user_id, program_id, category, title, description, due_date, status, is_auto_generated
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          "rm-demo-2",
          demoStudentId,
          "prog-delft-msc-cs",
          "university_applications",
          "Submit TU Delft MSc Computer Science dossier",
          "Non-EU regular admissions deadline April 1.",
          "2027-04-01",
          "pending",
          true,
        ],
      );
    });
  }

  const hasAdmin = await db.queryOne<{ id: string }>(
    "SELECT id FROM users WHERE email = $1",
    ["admin@avenir.edu"],
  );

  if (!hasAdmin) {
    await db.transaction(async (tx) => {
      await tx.execute(
        "INSERT INTO users (id, email, password_hash, full_name, role) VALUES ($1, $2, $3, $4, $5)",
        [
          demoAdminId,
          "admin@avenir.edu",
          hashPassword("AvenirAdmin2026!"),
          "Avenir Data Steward",
          "admin",
        ],
      );
      await tx.execute(
        "INSERT INTO profiles (user_id, onboarding_completed) VALUES ($1, $2)",
        [demoAdminId, true],
      );
    });
  }
}

export async function ensureSeeded(): Promise<void> {
  const db = getDbClient();
  const scopeKey = getSeedScopeKey(db.driver);
  const seededKeys = getSeededKeys();

  if (seededKeys.has(scopeKey)) return;

  const inflight = getSeedInflight();
  const existingPromise = inflight.get(scopeKey);
  if (existingPromise) {
    return existingPromise;
  }

  const seedPromise = (async () => {
    await seedCatalogue(db);
    await seedDemoAccounts(db);
    seededKeys.add(scopeKey);
  })().finally(() => {
    inflight.delete(scopeKey);
  });

  inflight.set(scopeKey, seedPromise);
  return seedPromise;
}
