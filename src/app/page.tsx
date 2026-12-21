import React from "react";
import { LandingShowcase } from "@/components/landing/LandingShowcase";
import type { LandingCountryCard, LandingTypeaheadEntry } from "@/components/landing/landing-types";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { PublicSessionProvider } from "@/components/layout/PublicSession";
import { VERIFIED_COUNTRIES, VERIFIED_UNIVERSITIES, VERIFIED_PROGRAMS, VERIFIED_SCHOLARSHIPS } from "@/data/verified-catalogue";
import type { EnrichedProgram } from "@/lib/db/repositories/catalogue";
import {
  getAllCountries,
  getAllEnrichedPrograms,
  getAllScholarships,
  getAllUniversities,
} from "@/lib/db/repositories/catalogue";

// Pre-render the homepage and refresh its public catalogue on a bounded interval.
export const revalidate = 300;

async function loadPublicCatalogue() {
  // Hosted builds/ISR use the live PostgreSQL catalogue. CI and zero-config builds
  // without a database use the same verified release dataset that seeds SQLite.
  if (process.env.DATABASE_URL || process.env.NODE_ENV === "development") {
    const [countries, universities, programs, scholarships] = await Promise.all([
      getAllCountries(), getAllUniversities(), getAllEnrichedPrograms(), getAllScholarships(),
    ]);
    return { countries, universities, programs, scholarships };
  }
  const countries = VERIFIED_COUNTRIES;
  const universities = VERIFIED_UNIVERSITIES;
  const countryMap = new Map(countries.map(c => [c.slug, c]));
  const universityMap = new Map(universities.map(u => [u.id, u]));
  const programs: EnrichedProgram[] = VERIFIED_PROGRAMS.flatMap(program => {
    const university = universityMap.get(program.universityId);
    const country = countryMap.get(program.countrySlug);
    return university && country ? [{ program, university, country }] : [];
  });
  return { countries, universities, programs, scholarships: VERIFIED_SCHOLARSHIPS };
}

export default async function HomePage() {
  const { countries, universities, programs, scholarships } = await loadPublicCatalogue();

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

  const featuredPrograms = ["oxford", "eth-zurich", "utoronto"].flatMap(slug => {
    const match = programs.find(({ university, program }) => university.slug === slug && program.degreeLevel === "master" && program.subject === "Computer Science")
      ?? programs.find(({ university, program }) => university.slug === slug && program.degreeLevel === "master");
    if (!match) return [];
    const { program, university, country } = match;
    return [{
      id: program.id, slug: program.slug, name: program.name, universityName: university.name,
      universityImage: university.heroImage, countryName: country.name, durationMonths: program.durationMonths,
      tuitionAnnualAmount: program.tuitionAnnualAmount, currency: program.currency,
      verificationStatus: program.verificationStatus,
    }];
  });

  return (
    <PublicSessionProvider>
    <div className="min-h-screen flex flex-col bg-canvas">
      <SiteHeader user={null} activePath="/" />
      <main className="flex-1">
        <LandingShowcase
          featuredPrograms={featuredPrograms}
          countries={landingCountries}
          typeaheadItems={typeaheadItems}
          universityCount={universities.length}
          programCount={programs.length}
          scholarshipCount={scholarships.length}
        />
      </main>
      <SiteFooter />
    </div>
    </PublicSessionProvider>
  );
}
