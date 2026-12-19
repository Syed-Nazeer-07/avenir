import { NextResponse } from "next/server";
import { jsonError, requireApiUser, safeJson } from "@/lib/api/http";
import { addApplicationTask } from "@/lib/db/repositories/workspace";
import { applicationTaskCreateSchema } from "@/lib/validation/schemas";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiUser();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  const body = await safeJson(request);
  if (!body) return jsonError("Invalid JSON request body.", 400);

  const parsed = applicationTaskCreateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid task payload.", 400);
  }

  const task = await addApplicationTask(auth.user.id, id, parsed.data);
  if (!task) return jsonError("Application not found.", 404);
  return NextResponse.json({ task }, { status: 201 });
}
