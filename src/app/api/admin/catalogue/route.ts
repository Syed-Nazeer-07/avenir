import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, requireAdminApiUser, safeJson } from "@/lib/api/http";
import {
  adminCheckSourceLinks,
  adminMarkProgramVerified,
  adminUpsertProgram,
  getAdminDashboardStats,
} from "@/lib/db/repositories/admin";
import {
  getAllEnrichedPrograms,
  getAllUniversities,
} from "@/lib/db/repositories/catalogue";
import { currencyEnum } from "@/lib/validation/schemas";

const adminProgramSchema = z.object({
  id: z.string().optional(),
  slug: z.string().trim().min(3).max(120),
  universityId: z.string().min(1),
  name: z.string().trim().min(3).max(160),
  degreeLevel: z.enum(["bachelor", "master", "phd"]),
  subject: z.string().trim().min(2).max(100),
  specialization: z.string().trim().min(2).max(140),
  department: z.string().trim().max(160).optional(),
  durationMonths: z.number().int().min(6).max(96),
  studyFormat: z.enum(["coursework", "research", "hybrid"]).optional(),
  deliveryLanguage: z.string().trim().min(2).max(80),
  intakeTerms: z.array(z.string().trim().min(2)).min(1),
  admissionsCycle: z.string().trim().max(30).optional(),
  applicationStatus: z.enum(["open", "upcoming", "rolling", "closed"]),
  applicationDeadline: z.string().trim().nullable(),
  deadlineNotes: z.string().trim().min(2).max(400),
  tuitionAnnualAmount: z.number().int().min(0).nullable(),
  currency: currencyEnum,
  feeCategory: z.string().trim().min(2).max(180),
  tuitionNotes: z.string().trim().max(500),
  minGpa4Scale: z.number().min(0).max(4).nullable(),
  academicRequirementSummary: z.string().trim().min(5).max(500),
  ieltsMin: z.number().min(0).max(9).nullable(),
  toeflMin: z.number().int().min(0).max(120).nullable(),
  languagePolicyNotes: z.string().trim().max(400),
  grePolicy: z.enum(["required", "optional", "not_required", "program_dependent", "unverified"]),
  greNotes: z.string().trim().max(400),
  sourceUrl: z.string().url("Valid official source URL is required"),
  sourceOrganization: z.string().trim().min(2).max(120),
  lastVerifiedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date format"),
  academicYear: z.string().trim().min(4).max(30),
  verificationStatus: z.enum(["verified", "partial", "unverified"]),
});

const verifyPatchSchema = z.object({
  programId: z.string().min(1),
  verificationStatus: z.enum(["verified", "partial", "unverified"]),
  notes: z.string().trim().max(300).optional(),
});

export async function GET(request: Request) {
  const auth = await requireAdminApiUser();
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = new URL(request.url);
  if (searchParams.get("action") === "check_links") {
    const linkChecks = await adminCheckSourceLinks(12);
    return NextResponse.json({ linkChecks });
  }

  const [stats, universities, programs] = await Promise.all([
    getAdminDashboardStats(),
    getAllUniversities(),
    getAllEnrichedPrograms(),
  ]);

  return NextResponse.json({ stats, universities, programs });
}

export async function POST(request: Request) {
  const auth = await requireAdminApiUser();
  if (auth.errorResponse) return auth.errorResponse;

  const body = await safeJson(request);
  if (!body) return jsonError("Invalid JSON request body.", 400);

  const parsed = adminProgramSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid program record.", 400);
  }

  try {
    const id = await adminUpsertProgram(auth.user.id, parsed.data);
    return NextResponse.json({ ok: true, id }, { status: 201 });
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : "Failed to save program record.", 400);
  }
}

export async function PATCH(request: Request) {
  const auth = await requireAdminApiUser();
  if (auth.errorResponse) return auth.errorResponse;

  const body = await safeJson(request);
  if (!body) return jsonError("Invalid JSON request body.", 400);

  const parsed = verifyPatchSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid verification payload.", 400);
  }

  const ok = await adminMarkProgramVerified(
    auth.user.id,
    parsed.data.programId,
    parsed.data.verificationStatus,
    parsed.data.notes,
  );
  if (!ok) {
    return jsonError("Program not found.", 404);
  }

  const stats = await getAdminDashboardStats();
  return NextResponse.json({ ok: true, stats });
}
