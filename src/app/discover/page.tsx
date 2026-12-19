import React from "react";
import { DiscoverWorkbench } from "@/components/discover/DiscoverWorkbench";
import { WorkspaceOrPublicShell } from "@/components/layout/WorkspaceOrPublicShell";
import { getCurrentUser } from "@/lib/auth/session";
import {
  getAllCountries,
  getAllEnrichedPrograms,
  getDistinctCities,
  getDistinctSubjects,
  getExchangeRates,
  searchProgramsPaginated,
} from "@/lib/db/repositories/catalogue";
import { listSavedFilters, listShortlists } from "@/lib/db/repositories/workspace";

function parseOptNum(raw: string | undefined): number | undefined {
  if (!raw || raw.trim() === "") return undefined;
  const n = Number(raw);
  return Number.isNaN(n) ? undefined : n;
}

export default async function DiscoverPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const [params, user, allPrograms, countries, subjects, cities, rates] = await Promise.all([
    searchParams,
    getCurrentUser(),
    getAllEnrichedPrograms(),
    getAllCountries(),
    getDistinctSubjects(),
    getDistinctCities(),
    getExchangeRates(),
  ]);

  const page = Math.max(1, Number(params.page ?? 1) || 1);
  const sort =
    (params.sort as
      | "deadline_asc"
      | "tuition_asc"
      | "tuition_desc"
      | "duration_asc"
      | "name_asc") ?? "deadline_asc";

  const [paginated, userExtras] = await Promise.all([
    searchProgramsPaginated(
      {
        q: params.q,
        country: params.country,
        city: params.city,
        degree: params.degree,
        subject: params.subject,
        specialization: params.specialization,
        studyFormat: params.studyFormat,
        minDurationMonths: parseOptNum(params.minDurationMonths),
        maxDurationMonths: parseOptNum(params.maxDurationMonths),
        minTuitionUsd: parseOptNum(params.minTuitionUsd),
        maxTuitionUsd: parseOptNum(params.maxTuitionUsd),
        intake: params.intake,
        maxMinGpa: parseOptNum(params.maxMinGpa),
        maxIelts: parseOptNum(params.maxIelts),
        maxToefl: parseOptNum(params.maxToefl),
        grePolicy: params.gre,
        hasScholarship: params.scholarship === "true",
        status: params.status,
        maxDeadlineDate: params.maxDeadlineDate,
        sort,
      },
      page,
      24,
    ),
    user
      ? Promise.all([listShortlists(user.id), listSavedFilters(user.id)])
      : Promise.resolve([[], []] as const),
  ]);

  const [shortlists, savedFilters] = userExtras;

  return (
    <WorkspaceOrPublicShell
      title="Discover Universities"
      subtitle="Search verified tuition schedules, entry criteria, study formats, and deadlines"
      activePath="/discover"
    >
      <DiscoverWorkbench
        isAuthenticated={Boolean(user)}
        initialPrograms={paginated.items}
        initialTotal={paginated.total}
        totalCatalogueCount={allPrograms.length}
        initialPage={paginated.page}
        initialTotalPages={paginated.totalPages}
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
