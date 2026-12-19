import { NextResponse } from "next/server";
import { jsonError, safeJson } from "@/lib/api/http";
import { createPasswordResetToken } from "@/lib/auth/session";
import { isDevResetLinkAllowed, isSmtpConfigured } from "@/lib/config/env";
import { sendPasswordResetEmail } from "@/lib/email/mailer";
import {
  checkRateLimit,
  extractClientIdentifier,
  rateLimitErrorResponse,
} from "@/lib/security/rate-limit";
import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { resetRequestSchema } from "@/lib/validation/schemas";

export async function POST(request: Request) {
  const clientIp = extractClientIdentifier(request);
  const rl = await checkRateLimit(`auth:reset:${clientIp}`, 15, 5 * 60_000);
  if (!rl.allowed) {
    return rateLimitErrorResponse(rl.retryAfterSeconds);
  }

  const body = await safeJson(request);
  if (!body) return jsonError("Invalid request body.", 400);

  const parsed = resetRequestSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid email address.", 400);
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const created = await createPasswordResetToken(parsed.data.email);
  const smtpEnabled = isSmtpConfigured();

  let resetUrl: string | undefined;
  if (created) {
    resetUrl = `${baseUrl}/auth/reset-password?token=${encodeURIComponent(created.rawToken)}`;
    if (smtpEnabled) {
      await sendPasswordResetEmail({
        to: parsed.data.email,
        resetUrl,
      });
    }
  }

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      await supabase.auth.resetPasswordForEmail(parsed.data.email, {
        redirectTo: `${baseUrl}/auth/reset-password`,
      });
    } catch {
      // ignore; response stays generic so account existence is never leaked
    }
  }

  const devResetUrl =
    resetUrl && !smtpEnabled && isDevResetLinkAllowed() ? resetUrl : undefined;

  return NextResponse.json({
    ok: true,
    message:
      "If an account exists for that email address, password reset instructions have been prepared.",
    devResetUrl,
  });
}
