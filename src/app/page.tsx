import React from "react";
import { LandingShowcase } from "@/components/landing/LandingShowcase";
import type { LandingCountryCard, LandingTypeaheadEntry } from "@/components/landing/landing-types";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getCurrentUser } from "@/lib/auth/session";
import {
  getAllCountries,
  getAllEnrichedPrograms,
  getAllScholarships,
  getAllUniversities,
} from "@/lib/db/repositories/catalogue";

export default async function HomePage() {
  const [user, countries, universities, programs, scholarships] = await Promise.all([
    getCurrentUser(),
    getAllCountries(),
    getAllUniversities(),
    getAllEnrichedPrograms(),
    getAllScholarships(),
  ]);

  const uniCountByCountry = new Map<string, number>();
  for (const uni of universities) {
    uniCountByCountry.set(uni.countrySlug, (uniCountByCountry.get(uni.countrySlug) ?? 0) + 1);
  }

  const landingCountries: LandingCountryCard[] = countries.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    currency: c.currency,
    heroImage: c.heroImage,
    overview: c.overview,
    postStudyWorkSummary: c.postStudyWorkSummary,
    estimatedLivingMinMonthly: c.estimatedLivingMinMonthly,
    estimatedLivingMaxMonthly: c.estimatedLivingMaxMonthly,
    universityCount: uniCountByCountry.get(c.slug) ?? 0,
  }));

  // Compact typeahead entries across all 50 universities + 210 programs (~30 KB vs >350 KB full objects)
  const typeaheadItems: LandingTypeaheadEntry[] = [];
  const countryNameBySlug = new Map(countries.map((c) => [c.slug, c.name]));
  for (const uni of universities) {
    const countryName = countryNameBySlug.get(uni.countrySlug) ?? uni.countrySlug;
    typeaheadItems.push({
      key: `uni:${uni.id}`,
      title: uni.name,
      subtitle: `${uni.city}, ${countryName}`,
      href: `/universities/${uni.slug}`,
      tag: "University",
      degreeLevel: "university",
      searchText: `${uni.name} ${uni.shortName} ${uni.city} ${countryName}`.toLowerCase(),
    });
  }
  for (const { program, university, country } of programs) {
    typeaheadItems.push({
      key: `prog:${program.id}`,
      title: program.name,
      subtitle: `${university.shortName} · ${program.studyFormat}`,
      href: `/programs/${program.slug}`,
      tag: program.degreeLevel.toUpperCase(),
      degreeLevel: program.degreeLevel,
      searchText:
        `${program.name} ${program.subject} ${program.specialization} ${university.name} ${university.shortName} ${country.name}`.toLowerCase(),
    });
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F5F7]">
      <SiteHeader user={user} activePath="/" />
      <main className="flex-1">
        <LandingShowcase
          isAuthenticated={Boolean(user)}
          countries={landingCountries}
          typeaheadItems={typeaheadItems}
          universityCount={universities.length}
          programCount={programs.length}
          scholarshipCount={scholarships.length}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
