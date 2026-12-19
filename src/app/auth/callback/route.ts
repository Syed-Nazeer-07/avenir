import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { OAUTH_NEXT_COOKIE, OAUTH_STATE_COOKIE } from "@/app/api/auth/google/route";
import { createSessionForUser, sanitizeRedirectPath } from "@/lib/auth/session";
import { isDirectGoogleOAuthConfigured } from "@/lib/config/env";
import { ensureLocalUserForExternalAuth } from "@/lib/db/repositories/users";
import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const state = requestUrl.searchParams.get("state");
  const cookieStore = await cookies();
  const nextPath = sanitizeRedirectPath(
    requestUrl.searchParams.get("next") ?? cookieStore.get(OAUTH_NEXT_COOKIE)?.value,
  );
  const origin = process.env.NEXT_PUBLIC_APP_URL || requestUrl.origin;

  // 1. Supabase OAuth PKCE callback
  if (code && !state && isSupabaseServerConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      const { data, error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error && data.user?.email) {
        const localUser = await ensureLocalUserForExternalAuth({
          id: data.user.id,
          email: data.user.email,
          fullName:
            (data.user.user_metadata?.full_name as string | undefined) ?? "Student",
        });
        await createSessionForUser(localUser.id);
        return NextResponse.redirect(new URL(nextPath, origin));
      }
    } catch {
      // fall through to direct Google check or error redirect
    }
  }

  // 2. Direct Google OAuth 2.0 callback
  if (code && state && isDirectGoogleOAuthConfigured()) {
    const expectedState = cookieStore.get(OAUTH_STATE_COOKIE)?.value;
    if (expectedState && expectedState === state) {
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
              if (userInfo.email && userInfo.email_verified !== false) {
                const deterministicId = `google-${createHash("sha256")
                  .update(userInfo.sub ?? userInfo.email)
                  .digest("hex")
                  .slice(0, 24)}`;
                const localUser = await ensureLocalUserForExternalAuth({
                  id: deterministicId,
                  email: userInfo.email,
                  fullName: userInfo.name ?? userInfo.email.split("@")[0] ?? "Student",
                });
                await createSessionForUser(localUser.id);
                const response = NextResponse.redirect(new URL(nextPath, origin));
                response.cookies.delete(OAUTH_STATE_COOKIE);
                response.cookies.delete(OAUTH_NEXT_COOKIE);
                return response;
              }
            }
          }
        }
      } catch {
        // fall through to auth error
      }
    }
  }

  return NextResponse.redirect(new URL("/auth?error=oauth_unavailable", origin));
}
