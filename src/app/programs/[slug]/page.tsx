import React from "react";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { WorkspaceOrPublicShell } from "@/components/layout/WorkspaceOrPublicShell";
import { ProgramDetailView } from "@/components/programs/ProgramDetailView";
import { getCurrentUser } from "@/lib/auth/session";
import {
  getAllScholarships,
  getExchangeRates,
  getProgramBySlug,
  recordRecentlyViewed,
} from "@/lib/db/repositories/catalogue";
import { getUserProfile } from "@/lib/db/repositories/users";
import { listShortlists } from "@/lib/db/repositories/workspace";

export default async function ProgramDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const [{ slug }, user] = await Promise.all([params, getCurrentUser()]);

  const entry = await getProgramBySlug(slug);
  if (!entry) notFound();

  const [scholarships, rates, userProfile, shortlists] = await Promise.all([
    getAllScholarships(),
    getExchangeRates(),
    user ? getUserProfile(user.id) : Promise.resolve(null),
    user ? listShortlists(user.id) : Promise.resolve([]),
  ]);

  if (user) {
    after(async () => { await recordRecentlyViewed(user.id, entry.program.id); });
  }

  return (
    <WorkspaceOrPublicShell
      title={entry.program.name}
      subtitle={`${entry.university.name} · ${entry.program.department}`}
      activePath="/discover"
    >
      <ProgramDetailView
        program={entry.program}
        university={entry.university}
        country={entry.country}
        scholarships={scholarships}
        rates={rates}
        userProfile={userProfile}
        initialShortlisted={shortlists.some((s) => s.programId === entry.program.id)}
      />
    </WorkspaceOrPublicShell>
  );
}
