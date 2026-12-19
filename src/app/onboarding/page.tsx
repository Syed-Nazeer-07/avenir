import React from "react";
import { redirect } from "next/navigation";
import { OnboardingWizard } from "@/components/auth/OnboardingWizard";
import { getCurrentUser } from "@/lib/auth/session";
import { getAllCountries } from "@/lib/db/repositories/catalogue";
import { getUserProfile } from "@/lib/db/repositories/users";

export default async function OnboardingPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/auth?next=/onboarding");
  }

  const [profile, countries] = await Promise.all([
    getUserProfile(user.id),
    getAllCountries(),
  ]);
  if (!profile) {
    redirect("/auth");
  }

  return <OnboardingWizard initialProfile={profile} countries={countries} />;
}
