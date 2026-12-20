import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import {
  createPkcePair,
  OAUTH_NEXT_COOKIE,
  OAUTH_STATE_COOKIE,
  OAUTH_VERIFIER_COOKIE,
} from "@/lib/auth/oauth";
import { sanitizeRedirectPath } from "@/lib/auth/session";
import {
  isDirectGoogleOAuthConfigured,
  isGoogleOAuthConfigured,
  isSupabaseConfigured,
} from "@/lib/config/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const nextPath = sanitizeRedirectPath(requestUrl.searchParams.get("next"));
  const origin = process.env.NEXT_PUBLIC_APP_URL || requestUrl.origin;

  if (!isGoogleOAuthConfigured()) {
    return NextResponse.redirect(new URL("/auth?error=oauth_unavailable", requestUrl.origin));
  }

  // Prefer Supabase OAuth PKCE flow when configured
  if (isSupabaseConfigured() && process.env.NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH === "true") {
    try {
      const supabase = await createSupabaseServerClient();
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
          skipBrowserRedirect: true,
        },
      });
      if (!error && data?.url) {
        return NextResponse.redirect(data.url);
      }
    } catch {
      // fall through to direct OAuth if configured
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

    const response = NextResponse.redirect(
      `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
    );
    const secureCookie =
      process.env.NODE_ENV === "production" && origin.startsWith("https://");
    const cookieOpts = {
      httpOnly: true,
      sameSite: "lax" as const,
      path: "/",
      secure: secureCookie,
      maxAge: 600,
    };

    response.cookies.set(OAUTH_STATE_COOKIE, state, cookieOpts);
    response.cookies.set(OAUTH_NEXT_COOKIE, nextPath, cookieOpts);
    response.cookies.set(OAUTH_VERIFIER_COOKIE, pkce.codeVerifier, cookieOpts);
    return response;
  }

  return NextResponse.redirect(new URL("/auth?error=oauth_unavailable", requestUrl.origin));
}
