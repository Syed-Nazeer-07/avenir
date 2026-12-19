import React from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { EligibilityWorkspace } from "@/components/eligibility/EligibilityWorkspace";
import { getCurrentUser } from "@/lib/auth/session";
import { getAllEnrichedPrograms } from "@/lib/db/repositories/catalogue";
import { getUserProfile } from "@/lib/db/repositories/users";
import { listShortlists } from "@/lib/db/repositories/workspace";

export default async function EligibilityPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/auth?next=/eligibility");

  const [profile, programs, shortlistItems] = await Promise.all([
    getUserProfile(user.id),
    getAllEnrichedPrograms(),
    listShortlists(user.id),
  ]);
  if (!profile) redirect("/auth");

  return (
    <AppShell
      user={user}
      title="Eligibility Assessment"
      subtitle="Transparent credential comparison against published official requirements"
    >
      <EligibilityWorkspace
        profile={profile}
        programs={programs}
        shortlistProgramIds={shortlistItems.map((s) => s.programId)}
      />
    </AppShell>
  );
}
