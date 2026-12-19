import { NextResponse } from "next/server";
import { jsonError, requireApiUser, safeJson } from "@/lib/api/http";
import { createApplication, listApplications } from "@/lib/db/repositories/workspace";
import { applicationCreateSchema } from "@/lib/validation/schemas";

export async function GET() {
  const auth = await requireApiUser();
  if (auth.errorResponse) return auth.errorResponse;
  return NextResponse.json({ items: await listApplications(auth.user.id) });
}

export async function POST(request: Request) {
  const auth = await requireApiUser();
  if (auth.errorResponse) return auth.errorResponse;

  const body = await safeJson(request);
  if (!body) return jsonError("Invalid JSON request body.", 400);

  const parsed = applicationCreateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid application details.", 400);
  }

  try {
    const item = await createApplication(auth.user.id, parsed.data);
    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : "Could not create application.", 400);
  }
}
