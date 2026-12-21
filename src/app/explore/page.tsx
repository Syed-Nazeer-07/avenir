import React from "react";
import { ExploreWorkbench } from "@/components/explore/ExploreWorkbench";
import { WorkspaceOrPublicShell } from "@/components/layout/WorkspaceOrPublicShell";
import { getCurrentUser } from "@/lib/auth/session";
import {
  getAllCountries,
  getAllEnrichedPrograms,
  getAllUniversities,
  getDistinctSubjects,
  getExchangeRates,
} from "@/lib/db/repositories/catalogue";
import { listShortlists } from "@/lib/db/repositories/workspace";

export default async function ExplorePage() {
  const [user, countries, universities, programs, subjects, rates] = await Promise.all([
    getCurrentUser(),
    getAllCountries(),
    getAllUniversities(),
    getAllEnrichedPrograms(),
    getDistinctSubjects(),
    getExchangeRates(),
  ]);

  const shortlists = user ? await listShortlists(user.id) : [];

  return (
    <WorkspaceOrPublicShell
      title="Avenir Explore"
      subtitle="Geographic campus explorer with interactive coordinate views, filters, and side-by-side comparisons"
      activePath="/explore"
    >
      <ExploreWorkbench
        isAuthenticated={Boolean(user)}
        countries={countries}
        universities={universities}
        programs={programs.map(({ program }) => ({ program: {
          id: program.id, slug: program.slug, universityId: program.universityId, name: program.name,
          degreeLevel: program.degreeLevel, subject: program.subject, specialization: program.specialization,
          tuitionAnnualAmount: program.tuitionAnnualAmount, currency: program.currency,
        } }))}
        subjects={subjects}
        rates={rates}
        initialShortlistIds={shortlists.map((s) => s.programId)}
      />
    </WorkspaceOrPublicShell>
  );
}
