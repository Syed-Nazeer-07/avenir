import type {
  EligibilityAssessment,
  EligibilityCriterionResult,
  GradingScale,
  ProgramRecord,
  UserProfile,
} from "@/types/domain";

/**
 * Converts a user's reported GPA to a conservative 4.0-scale estimate only when
 * the scale has a clear arithmetic mapping, returning an explicit methodology
 * notice whenever cross-system comparison is involved.
 */
export function normalizeGpaTo4Scale(
  value: number | null,
  scale: GradingScale,
): { normalized: number | null; notice: string | null } {
  if (value === null || Number.isNaN(value)) {
    return { normalized: null, notice: null };
  }

  switch (scale) {
    case "4.0":
      return {
        normalized: Number(Math.min(4.0, Math.max(0, value)).toFixed(2)),
        notice: null,
      };
    case "10.0":
      return {
        normalized: Number(Math.min(4.0, Math.max(0, (value / 10) * 4)).toFixed(2)),
        notice:
          "Converted from a 10.0 grading scale proportionally as an orientation estimate only; official admissions offices apply institutional conversion tables.",
      };
    case "100":
      return {
        normalized: Number(Math.min(4.0, Math.max(0, (value / 100) * 4)).toFixed(2)),
        notice:
          "Converted from a 100-point percentage scale as an orientation estimate only; international credential evaluators account for institutional grading distributions.",
      };
    case "german_5": {
      // German 1.0 (highest) to 4.0 (lowest pass) -> modified Bavarian-style linear orientation
      const clamped = Math.min(5.0, Math.max(1.0, value));
      const approx = clamped > 4.0 ? 1.5 : Number((4.0 - ((clamped - 1.0) / 3.0) * 2.0).toFixed(2));
      return {
        normalized: approx,
        notice:
          "German grades (1.0 best – 4.0 pass) are non-linearly inverted against US 4.0 scales; treat this conversion strictly as indicative and verify institution-specific thresholds.",
      };
    }
    case "uk_class":
      return {
        normalized: null,
        notice:
          "UK honours classifications (First, 2:1, 2:2) cannot be reliably reduced to a single US 4.0 GPA number; consult the target university's country-specific equivalency table.",
      };
    default:
      return {
        normalized: null,
        notice:
          "Reported grading scale requires manual institutional equivalency review; cannot be automatically compared against a 4.0 threshold.",
      };
  }
}

export function assessEligibility(
  profile: UserProfile | null,
  program: ProgramRecord,
): EligibilityAssessment {
  const criteria: EligibilityCriterionResult[] = [];
  const missingProfileFields: string[] = [];
  const missingProgramFields: string[] = [];

  if (!profile) {
    return {
      programId: program.id,
      status: "insufficient_information",
      qualitativeGuidance:
        "Complete your academic profile to compare your credentials against verified admissions requirements.",
      criteria: [
        {
          criterion: "Student Profile",
          status: "unknown",
          explanation: "No academic profile found. Sign in and record your GPA, degree background, and test scores.",
        },
      ],
      missingProfileFields: ["GPA", "Degree level background", "English proficiency scores"],
      missingProgramFields: [],
      scaleNotice: null,
    };
  }

  // 1. Academic Grade Evaluation
  const { normalized: userGpa4, notice: scaleNotice } = normalizeGpaTo4Scale(
    profile.gpaValue,
    profile.gpaScale,
  );

  if (program.minGpa4Scale === null) {
    missingProgramFields.push("Published numeric GPA cutoff (holistic review)");
    criteria.push({
      criterion: "Academic Standing",
      status: "unknown",
      explanation: `${program.academicRequirementSummary} No fixed 4.0 GPA minimum is published by this program.`,
    });
  } else if (profile.gpaValue === null) {
    missingProfileFields.push("GPA / Academic Grade");
    criteria.push({
      criterion: "Academic Standing",
      status: "unknown",
      explanation: `Program references a minimum ~${program.minGpa4Scale.toFixed(2)}/4.0 equivalent. Add your GPA to evaluate.`,
    });
  } else if (userGpa4 === null) {
    criteria.push({
      criterion: "Academic Standing",
      status: "unknown",
      explanation: `Your grading scale (${profile.gpaScale}) requires direct equivalency lookup on the university's country entry-requirements page against ${program.minGpa4Scale.toFixed(2)}/4.0.`,
    });
  } else if (userGpa4 >= program.minGpa4Scale) {
    criteria.push({
      criterion: "Academic Standing",
      status: "met",
      explanation: `Estimated 4.0 equivalent (${userGpa4.toFixed(2)}) meets or exceeds the published reference (${program.minGpa4Scale.toFixed(2)}/4.0).`,
    });
  } else if (program.minGpa4Scale - userGpa4 <= 0.15) {
    criteria.push({
      criterion: "Academic Standing",
      status: "partial",
      explanation: `Estimated 4.0 equivalent (${userGpa4.toFixed(2)}) is slightly below the reference (${program.minGpa4Scale.toFixed(2)}/4.0); verify whether holistic review or final-year weighting applies.`,
    });
  } else {
    criteria.push({
      criterion: "Academic Standing",
      status: "not_met",
      explanation: `Estimated 4.0 equivalent (${userGpa4.toFixed(2)}) falls below the published minimum (${program.minGpa4Scale.toFixed(2)}/4.0).`,
    });
  }

  // 2. English Language Proficiency
  const hasLanguageRequirement = program.ieltsMin !== null || program.toeflMin !== null;
  if (!hasLanguageRequirement) {
    if (program.verificationStatus === "verified") {
      criteria.push({
        criterion: "English Proficiency",
        status: "unknown",
        explanation: program.languagePolicyNotes || "Program evaluates language proficiency via prior degree instruction or case-by-case review.",
      });
    } else {
      missingProgramFields.push("Published IELTS / TOEFL minimum score");
      criteria.push({
        criterion: "English Proficiency",
        status: "unknown",
        explanation: program.languagePolicyNotes || "Exact IELTS/TOEFL cutoffs are not verified in this record; consult the official source.",
      });
    }
  } else {
    const hasIelts = profile.ieltsScore !== null;
    const hasToefl = profile.toeflScore !== null;
    if (!hasIelts && !hasToefl) {
      missingProfileFields.push("IELTS or TOEFL score");
      criteria.push({
        criterion: "English Proficiency",
        status: "unknown",
        explanation: `Requires ${program.ieltsMin ? `IELTS ${program.ieltsMin}` : ""}${program.ieltsMin && program.toeflMin ? " or " : ""}${program.toeflMin ? `TOEFL iBT ${program.toeflMin}` : ""} unless eligible for an instructional-language waiver.`,
      });
    } else {
      const meetsIelts = hasIelts && program.ieltsMin !== null && profile.ieltsScore! >= program.ieltsMin;
      const meetsToefl = hasToefl && program.toeflMin !== null && profile.toeflScore! >= program.toeflMin;
      if (meetsIelts || meetsToefl) {
        criteria.push({
          criterion: "English Proficiency",
          status: "met",
          explanation: meetsIelts
            ? `Your IELTS (${profile.ieltsScore}) meets the published minimum (${program.ieltsMin}).`
            : `Your TOEFL iBT (${profile.toeflScore}) meets the published minimum (${program.toeflMin}).`,
        });
      } else {
        criteria.push({
          criterion: "English Proficiency",
          status: "not_met",
          explanation: `Reported score (${hasIelts ? `IELTS ${profile.ieltsScore}` : `TOEFL ${profile.toeflScore}`}) is below the published cutoff (${program.ieltsMin ? `IELTS ${program.ieltsMin}` : ""}${program.ieltsMin && program.toeflMin ? " / " : ""}${program.toeflMin ? `TOEFL ${program.toeflMin}` : ""}).`,
        });
      }
    }
  }

  // 3. GRE / Standardized Test Requirement
  if (program.grePolicy === "not_required") {
    criteria.push({
      criterion: "GRE / GMAT",
      status: "met",
      explanation: program.greNotes || "Not required for this program.",
    });
  } else if (program.grePolicy === "optional" || program.grePolicy === "program_dependent") {
    criteria.push({
      criterion: "GRE / GMAT",
      status: profile.greQuant !== null ? "met" : "partial",
      explanation:
        profile.greQuant !== null
          ? `GRE Quant ${profile.greQuant} recorded. ${program.greNotes}`
          : program.greNotes,
    });
  } else if (program.grePolicy === "required") {
    if (profile.greQuant === null) {
      missingProfileFields.push("GRE Quant score");
      criteria.push({
        criterion: "GRE / GMAT",
        status: "unknown",
        explanation: `GRE is required for applicable applicants. ${program.greNotes}`,
      });
    } else if (program.greMinQuant !== null && profile.greQuant < program.greMinQuant) {
      criteria.push({
        criterion: "GRE / GMAT",
        status: "not_met",
        explanation: `GRE Quant (${profile.greQuant}) is below the published reference (${program.greMinQuant}).`,
      });
    } else {
      criteria.push({
        criterion: "GRE / GMAT",
        status: "met",
        explanation: `GRE score recorded (Quant ${profile.greQuant}). ${program.greNotes}`,
      });
    }
  } else {
    missingProgramFields.push("GRE / GMAT policy");
    criteria.push({
      criterion: "GRE / GMAT",
      status: "unknown",
      explanation: "GRE policy unverified for this cohort — check official department admissions page.",
    });
  }

  // 4. Degree Progression Fit
  if (!profile.educationLevel) {
    missingProfileFields.push("Current education level");
  } else {
    const level = profile.educationLevel.toLowerCase();
    const mismatchBachelorApplyingPhd =
      program.degreeLevel === "phd" && level.includes("high school");
    const mismatchHighSchoolApplyingMaster =
      program.degreeLevel === "master" && level.includes("high school");

    if (mismatchBachelorApplyingPhd || mismatchHighSchoolApplyingMaster) {
      criteria.push({
        criterion: "Degree Prerequisite",
        status: "not_met",
        explanation: `Current education level (${profile.educationLevel}) normally does not satisfy direct entry into a ${program.degreeLevel} program.`,
      });
    } else {
      criteria.push({
        criterion: "Degree Prerequisite",
        status: "met",
        explanation: `Reported academic level (${profile.educationLevel}) aligns with ${program.degreeLevel} entry pathways, subject to prerequisite coursework.`,
      });
    }
  }

  // Aggregate status strictly without fabricating probabilities
  const hasNotMet = criteria.some((c) => c.status === "not_met");
  const hasMet = criteria.some((c) => c.status === "met");
  const hasUnknown = criteria.some((c) => c.status === "unknown");
  const hasPartial = criteria.some((c) => c.status === "partial");
  const hasAnyUserCredential =
    profile.gpaValue !== null ||
    profile.ieltsScore !== null ||
    profile.toeflScore !== null ||
    Boolean(profile.educationLevel);

  let status: EligibilityAssessment["status"];
  let qualitativeGuidance: string;

  if (hasNotMet) {
    status = "does_not_meet";
    qualitativeGuidance =
      "One or more published minimum thresholds are not currently satisfied based on your recorded profile. Review the specific criterion below or verify waiver policies on the official portal.";
  } else if (!hasAnyUserCredential || (!hasMet && hasUnknown)) {
    status = "insufficient_information";
    qualitativeGuidance =
      "Too few verifiable criteria are available to confirm eligibility. Add missing profile details or consult the official program page directly.";
  } else if (hasUnknown || hasPartial || missingProfileFields.length > 0 || missingProgramFields.length > 0) {
    status = "partially_satisfied";
    qualitativeGuidance =
      "Recorded credentials align with checked requirements, while remaining items are either missing from your profile or evaluated holistically without fixed numeric cutoffs.";
  } else {
    status = "meets_minimum";
    qualitativeGuidance =
      "Your profile meets every published minimum threshold listed for this program. Meeting minimums is a baseline for review and does not guarantee an offer of admission.";
  }

  return {
    programId: program.id,
    status,
    qualitativeGuidance,
    criteria,
    missingProfileFields,
    missingProgramFields,
    scaleNotice,
  };
}
