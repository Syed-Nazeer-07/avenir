import React from "react";
import { toDiscoverProgram } from "@/components/discover/discover-types";
import { DiscoverWorkbench } from "@/components/discover/DiscoverWorkbench";
import { WorkspaceOrPublicShell } from "@/components/layout/WorkspaceOrPublicShell";
import { getCurrentUser } from "@/lib/auth/session";
import {
  getAllCountries,
  getDistinctCities,
  getAllEnrichedPrograms,
  getExchangeRates,
} from "@/lib/db/repositories/catalogue";
import { listSavedFilters, listShortlists } from "@/lib/db/repositories/workspace";

export default async function DiscoverPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const [params, user, allPrograms, countries, cities, rates] = await Promise.all([
    searchParams,
    getCurrentUser(),
    getAllEnrichedPrograms(),
    getAllCountries(),
    getDistinctCities(),
    getExchangeRates(),
  ]);

  const subjects = [...new Set(allPrograms.map(({program}) => program.subject))].sort((a,b) => a.localeCompare(b));
  const page = Math.max(1, Math.floor(Number(params.page ?? 1)) || 1);
  const sort =
    (params.sort as
      | "deadline_asc"
      | "tuition_asc"
      | "tuition_desc"
      | "duration_asc"
      | "name_asc") ?? "deadline_asc";

  const [shortlists, savedFilters] = user
    ? await Promise.all([listShortlists(user.id), listSavedFilters(user.id)])
    : [[], []];

  return (
    <WorkspaceOrPublicShell
      title="Discover Universities"
      subtitle="Search verified tuition schedules, entry criteria, study formats, and deadlines"
      activePath="/discover"
    >
      <DiscoverWorkbench
        key={JSON.stringify(params)}
        isAuthenticated={Boolean(user)}
        catalogue={allPrograms.map(toDiscoverProgram)}
        initialPage={page}
        referenceDateIso={new Date().toISOString().slice(0, 10)}
        countries={countries}
        subjects={subjects}
        cities={cities}
        rates={rates}
        initialFilters={{
          q: params.q ?? "",
          country: params.country ?? "all",
          city: params.city ?? "all",
          degree: params.degree ?? "all",
          subject: params.subject ?? "all",
          specialization: params.specialization ?? "",
          studyFormat: params.studyFormat ?? "all",
          minDurationMonths: params.minDurationMonths ?? "",
          maxDurationMonths: params.maxDurationMonths ?? "",
          minTuitionUsd: params.minTuitionUsd ?? "",
          maxTuitionUsd: params.maxTuitionUsd ?? "",
          intake: params.intake ?? "all",
          maxMinGpa: params.maxMinGpa ?? "",
          maxIelts: params.maxIelts ?? "",
          maxToefl: params.maxToefl ?? "",
          gre: params.gre ?? "all",
          scholarship: params.scholarship === "true",
          status: params.status ?? "all",
          maxDeadlineDate: params.maxDeadlineDate ?? "",
          sort,
        }}
        initialShortlists={[...shortlists]}
        initialSavedFilters={[...savedFilters]}
      />
    </WorkspaceOrPublicShell>
  );
}
