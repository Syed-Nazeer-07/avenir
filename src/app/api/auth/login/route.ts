import { NextResponse } from "next/server";
import { jsonError, safeJson } from "@/lib/api/http";
import { verifyPassword } from "@/lib/auth/password";
import { createSessionForUser } from "@/lib/auth/session";
import {
  ensureLocalUserForExternalAuth,
  findUserByEmail,
  getUserProfile,
} from "@/lib/db/repositories/users";
import {
  checkRateLimit,
  extractClientIdentifier,
  rateLimitErrorResponse,
} from "@/lib/security/rate-limit";
import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { loginSchema } from "@/lib/validation/schemas";

export async function POST(request: Request) {
  const clientIp = extractClientIdentifier(request);
  const rl = await checkRateLimit(`auth:login:${clientIp}`, 25, 5 * 60_000);
  if (!rl.allowed) {
    return rateLimitErrorResponse(rl.retryAfterSeconds);
  }

  const body = await safeJson(request);
  if (!body) return jsonError("Invalid JSON request body.", 400);

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid credentials.", 400);
  }

  const user = await findUserByEmail(parsed.data.email);
  if (user && verifyPassword(parsed.data.password, user.password_hash)) {
    await createSessionForUser(user.id);
    const profile = await getUserProfile(user.id);

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        role: user.role,
      },
      onboardingCompleted: profile?.onboardingCompleted ?? false,
    });
  }

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: parsed.data.email,
        password: parsed.data.password,
      });

      if (!error && data.user) {
        const localUser = await ensureLocalUserForExternalAuth({
          id: data.user.id,
          email: data.user.email ?? parsed.data.email,
          fullName:
            (data.user.user_metadata?.full_name as string | undefined) ?? "Student",
          role:
            (data.user.user_metadata?.role as "student" | "admin" | undefined) ??
            "student",
        });
        await createSessionForUser(localUser.id);
        const profile = await getUserProfile(localUser.id);
        return NextResponse.json({
          user: {
            id: localUser.id,
            email: localUser.email,
            fullName: localUser.full_name,
            role: localUser.role,
          },
          onboardingCompleted: profile?.onboardingCompleted ?? false,
        });
      }
    } catch {
      // fall through to uniform 401
    }
  }

  return jsonError("Email or password does not match our records.", 401);
}
