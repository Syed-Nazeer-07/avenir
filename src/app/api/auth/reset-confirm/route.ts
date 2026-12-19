import { NextResponse } from "next/server";
import { jsonError, safeJson } from "@/lib/api/http";
import { hashPassword } from "@/lib/auth/password";
import { consumePasswordResetToken } from "@/lib/auth/session";
import { resetConfirmSchema } from "@/lib/validation/schemas";

export async function POST(request: Request) {
  const body = await safeJson(request);
  if (!body) return jsonError("Invalid request body.", 400);

  const parsed = resetConfirmSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid reset details.", 400);
  }

  const updated = await consumePasswordResetToken(
    parsed.data.token,
    hashPassword(parsed.data.password),
  );
  if (!updated) {
    return jsonError("Reset token is invalid, expired, or has already been used.", 400);
  }

  return NextResponse.json({ ok: true });
}
