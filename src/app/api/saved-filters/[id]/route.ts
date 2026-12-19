import { NextResponse } from "next/server";
import { jsonError, requireApiUser } from "@/lib/api/http";
import { deleteSavedFilter } from "@/lib/db/repositories/workspace";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiUser();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  const deleted = await deleteSavedFilter(auth.user.id, id);
  if (!deleted) return jsonError("Saved filter not found.", 404);
  return NextResponse.json({ ok: true });
}
