import { NextResponse } from "next/server";
import { jsonError, requireApiUser, safeJson } from "@/lib/api/http";
import { listFinancialPlans, saveFinancialPlan } from "@/lib/db/repositories/workspace";
import { financialPlanSaveSchema } from "@/lib/validation/schemas";

export async function GET() {
  const auth = await requireApiUser();
  if (auth.errorResponse) return auth.errorResponse;
  return NextResponse.json({ items: await listFinancialPlans(auth.user.id) });
}

export async function POST(request: Request) {
  const auth = await requireApiUser();
  if (auth.errorResponse) return auth.errorResponse;

  const body = await safeJson(request);
  if (!body) return jsonError("Invalid JSON request body.", 400);

  const parsed = financialPlanSaveSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid financial plan data.", 400);
  }

  const saved = await saveFinancialPlan(auth.user.id, {
    ...parsed.data,
    programId: parsed.data.programId ?? null,
  });
  return NextResponse.json({ item: saved }, { status: 201 });
}
