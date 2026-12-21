import { describe, expect, it } from "vitest";
import {
  VERIFIED_COUNTRIES,
  VERIFIED_PROGRAMS,
  VERIFIED_SCHOLARSHIPS,
  VERIFIED_UNIVERSITIES,
} from "@/data/verified-catalogue";
import { DEFAULT_EXCHANGE_RATES } from "@/lib/currency/converter";
import { auditCatalogueIntegrity, isPublicHttpsHostname } from "@/lib/catalogue/integrity";
import { computeProgramMatches } from "@/lib/matching/engine";
import type { EnrichedProgram } from "@/lib/db/repositories/catalogue";
import type { UserProfile } from "@/types/domain";

function buildEnrichedSample(): EnrichedProgram[] {
  const countryBySlug = new Map(VERIFIED_COUNTRIES.map((c) => [c.slug, c]));
  const universityById = new Map(VERIFIED_UNIVERSITIES.map((u) => [u.id, u]));
  return VERIFIED_PROGRAMS.map((program) => ({
    program,
    university: universityById.get(program.universityId)!,
    country: countryBySlug.get(program.countrySlug)!,
  }));
}

const STRONG_PROFILE: UserProfile = {
  userId: "user-match-1",
  fullName: "Aarav Mehta",
  email: "aarav@example.edu",
  role: "student",
  educationLevel: "Final-year BTech Computer Science",
  academicBackground: "BTech in Computer Science and AI",
  gpaValue: 9.1,
  gpaScale: "10.0",
  preferredDegree: "master",
  fieldOfStudy: "Computer Science",
  targetCountries: ["switzerland", "united-kingdom", "germany"],
  targetIntake: "Autumn 2027",
  budgetAmountUsd: 15000,
  greQuant: 168,
  greVerbal: 159,
  greAwa: 4.5,
  ieltsScore: 7.5,
  toeflScore: 109,
  workExperienceMonths: 14,
  researchExperienceSummary: "Undergraduate machine learning systems thesis and lab internship",
  notificationPreferences: {
    inAppDeadlines: true,
    emailDeadlines: false,
    leadDays: 30,
  },
  onboardingCompleted: true,
};

describe("Avenir Match engine & catalogue integrity", () => {
  it("ranks affordable, preference-aligned programs above above-budget mismatches with explainable reasons", () => {
    const allPrograms = buildEnrichedSample();
    const matches = computeProgramMatches(STRONG_PROFILE, allPrograms, DEFAULT_EXCHANGE_RATES);
    expect(matches.length).toBe(250);

    const ethMatch = matches.find((m) => m.program.slug === "eth-msc-computer-science")!;
    const stanfordMatch = matches.find((m) => m.program.slug === "stanford-ms-computer-science")!;

    expect(ethMatch.match.compatibilityScore).toBeGreaterThan(stanfordMatch.match.compatibilityScore);
    expect(ethMatch.match.financialCompatibility).toBe("within_budget");
    expect(ethMatch.match.preferenceCompatibility).toBe("aligned");
    expect(ethMatch.match.reasons.length).toBeGreaterThan(3);

    expect(stanfordMatch.match.financialCompatibility).toBe("above_budget");

    for (const item of [ethMatch, stanfordMatch]) {
      for (const reason of item.match.reasons) {
        expect(reason.detail).not.toMatch(/\d+%\s*(chance|probability|odds)/i);
      }
      expect(item.match.eligibility.qualitativeGuidance).not.toMatch(/\d+%|guaranteed/i);
    }
  });

  it("handles missing student profiles honestly without inventing compatibility scores", () => {
    const sample = buildEnrichedSample().slice(0, 5);
    const matches = computeProgramMatches(null, sample, DEFAULT_EXCHANGE_RATES);

    for (const item of matches) {
      expect(item.match.compatibilityBand).toBe("insufficient_profile");
      expect(item.match.compatibilityScore).toBe(0);
      expect(item.match.reasons[0]?.status).toBe("insufficient_information");
    }
  });

  it("audits verified catalogue for duplicates, broken syntax URLs, and verifies SSRF host guard", () => {
    const report = auditCatalogueIntegrity({
      universities: VERIFIED_UNIVERSITIES,
      programs: VERIFIED_PROGRAMS,
      scholarships: VERIFIED_SCHOLARSHIPS,
      referenceDate: new Date("2026-12-20T00:00:00Z"),
      staleAfterDays: 365,
    });

    expect(report.counts.universities).toBe(60);
    expect(report.counts.programs).toBe(250);
    expect(report.counts.scholarships).toBeGreaterThanOrEqual(64);
    expect(report.duplicates).toHaveLength(0);
    expect(report.invalidLinks).toHaveLength(0);

    expect(isPublicHttpsHostname("https://ethz.ch/en/studies.html")).toBe(true);
    expect(isPublicHttpsHostname("http://ethz.ch/en/studies.html")).toBe(false);
    expect(isPublicHttpsHostname("https://127.0.0.1/internal")).toBe(false);
    expect(isPublicHttpsHostname("https://10.0.0.1/admin")).toBe(false);
    expect(isPublicHttpsHostname("https://192.168.0.10/status")).toBe(false);
    expect(isPublicHttpsHostname("https://localhost/secret")).toBe(false);
  });
});
