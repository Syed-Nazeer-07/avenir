import { NextResponse } from "next/server";
import { jsonError, requireApiUser, safeJson } from "@/lib/api/http";
import {
  computeProfileCompletion,
  getUserProfile,
  updateUserProfile,
} from "@/lib/db/repositories/users";
import { profileUpdateSchema } from "@/lib/validation/schemas";

export async function GET() {
  const auth = await requireApiUser();
  if (auth.errorResponse) return auth.errorResponse;

  const profile = await getUserProfile(auth.user.id);
  const completion = computeProfileCompletion(profile);
  return NextResponse.json({ profile, completion });
}

export async function PATCH(request: Request) {
  const auth = await requireApiUser();
  if (auth.errorResponse) return auth.errorResponse;

  const body = await safeJson(request);
  if (!body) return jsonError("Invalid JSON request body.", 400);

  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid profile data.", 400);
  }

  const updated = await updateUserProfile(auth.user.id, parsed.data);
  const completion = computeProfileCompletion(updated);
  return NextResponse.json({ profile: updated, completion });
}
