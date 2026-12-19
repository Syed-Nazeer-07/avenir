import React from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { ProfileSettingsForm } from "@/components/profile/ProfileSettingsForm";
import { getCurrentUser } from "@/lib/auth/session";
import { getAllCountries } from "@/lib/db/repositories/catalogue";
import { getUserProfile } from "@/lib/db/repositories/users";

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/auth?next=/profile");

  const [profile, countries] = await Promise.all([
    getUserProfile(user.id),
    getAllCountries(),
  ]);
  if (!profile) redirect("/auth");

  return (
    <AppShell
      user={user}
      title="Profile & Settings"
      subtitle="Update your academic record, grading scale, test scores, and budget"
    >
      <ProfileSettingsForm initialProfile={profile} countries={countries} />
    </AppShell>
  );
}
