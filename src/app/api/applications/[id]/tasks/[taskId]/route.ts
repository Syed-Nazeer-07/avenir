import { NextResponse } from "next/server";
import { jsonError, requireApiUser, safeJson } from "@/lib/api/http";
import {
  deleteApplicationTask,
  patchApplicationTask,
} from "@/lib/db/repositories/workspace";
import { applicationTaskPatchSchema } from "@/lib/validation/schemas";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string; taskId: string }> },
) {
  const auth = await requireApiUser();
  if (auth.errorResponse) return auth.errorResponse;

  const { id, taskId } = await context.params;
  const body = await safeJson(request);
  if (!body) return jsonError("Invalid JSON request body.", 400);

  const parsed = applicationTaskPatchSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid task update.", 400);
  }

  const task = await patchApplicationTask(auth.user.id, id, taskId, parsed.data);
  if (!task) return jsonError("Application task not found.", 404);
  return NextResponse.json({ task });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string; taskId: string }> },
) {
  const auth = await requireApiUser();
  if (auth.errorResponse) return auth.errorResponse;

  const { id, taskId } = await context.params;
  const deleted = await deleteApplicationTask(auth.user.id, id, taskId);
  if (!deleted) return jsonError("Application task not found.", 404);
  return NextResponse.json({ ok: true });
}
