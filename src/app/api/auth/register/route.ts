import { NextResponse } from "next/server";
import { jsonError, safeJson } from "@/lib/api/http";
import { createSessionForUser } from "@/lib/auth/session";
import { createUserAccount, findUserByEmail } from "@/lib/db/repositories/users";
import {
  checkRateLimit,
  extractClientIdentifier,
  rateLimitErrorResponse,
} from "@/lib/security/rate-limit";
import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { registerSchema } from "@/lib/validation/schemas";

export async function POST(request: Request) {
  const clientIp = extractClientIdentifier(request);
  const rl = await checkRateLimit(`auth:register:${clientIp}`, 20, 5 * 60_000);
  if (!rl.allowed) {
    return rateLimitErrorResponse(rl.retryAfterSeconds);
  }

  const body = await safeJson(request);
  if (!body) return jsonError("Invalid JSON request body.", 400);

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid registration details.", 400);
  }

  const existing = await findUserByEmail(parsed.data.email);
  if (existing) {
    return jsonError("An account with this email address already exists.", 409);
  }

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: {
          data: { full_name: parsed.data.fullName, role: "student" },
        },
      });
    } catch {
      // Configured database registration remains authoritative fallback
    }
  }

  const created = await createUserAccount({
    email: parsed.data.email,
    password: parsed.data.password,
    fullName: parsed.data.fullName,
    role: "student",
  });

  await createSessionForUser(created.id);

  return NextResponse.json(
    {
      user: {
        id: created.id,
        email: created.email,
        fullName: created.full_name,
        role: created.role,
      },
      redirectTo: "/onboarding",
    },
    { status: 201 },
  );
}
