import React from "react";
import { redirect } from "next/navigation";
import { AuthWorkspace } from "@/components/auth/AuthWorkspace";
import { getCurrentUser, sanitizeRedirectPath } from "@/lib/auth/session";
import { isDemoModeEnabled, isGoogleOAuthConfigured, isPasswordResetAvailable } from "@/lib/config/env";

export default async function AuthPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; mode?: string; reset?: string; error?: string }>;
}) {
  const [user, params] = await Promise.all([getCurrentUser(), searchParams]);
  const safeNext = sanitizeRedirectPath(params.next);

  if (user) {
    redirect(safeNext);
  }

  const googleOAuthEnabled = isGoogleOAuthConfigured();
  const demoEnabled = isDemoModeEnabled();

  const initialMode =
    params.mode === "register" ? "register" : params.mode === "reset" ? "reset" : "signin";

  return (
    <AuthWorkspace
      nextPath={safeNext}
      initialMode={initialMode}
      googleOAuthEnabled={googleOAuthEnabled}
      showDemoLogin={demoEnabled}
      demoCredentials={
        demoEnabled
          ? { email: "student@avenir.edu", password: "AvenirStudent2026!" }
          : null
      }
      resetSuccess={params.reset === "success"}
      oauthError={params.error === "oauth_unavailable"}
      oauthConflict={params.error === "account_link_required"}
      passwordResetAvailable={isPasswordResetAvailable()}
    />
  );
}
