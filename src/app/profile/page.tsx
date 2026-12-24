import React from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { AccountAccess } from "@/components/profile/AccountAccess";
import { isGoogleOAuthConfigured, isPasswordResetAvailable } from "@/lib/config/env";
import { ProfileSettingsForm } from "@/components/profile/ProfileSettingsForm";
import { getCurrentUser } from "@/lib/auth/session";
import { getAllCountries } from "@/lib/db/repositories/catalogue";
import { getUserProfile, hasExternalSignIn } from "@/lib/db/repositories/users";

export default async function ProfilePage({searchParams}: {searchParams: Promise<{provider?: string}>}) {
  const user = await getCurrentUser();
  if (!user) redirect("/auth?next=/profile");

  const [profile, countries, connected, params] = await Promise.all([
    getUserProfile(user.id),
    getAllCountries(),
    hasExternalSignIn(user.id),
    searchParams,
  ]);
  if (!profile) redirect("/auth");

  return (
    <AppShell
      user={user}
      title="Profile & Settings"
      subtitle="Update your academic record, grading scale, test scores, and budget"
    >
      <div className="space-y-6">
        <AccountAccess connected={connected} available={isGoogleOAuthConfigured()} provider={params.provider} recoveryAvailable={isPasswordResetAvailable()} />
        <ProfileSettingsForm initialProfile={profile} countries={countries} />
      </div>
    </AppShell>
  );
}
