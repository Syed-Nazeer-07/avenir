import React from "react";
import { notFound } from "next/navigation";
import mediaManifest from "@/data/media-manifest.json";
import { WorkspaceOrPublicShell } from "@/components/layout/WorkspaceOrPublicShell";
import { UniversityProfileView } from "@/components/universities/UniversityProfileView";
import { getCurrentUser } from "@/lib/auth/session";
import {
  getAllEnrichedPrograms,
  getAllScholarships,
  getCountryBySlug,
  getUniversityBySlug,
  recordRecentlyViewed,
} from "@/lib/db/repositories/catalogue";
import { getUserProfile } from "@/lib/db/repositories/users";
import { listShortlists } from "@/lib/db/repositories/workspace";

export default async function UniversityDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ program?: string }>;
}) {
  const [{ slug }, query, user] = await Promise.all([
    params,
    searchParams,
    getCurrentUser(),
  ]);

  const university = await getUniversityBySlug(slug);
  if (!university) notFound();

  const [country, allPrograms, scholarships, userProfile, shortlists] = await Promise.all([
    getCountryBySlug(university.countrySlug),
    getAllEnrichedPrograms(),
    getAllScholarships(),
    user ? getUserProfile(user.id) : Promise.resolve(null),
    user ? listShortlists(user.id) : Promise.resolve([]),
  ]);
  if (!country) notFound();

  const programs = allPrograms
    .filter((item) => item.university.id === university.id)
    .map((item) => item.program);

  if (user && programs.length > 0) {
    const activeProg = programs.find((p) => p.slug === query.program) ?? programs[0];
    await recordRecentlyViewed(user.id, activeProg.id);
  }

  const manifestRecord = (
    mediaManifest as Record<
      string,
      { artist: string; license: string; commonsUrl: string }
    >
  )[`universities/${university.slug}`];

  return (
    <WorkspaceOrPublicShell
      title={university.name}
      subtitle={`${university.city}, ${country.name} · Official university & program profile`}
      activePath="/discover"
    >
      <UniversityProfileView
        university={university}
        country={country}
        programs={programs}
        scholarships={scholarships}
        initialProgramSlug={query.program}
        photoAttribution={manifestRecord}
        userProfile={userProfile}
        initialShortlists={shortlists}
      />
    </WorkspaceOrPublicShell>
  );
}
