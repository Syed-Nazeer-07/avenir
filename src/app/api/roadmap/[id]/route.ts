import { NextResponse } from "next/server";
import { jsonError, requireApiUser, safeJson } from "@/lib/api/http";
import {
  deleteRoadmapMilestone,
  patchRoadmapMilestone,
} from "@/lib/db/repositories/workspace";
import { milestonePatchSchema } from "@/lib/validation/schemas";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiUser();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  const body = await safeJson(request);
  if (!body) return jsonError("Invalid JSON request body.", 400);

  const parsed = milestonePatchSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid milestone update.", 400);
  }

  const updated = await patchRoadmapMilestone(auth.user.id, id, parsed.data);
  if (!updated) return jsonError("Milestone not found.", 404);
  return NextResponse.json({ item: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiUser();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  const deleted = await deleteRoadmapMilestone(auth.user.id, id);
  if (!deleted) return jsonError("Milestone not found.", 404);
  return NextResponse.json({ ok: true });
}
