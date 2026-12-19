import { NextResponse } from "next/server";
import { jsonError, requireApiUser, safeJson } from "@/lib/api/http";
import { deleteShortlistItem, patchShortlistItem } from "@/lib/db/repositories/workspace";
import { shortlistPatchSchema } from "@/lib/validation/schemas";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiUser();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  const body = await safeJson(request);
  if (!body) return jsonError("Invalid JSON request body.", 400);

  const parsed = shortlistPatchSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid update payload.", 400);
  }

  try {
    const updated = await patchShortlistItem(auth.user.id, id, parsed.data);
    if (!updated) return jsonError("Shortlist item not found.", 404);
    return NextResponse.json({ item: updated });
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : "Update failed.", 400);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiUser();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  const deleted = await deleteShortlistItem(auth.user.id, id);
  if (!deleted) return jsonError("Shortlist item not found.", 404);
  return NextResponse.json({ ok: true });
}
