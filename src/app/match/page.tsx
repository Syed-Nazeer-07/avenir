import React from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { MatchWorkbench } from "@/components/match/MatchWorkbench";
import { getCurrentUser } from "@/lib/auth/session";
import {
  getAllEnrichedPrograms,
  getExchangeRates,
} from "@/lib/db/repositories/catalogue";
import { getUserProfile } from "@/lib/db/repositories/users";
import { listShortlists } from "@/lib/db/repositories/workspace";
import { computeProgramMatches } from "@/lib/matching/engine";

export default async function MatchPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/auth?next=/match");

  const [profile, programs, rates, shortlists] = await Promise.all([
    getUserProfile(user.id),
    getAllEnrichedPrograms(),
    getExchangeRates(),
    listShortlists(user.id),
  ]);

  if (!profile) redirect("/auth");

  const matches = computeProgramMatches(profile, programs, rates);

  return (
    <AppShell
      user={user}
      title="Avenir Match"
      subtitle="Explainable profile, budget, and prerequisite compatibility — never fabricated admission odds"
    >
      <MatchWorkbench
        profile={profile}
        matches={matches}
        rates={rates}
        shortlistProgramIds={shortlists.map((s) => s.programId)}
      />
    </AppShell>
  );
}
