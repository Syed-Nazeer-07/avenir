import React from "react";
import { toComparisonItem } from "@/components/compare/comparison-types";
import { ComparisonEngine } from "@/components/compare/ComparisonEngine";
import { WorkspaceOrPublicShell } from "@/components/layout/WorkspaceOrPublicShell";
import { getCurrentUser } from "@/lib/auth/session";
import {
  getAllEnrichedPrograms,
  getAllScholarships,
  getExchangeRates,
} from "@/lib/db/repositories/catalogue";
import { getUserProfile } from "@/lib/db/repositories/users";
import { listShortlists } from "@/lib/db/repositories/workspace";

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ programs?: string }>;
}) {
  const [params, user, allPrograms, scholarships, rates] = await Promise.all([
    searchParams,
    getCurrentUser(),
    getAllEnrichedPrograms(),
    getAllScholarships(),
    getExchangeRates(),
  ]);

  const initialSelectedIds = (params.programs ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const [userProfile, shortlists] = user
    ? await Promise.all([getUserProfile(user.id), listShortlists(user.id)])
    : [null, []];

  const shortlistIds = shortlists.map((s) => s.programId);

  return (
    <WorkspaceOrPublicShell
      title="Compare Programs"
      subtitle="Side-by-side comparison of verified fees, eligibility, and official deadlines"
      activePath="/compare"
    >
      <ComparisonEngine
        key={initialSelectedIds.join(",")}
        allPrograms={allPrograms.map((item) => toComparisonItem(item, userProfile))}
        initialSelectedIds={initialSelectedIds}
        scholarships={scholarships.map(({ id, name }) => ({ id, name }))}
        rates={rates}
        hasProfile={Boolean(userProfile)}
        shortlistProgramIds={shortlistIds}
      />
    </WorkspaceOrPublicShell>
  );
}
