import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  OAUTH_LINK_COOKIE,
  OAUTH_NEXT_COOKIE,
  OAUTH_STATE_COOKIE,
  OAUTH_VERIFIER_COOKIE,
  verifyOAuthStateEqual,
} from "@/lib/auth/oauth";
import { createSessionForUser, getCurrentUser, sanitizeRedirectPath } from "@/lib/auth/session";
import { isDirectGoogleOAuthConfigured } from "@/lib/config/env";
import { ExternalAccountConflictError, ensureLocalUserForExternalAuth } from "@/lib/db/repositories/users";
import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";

function clearOAuthCookies(response: NextResponse): NextResponse {
  response.cookies.delete(OAUTH_LINK_COOKIE);
  response.cookies.delete(OAUTH_STATE_COOKIE);
  response.cookies.delete(OAUTH_NEXT_COOKIE);
  response.cookies.delete(OAUTH_VERIFIER_COOKIE);
  return response;
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const state = requestUrl.searchParams.get("state");
  const cookieStore = await cookies();
  const nextPath = sanitizeRedirectPath(
    cookieStore.get(OAUTH_NEXT_COOKIE)?.value,
  );
  const origin = process.env.NEXT_PUBLIC_APP_URL || requestUrl.origin;

  const linkUserId = cookieStore.get(OAUTH_LINK_COOKIE)?.value;
  if (linkUserId && (await getCurrentUser())?.id !== linkUserId) {
    return clearOAuthCookies(NextResponse.redirect(new URL("/auth?next=/profile", origin)));
  }
  const fail = (error?: unknown) => clearOAuthCookies(NextResponse.redirect(new URL(
    linkUserId ? "/profile?provider=error" :
    error instanceof ExternalAccountConflictError ? "/auth?error=account_link_required" : "/auth?error=oauth_unavailable",
    origin,
  )));

  // 1. Supabase OAuth PKCE callback
  if (code && !state && isSupabaseServerConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      const { data, error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error && data.user?.email && data.user.email_confirmed_at) {
        const localUser = await ensureLocalUserForExternalAuth({
          id: data.user.id,
          email: data.user.email,
          fullName:
            (data.user.user_metadata?.full_name as string | undefined) ?? "Student",
          role: data.user.app_metadata?.role === "admin" ? "admin" : "student",
          linkToUserId: linkUserId,
        });
        await createSessionForUser(localUser.id);
        return clearOAuthCookies(NextResponse.redirect(new URL(nextPath, origin)));
      }
    } catch (error) {
      return fail(error);
    }
  }

  // 2. Direct Google OAuth 2.0 + RFC 7636 PKCE callback
  if (code && state && isDirectGoogleOAuthConfigured()) {
    const expectedState = cookieStore.get(OAUTH_STATE_COOKIE)?.value;
    const codeVerifier = cookieStore.get(OAUTH_VERIFIER_COOKIE)?.value;

    if (verifyOAuthStateEqual(state, expectedState) && codeVerifier) {
      try {
        const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            code,
            client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
            client_secret: process.env.GOOGLE_CLIENT_SECRET!.trim(),
            redirect_uri: `${origin}/auth/callback`,
            grant_type: "authorization_code",
            code_verifier: codeVerifier,
          }),
        });

        if (tokenRes.ok) {
          const tokenJson = (await tokenRes.json()) as { access_token?: string };
          if (tokenJson.access_token) {
            const profileRes = await fetch(
              "https://openidconnect.googleapis.com/v1/userinfo",
              {
                headers: {
                  Authorization: `Bearer ${tokenJson.access_token}`,
                },
              },
            );
            if (profileRes.ok) {
              const userInfo = (await profileRes.json()) as {
                sub?: string;
                email?: string;
                email_verified?: boolean;
                name?: string;
              };
              if (userInfo.sub && userInfo.email && userInfo.email_verified === true) {
                const deterministicId = `google-${createHash("sha256")
                  .update(userInfo.sub)
                  .digest("hex")
                  .slice(0, 24)}`;
                const localUser = await ensureLocalUserForExternalAuth({
                  id: deterministicId,
                  email: userInfo.email,
                  fullName: userInfo.name ?? userInfo.email.split("@")[0] ?? "Student",
                  linkToUserId: linkUserId,
                });
                await createSessionForUser(localUser.id);
                return clearOAuthCookies(NextResponse.redirect(new URL(nextPath, origin)));
              }
            }
          }
        }
      } catch (error) {
        return fail(error);
      }
    }
  }

  return fail();
}
