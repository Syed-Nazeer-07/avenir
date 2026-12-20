import React from "react";
import { LandingShowcase } from "@/components/landing/LandingShowcase";
import type {
  LandingCountryCard,
  LandingProgramRow,
  LandingScholarshipRow,
  LandingTypeaheadEntry,
} from "@/components/landing/landing-types";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getCurrentUser } from "@/lib/auth/session";
import {
  getAllCountries,
  getAllEnrichedPrograms,
  getAllScholarships,
  getAllUniversities,
  getExchangeRates,
  type EnrichedProgram,
} from "@/lib/db/repositories/catalogue";

function toLandingProgramRow(item: EnrichedProgram): LandingProgramRow {
  return {
    id: item.program.id,
    slug: item.program.slug,
    name: item.program.name,
    degreeLevel: item.program.degreeLevel,
    subject: item.program.subject,
    studyFormat: item.program.studyFormat,
    durationMonths: item.program.durationMonths,
    tuitionAnnualAmount: item.program.tuitionAnnualAmount,
    currency: item.program.currency,
    feeCategory: item.program.feeCategory,
    ieltsMin: item.program.ieltsMin,
    toeflMin: item.program.toeflMin,
    grePolicy: item.program.grePolicy,
    applicationDeadline: item.program.applicationDeadline,
    applicationStatus: item.program.applicationStatus,
    verificationStatus: item.program.verificationStatus,
    universityName: item.university.name,
    universityShortName: item.university.shortName,
    universitySlug: item.university.slug,
    city: item.university.city,
    countryName: item.country.name,
  };
}

export default async function HomePage() {
  const [user, countries, universities, programs, scholarships, rates] = await Promise.all([
    getCurrentUser(),
    getAllCountries(),
    getAllUniversities(),
    getAllEnrichedPrograms(),
    getAllScholarships(),
    getExchangeRates(),
  ]);
  const referenceDateIso = new Date().toISOString().slice(0, 10);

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

  // Sort active future deadlines first for the preview catalog
  const activeSorted = [...programs].sort((a, b) => {
    const aDue = a.program.applicationDeadline;
    const bDue = b.program.applicationDeadline;
    const aBucket = aDue ? (aDue >= referenceDateIso ? 0 : 2) : 1;
    const bBucket = bDue ? (bDue >= referenceDateIso ? 0 : 2) : 1;
    if (aBucket !== bBucket) return aBucket - bBucket;
    return (aDue ?? "9999-12-31").localeCompare(bDue ?? "9999-12-31");
  });

  // Collect balanced subset covering every degree + discipline filter combination on landing
  const previewSeen = new Set<string>();
  const previewCatalog: LandingProgramRow[] = [];
  const degrees = ["master", "bachelor", "phd"] as const;
  const subjects = [
    "all",
    "Computer Science",
    "Artificial Intelligence",
    "Machine Learning",
    "Cybersecurity",
    "Software Engineering",
  ];
  for (const deg of degrees) {
    for (const subj of subjects) {
      let picked = 0;
      for (const item of activeSorted) {
        if (item.program.degreeLevel !== deg) continue;
        if (subj !== "all" && item.program.subject !== subj) continue;
        if (!previewSeen.has(item.program.id)) {
          previewSeen.add(item.program.id);
          previewCatalog.push(toLandingProgramRow(item));
        }
        picked++;
        if (picked >= 6) break;
      }
    }
  }

  const comparisonSlugs = [
    "eth-msc-computer-science",
    "cmu-ms-computer-science",
    "cambridge-mphil-advanced-computer-science",
  ];
  const comparisonSample = comparisonSlugs
    .map((slug) => programs.find((item) => item.program.slug === slug))
    .filter((item): item is EnrichedProgram => Boolean(item))
    .map(toLandingProgramRow);

  const scholarshipSeen = new Set<string>();
  const curatedScholarships: LandingScholarshipRow[] = [];
  for (const cov of ["all", "fully_funded", "partially_funded", "tuition_only"] as const) {
    let picked = 0;
    for (const s of scholarships) {
      if (cov !== "all" && s.fundingCoverage !== cov) continue;
      if (!scholarshipSeen.has(s.id)) {
        scholarshipSeen.add(s.id);
        curatedScholarships.push({
          id: s.id,
          name: s.name,
          provider: s.provider,
          fundingCoverage: s.fundingCoverage,
          amountSummary: s.amountSummary,
          deadline: s.deadline,
          sourceUrl: s.sourceUrl,
        });
      }
      picked++;
      if (picked >= 6) break;
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9FC]">
      <SiteHeader user={user} activePath="/" />
      <main className="flex-1">
        <LandingShowcase
          isAuthenticated={Boolean(user)}
          countries={landingCountries}
          typeaheadItems={typeaheadItems}
          previewCatalog={previewCatalog}
          comparisonSample={comparisonSample}
          scholarships={curatedScholarships}
          rates={rates}
          universityCount={universities.length}
          programCount={programs.length}
          scholarshipCount={scholarships.length}
          referenceDateIso={referenceDateIso}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
