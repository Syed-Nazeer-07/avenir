import { NextResponse } from "next/server";
import { jsonError, requireApiUser } from "@/lib/api/http";
import { deleteFinancialPlan } from "@/lib/db/repositories/workspace";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiUser();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  const deleted = await deleteFinancialPlan(auth.user.id, id);
  if (!deleted) return jsonError("Financial plan not found.", 404);
  return NextResponse.json({ ok: true });
}
