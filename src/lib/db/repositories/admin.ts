import { randomUUID } from "node:crypto";
import {
  auditCatalogueIntegrity,
  isPublicHttpsHostname,
  type CatalogueIntegrityReport,
} from "@/lib/catalogue/integrity";
import { getDbClient, toIsoTimestamp } from "@/lib/db/adapter";
import { revalidatePublicCatalogue } from "@/lib/db/cache";
import {
  getAllEnrichedPrograms,
  getAllScholarships,
  getAllUniversities,
} from "@/lib/db/repositories/catalogue";
import { ensureSeeded } from "@/lib/db/seed";
import type {
  CurrencyCode,
  DegreeLevel,
  ProgramFieldSources,
  StudyFormat,
  VerificationStatus,
} from "@/types/domain";

export interface AdminVerificationSummary {
  totalUniversities: number;
  totalPrograms: number;
  totalScholarships: number;
  verifiedPrograms: number;
  partialPrograms: number;
  unverifiedPrograms: number;
  auditLogs: {
    id: string;
    actorEmail: string;
    entityType: string;
    entityId: string;
    action: string;
    summary: string;
    createdAt: string;
  }[];
  integrityReport: CatalogueIntegrityReport;
}

export interface SourceLinkCheckItem {
  programId: string;
  name: string;
  sourceUrl: string;
  reachable: boolean;
  statusCode: number | null;
  note: string;
}

export async function getAdminDashboardStats(): Promise<AdminVerificationSummary> {
  await ensureSeeded();
  const db = getDbClient();

  const [universities, enrichedPrograms, scholarships, logs] = await Promise.all([
    getAllUniversities(),
    getAllEnrichedPrograms(),
    getAllScholarships(),
    db.query<Record<string, unknown>>(
      `SELECT l.*, u.email AS actor_email
       FROM audit_logs l
       JOIN users u ON u.id = l.actor_user_id
       ORDER BY l.created_at DESC
       LIMIT 25`,
    ),
  ]);

  const programs = enrichedPrograms.map((e) => e.program);
  const integrityReport = auditCatalogueIntegrity({
    universities,
    programs,
    scholarships,
  });

  return {
    totalUniversities: universities.length,
    totalPrograms: programs.length,
    totalScholarships: scholarships.length,
    verifiedPrograms: integrityReport.counts.verifiedPrograms,
    partialPrograms: integrityReport.counts.partialPrograms,
    unverifiedPrograms: integrityReport.counts.unverifiedPrograms,
    auditLogs: logs.map((r) => ({
      id: String(r.id),
      actorEmail: String(r.actor_email),
      entityType: String(r.entity_type),
      entityId: String(r.entity_id),
      action: String(r.action),
      summary: String(r.summary),
      createdAt: toIsoTimestamp(r.created_at),
    })),
    integrityReport,
  };
}

export async function adminUpsertProgram(
  actorUserId: string,
  input: {
    id?: string;
    slug: string;
    universityId: string;
    name: string;
    degreeLevel: DegreeLevel;
    subject: string;
    specialization: string;
    department?: string;
    durationMonths: number;
    studyFormat?: StudyFormat;
    deliveryLanguage: string;
    intakeTerms: string[];
    admissionsCycle?: string;
    applicationStatus: "open" | "upcoming" | "rolling" | "closed";
    applicationDeadline: string | null;
    deadlineNotes: string;
    tuitionAnnualAmount: number | null;
    currency: CurrencyCode;
    feeCategory: string;
    tuitionNotes: string;
    minGpa4Scale: number | null;
    academicRequirementSummary: string;
    ieltsMin: number | null;
    toeflMin: number | null;
    languagePolicyNotes: string;
    grePolicy: "required" | "optional" | "not_required" | "program_dependent" | "unverified";
    greNotes: string;
    fieldSources?: ProgramFieldSources;
    sourceUrl: string;
    sourceOrganization: string;
    lastVerifiedDate: string;
    academicYear: string;
    verificationStatus: VerificationStatus;
  },
): Promise<string> {
  await ensureSeeded();
  const db = getDbClient();

  const uni = await db.queryOne<{ id: string; slug: string; country_slug: string }>(
    "SELECT id, slug, country_slug FROM universities WHERE id = $1",
    [input.universityId],
  );

  if (!uni) {
    throw new Error("Selected university does not exist");
  }

  const id = input.id ?? `prog-${randomUUID().slice(0, 8)}`;
  const existing = await db.queryOne<{ id: string }>(
    "SELECT id FROM programs WHERE id = $1",
    [id],
  );

  const department = input.department?.trim() || `Department of ${input.subject}`;
  const admissionsCycle = input.admissionsCycle?.trim() || "2026-2027";
  const fieldSources = JSON.stringify(input.fieldSources ?? { deadlines: input.sourceUrl });

  await db.transaction(async (tx) => {
    if (existing) {
      await tx.execute(
        `UPDATE programs SET
          name = $1, degree_level = $2, subject = $3, specialization = $4, department = $5,
          duration_months = $6, study_format = $7, delivery_language = $8, intake_terms = $9,
          admissions_cycle = $10, application_status = $11, application_deadline = $12,
          deadline_notes = $13, tuition_annual_amount = $14, currency = $15, fee_category = $16,
          tuition_notes = $17, min_gpa_4_scale = $18, academic_requirement_summary = $19,
          ielts_min = $20, toefl_min = $21, language_policy_notes = $22, gre_policy = $23,
          gre_notes = $24, field_sources = $25, source_url = $26, source_organization = $27,
          last_verified_date = $28, academic_year = $29, verification_status = $30
         WHERE id = $31`,
        [
          input.name,
          input.degreeLevel,
          input.subject,
          input.specialization,
          department,
          input.durationMonths,
          input.studyFormat ?? "coursework",
          input.deliveryLanguage,
          JSON.stringify(input.intakeTerms),
          admissionsCycle,
          input.applicationStatus,
          input.applicationDeadline,
          input.deadlineNotes,
          input.tuitionAnnualAmount,
          input.currency,
          input.feeCategory,
          input.tuitionNotes,
          input.minGpa4Scale,
          input.academicRequirementSummary,
          input.ieltsMin,
          input.toeflMin,
          input.languagePolicyNotes,
          input.grePolicy,
          input.greNotes,
          fieldSources,
          input.sourceUrl,
          input.sourceOrganization,
          input.lastVerifiedDate,
          input.academicYear,
          input.verificationStatus,
          id,
        ],
      );
    } else {
      await tx.execute(
        `INSERT INTO programs (
          id, slug, university_id, university_slug, country_slug, name, degree_level,
          subject, specialization, department, duration_months, study_format, delivery_language,
          intake_terms, admissions_cycle, application_status, application_deadline, deadline_notes,
          tuition_annual_amount, currency, fee_category, tuition_notes, application_fee_amount,
          application_fee_currency, min_gpa_4_scale, academic_requirement_summary, ielts_min,
          toefl_min, language_policy_notes, gre_policy, gre_min_quant, gre_notes, scholarship_ids,
          field_sources, source_url, source_organization, last_verified_date, academic_year,
          verification_status
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, NULL, NULL, $23, $24, $25, $26, $27, $28, NULL, $29, '[]', $30, $31, $32, $33, $34, $35)`,
        [
          id,
          input.slug,
          uni.id,
          uni.slug,
          uni.country_slug,
          input.name,
          input.degreeLevel,
          input.subject,
          input.specialization,
          department,
          input.durationMonths,
          input.studyFormat ?? "coursework",
          input.deliveryLanguage,
          JSON.stringify(input.intakeTerms),
          admissionsCycle,
          input.applicationStatus,
          input.applicationDeadline,
          input.deadlineNotes,
          input.tuitionAnnualAmount,
          input.currency,
          input.feeCategory,
          input.tuitionNotes,
          input.minGpa4Scale,
          input.academicRequirementSummary,
          input.ieltsMin,
          input.toeflMin,
          input.languagePolicyNotes,
          input.grePolicy,
          input.greNotes,
          fieldSources,
          input.sourceUrl,
          input.sourceOrganization,
          input.lastVerifiedDate,
          input.academicYear,
          input.verificationStatus,
        ],
      );
    }

    await tx.execute(
      "INSERT INTO audit_logs (id, actor_user_id, entity_type, entity_id, action, summary, created_at) VALUES ($1, $2, 'program', $3, $4, $5, $6)",
      [
        randomUUID(),
        actorUserId,
        id,
        existing ? "update" : "create",
        `${existing ? "Updated" : "Created"} program "${input.name}" (${input.verificationStatus}, source: ${input.sourceOrganization})`,
        new Date().toISOString(),
      ],
    );
  });

  revalidatePublicCatalogue();
  return id;
}

export async function adminMarkProgramVerified(
  actorUserId: string,
  programId: string,
  verificationStatus: VerificationStatus,
  notes?: string,
): Promise<boolean> {
  await ensureSeeded();
  const db = getDbClient();
  const existing = await db.queryOne<{ id: string; name: string }>(
    "SELECT id, name FROM programs WHERE id = $1",
    [programId],
  );
  if (!existing) return false;

  const todayIso = new Date().toISOString().slice(0, 10);

  await db.transaction(async (tx) => {
    await tx.execute(
      "UPDATE programs SET verification_status = $1, last_verified_date = $2 WHERE id = $3",
      [verificationStatus, todayIso, programId],
    );
    await tx.execute(
      "INSERT INTO audit_logs (id, actor_user_id, entity_type, entity_id, action, summary, created_at) VALUES ($1, $2, 'program', $3, 'verify', $4, $5)",
      [
        randomUUID(),
        actorUserId,
        programId,
        `Steward updated "${existing.name}" status to ${verificationStatus} on ${todayIso}${notes ? ` — ${notes}` : ""}`,
        new Date().toISOString(),
      ],
    );
  });

  revalidatePublicCatalogue();
  return true;
}

export async function adminCheckSourceLinks(limit = 10): Promise<SourceLinkCheckItem[]> {
  const programs = (await getAllEnrichedPrograms()).slice(0, Math.min(25, Math.max(1, limit)));

  const checks = await Promise.all(
    programs.map(async ({ program }): Promise<SourceLinkCheckItem> => {
      if (!isPublicHttpsHostname(program.sourceUrl)) {
        return {
          programId: program.id,
          name: program.name,
          sourceUrl: program.sourceUrl,
          reachable: false,
          statusCode: null,
          note: "Blocked non-HTTPS or internal hostname",
        };
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      try {
        const res = await fetch(program.sourceUrl, {
          method: "HEAD",
          redirect: "follow",
          signal: controller.signal,
        });
        return {
          programId: program.id,
          name: program.name,
          sourceUrl: program.sourceUrl,
          reachable: res.ok || res.status === 405 || res.status === 403,
          statusCode: res.status,
          note: res.ok ? "HTTP reachable" : `HTTP ${res.status}`,
        };
      } catch (err) {
        return {
          programId: program.id,
          name: program.name,
          sourceUrl: program.sourceUrl,
          reachable: false,
          statusCode: null,
          note: err instanceof Error ? err.message : "Network/timeout",
        };
      } finally {
        clearTimeout(timer);
      }
    }),
  );

  return checks;
}
