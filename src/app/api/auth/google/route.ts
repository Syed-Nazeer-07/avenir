import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import {
  createPkcePair,
  OAUTH_LINK_COOKIE,
  OAUTH_NEXT_COOKIE,
  OAUTH_STATE_COOKIE,
  OAUTH_VERIFIER_COOKIE,
} from "@/lib/auth/oauth";
import { verifyPassword } from "@/lib/auth/password";
import { getCurrentUser, sanitizeRedirectPath } from "@/lib/auth/session";
import { findUserById } from "@/lib/db/repositories/users";
import {
  isDirectGoogleOAuthConfigured,
  isGoogleOAuthConfigured,
  isSupabaseConfigured,
} from "@/lib/config/env";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function beginOAuth(request: Request, nextPath: string, linkUserId?: string) {
  const requestUrl = new URL(request.url);
  const origin = process.env.NEXT_PUBLIC_APP_URL || requestUrl.origin;
  const errorUrl = linkUserId ? "/profile?provider=error" : "/auth?error=oauth_unavailable";
  const cookieOpts = { httpOnly: true, sameSite: "lax" as const, path: "/", secure: origin.startsWith("https://"), maxAge: 600 };
  function configureResponse(response: NextResponse) {
    if (linkUserId) response.cookies.set(OAUTH_LINK_COOKIE, linkUserId, cookieOpts);
    else response.cookies.delete(OAUTH_LINK_COOKIE);
    response.cookies.set(OAUTH_NEXT_COOKIE, nextPath, cookieOpts);
    return response;
  }
  if (!isGoogleOAuthConfigured()) return NextResponse.redirect(new URL(errorUrl, origin), 303);

  if (isSupabaseConfigured() && process.env.NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH === "true") {
    try {
      const supabase = await createSupabaseServerClient();
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${origin}/auth/callback`, skipBrowserRedirect: true, queryParams: { prompt: "select_account" } },
      });
      if (!error && data?.url) {
        const response = configureResponse(NextResponse.redirect(data.url, 303));
        response.cookies.delete(OAUTH_STATE_COOKIE);
        response.cookies.delete(OAUTH_VERIFIER_COOKIE);
        return response;
      }
    } catch {
      // Fall back to direct OAuth only when that provider is configured.
    }
  }

  if (isDirectGoogleOAuthConfigured()) {
    const state = randomBytes(24).toString("hex");
    const pkce = createPkcePair();
    const params = new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
      redirect_uri: `${origin}/auth/callback`,
      response_type: "code",
      scope: "openid email profile",
      state,
      code_challenge: pkce.codeChallenge,
      code_challenge_method: pkce.method,
      prompt: "select_account",
    });
    const response = configureResponse(NextResponse.redirect(
      `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`, 303,
    ));
    response.cookies.set(OAUTH_STATE_COOKIE, state, cookieOpts);
    response.cookies.set(OAUTH_VERIFIER_COOKIE, pkce.codeVerifier, cookieOpts);
    return response;
  }
  return NextResponse.redirect(new URL(errorUrl, origin), 303);
}

export async function GET(request: Request) {
  return beginOAuth(request, sanitizeRedirectPath(new URL(request.url).searchParams.get("next")));
}

// Link only from an authenticated account after re-entering its password.
export async function POST(request: Request) {
  const user = await getCurrentUser();
  const origin = process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
  if (!user) return NextResponse.redirect(new URL("/auth?next=/profile", origin), 303);
  const rate = await checkRateLimit(`auth:link:${user.id}`, 8, 5 * 60_000);
  if (!rate.allowed) return NextResponse.redirect(new URL("/profile?provider=limited", origin), 303);
  const form = await request.formData().catch(() => null);
  const password = form?.get("password");
  const record = await findUserById(user.id);
  if (typeof password !== "string" || password.length > 256 || !record || !verifyPassword(password, record.password_hash)) {
    return NextResponse.redirect(new URL("/profile?provider=password", origin), 303);
  }
  return beginOAuth(request, "/profile?provider=connected", user.id);
}
