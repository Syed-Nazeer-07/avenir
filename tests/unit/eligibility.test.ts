import { describe, expect, it } from "vitest";
import { assessEligibility, normalizeGpaTo4Scale } from "@/lib/eligibility/engine";
import { VERIFIED_PROGRAMS } from "@/data/verified-catalogue";
import type { UserProfile } from "@/types/domain";

const BASE_PROFILE: UserProfile = {
  userId: "user-1",
  fullName: "Test Student",
  email: "test@example.edu",
  role: "student",
  educationLevel: "Final-year BSc Computer Science",
  academicBackground: "BSc in Computer Science",
  gpaValue: 3.8,
  gpaScale: "4.0",
  preferredDegree: "master",
  fieldOfStudy: "Computer Science",
  targetCountries: ["switzerland", "united-kingdom"],
  targetIntake: "Autumn 2027",
  budgetAmountUsd: 50000,
  greQuant: 168,
  greVerbal: 160,
  greAwa: 4.5,
  ieltsScore: 7.5,
  toeflScore: 108,
  workExperienceMonths: 12,
  researchExperienceSummary: "Research project",
  notificationPreferences: {
    inAppDeadlines: true,
    emailDeadlines: false,
    leadDays: 30,
  },
  onboardingCompleted: true,
};

describe("Eligibility assessment engine", () => {
  const oxfordMsc = VERIFIED_PROGRAMS.find((p) => p.slug === "oxford-msc-advanced-computer-science")!;
  const ethMsc = VERIFIED_PROGRAMS.find((p) => p.slug === "eth-msc-computer-science")!;
  const stanfordMsCs = VERIFIED_PROGRAMS.find((p) => p.slug === "stanford-ms-computer-science")!;

  it("returns meets_minimum when all published criteria are satisfied", () => {
    const result = assessEligibility(BASE_PROFILE, oxfordMsc);
    expect(result.status).toBe("meets_minimum");
    expect(result.missingProfileFields).toHaveLength(0);
    expect(result.qualitativeGuidance).not.toMatch(/\d+%/);
    expect(result.qualitativeGuidance).toMatch(/does not guarantee/i);
  });

  it("returns does_not_meet when GPA or English score falls below published cutoff", () => {
    const lowProfile: UserProfile = { ...BASE_PROFILE, gpaValue: 3.1, ieltsScore: 6.0, toeflScore: null };
    const result = assessEligibility(lowProfile, oxfordMsc);
    expect(result.status).toBe("does_not_meet");
    expect(result.criteria.some((c) => c.status === "not_met")).toBe(true);
  });

  it("returns partially_satisfied when program uses holistic GPA review or user lacks GRE", () => {
    const holisticResult = assessEligibility(BASE_PROFILE, stanfordMsCs);
    expect(holisticResult.status).toBe("partially_satisfied");
    expect(holisticResult.missingProgramFields.length).toBeGreaterThan(0);

    const noGreProfile: UserProfile = { ...BASE_PROFILE, greQuant: null };
    const ethResult = assessEligibility(noGreProfile, ethMsc);
    expect(ethResult.status).toBe("partially_satisfied");
    expect(ethResult.missingProfileFields).toContain("GRE Quant score");
  });

  it("returns insufficient_information when profile is null or empty", () => {
    const nullResult = assessEligibility(null, oxfordMsc);
    expect(nullResult.status).toBe("insufficient_information");

    const emptyProfile: UserProfile = {
      ...BASE_PROFILE,
      educationLevel: null,
      gpaValue: null,
      ieltsScore: null,
      toeflScore: null,
      greQuant: null,
    };
    const emptyResult = assessEligibility(emptyProfile, stanfordMsCs);
    expect(emptyResult.status).toBe("insufficient_information");
  });

  it("flags explicit methodology notices when converting non-4.0 grading scales", () => {
    const scale10 = normalizeGpaTo4Scale(9.0, "10.0");
    expect(scale10.normalized).toBe(3.6);
    expect(scale10.notice).toContain("10.0");

    const ukClass = normalizeGpaTo4Scale(1, "uk_class");
    expect(ukClass.normalized).toBeNull();
    expect(ukClass.notice).toContain("UK honours");

    const german = normalizeGpaTo4Scale(1.7, "german_5");
    expect(german.normalized).toBeGreaterThan(3.0);
    expect(german.notice).toContain("German");
  });
});
