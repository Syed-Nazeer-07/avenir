import { convertCurrency, formatMoney } from "@/lib/currency/converter";
import type { EnrichedProgram } from "@/lib/db/repositories/catalogue";
import { assessEligibility } from "@/lib/eligibility/engine";
import type {
  CurrencyCode,
  ExchangeRateSnapshot,
  MatchCompatibilityResult,
  MatchReasonItem,
  UserProfile,
} from "@/types/domain";

export interface MatchedProgramEntry extends EnrichedProgram {
  match: MatchCompatibilityResult;
}

const STOP_WORDS = new Set([
  "and",
  "the",
  "for",
  "with",
  "with",
  "into",
  "from",
  "bachelor",
  "master",
  "degree",
  "science",
  "studies",
  "engineering",
]);

function extractKeywords(text: string | null): string[] {
  if (!text) return [];
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

function intakeSeasonsMatch(preferredIntake: string, programIntakes: string[]): boolean {
  const pref = preferredIntake.toLowerCase();
  const hay = programIntakes.join(" ").toLowerCase();
  if (hay.includes(pref)) return true;

  const isAutumnGroup =
    pref.includes("fall") || pref.includes("autumn") || pref.includes("sept") || pref.includes("michaelmas");
  if (
    isAutumnGroup &&
    (hay.includes("fall") ||
      hay.includes("autumn") ||
      hay.includes("michaelmas") ||
      hay.includes("september") ||
      hay.includes("winter") ||
      hay.includes("august") ||
      hay.includes("october"))
  ) {
    return true;
  }

  const isSpringGroup = pref.includes("spring") || pref.includes("jan") || pref.includes("feb");
  if (isSpringGroup && (hay.includes("spring") || hay.includes("january") || hay.includes("february") || hay.includes("summer"))) {
    return true;
  }

  return false;
}

/**
 * Evaluates deterministic profile-to-program compatibility using ONLY published
 * program data and verified profile inputs. Scores represent compatibility and
 * preference fit, NEVER probability of admission.
 */
export function evaluateProgramMatch(
  profile: UserProfile | null,
  enriched: EnrichedProgram,
  rates: Record<CurrencyCode, ExchangeRateSnapshot>,
): MatchCompatibilityResult {
  const { program, university, country } = enriched;
  const eligibility = assessEligibility(profile, program);
  const reasons: MatchReasonItem[] = [];

  if (!profile) {
    return {
      programId: program.id,
      compatibilityScore: 0,
      compatibilityBand: "insufficient_profile",
      eligibilityStatus: eligibility.status,
      financialCompatibility: "no_budget_set",
      preferenceCompatibility: "outside_preferences",
      reasons: [
        {
          dimension: "requirements",
          label: "Student profile needed",
          status: "insufficient_information",
          detail: "Complete your academic profile to generate personalized match explanations.",
        },
      ],
      eligibility,
    };
  }

  // 1. Academic & Published Requirement Fit (40 points max)
  let reqPoints = 0;
  for (const c of eligibility.criteria) {
    const mappedStatus: MatchReasonItem["status"] =
      c.status === "met"
        ? "satisfied"
        : c.status === "partial"
          ? "partially_satisfied"
          : c.status === "not_met"
            ? "not_satisfied"
            : "insufficient_information";

    reasons.push({
      dimension: "requirements",
      label: c.criterion,
      status: mappedStatus,
      detail: c.explanation,
    });
  }

  const metCount = eligibility.criteria.filter((c) => c.status === "met").length;
  const partialCount = eligibility.criteria.filter((c) => c.status === "partial").length;
  const notMetCount = eligibility.criteria.filter((c) => c.status === "not_met").length;
  const totalCriteria = Math.max(1, eligibility.criteria.length);

  if (eligibility.status === "does_not_meet") {
    reqPoints = Math.max(0, Math.round(((metCount * 0.5) / totalCriteria) * 20));
  } else {
    reqPoints = Math.round(((metCount + partialCount * 0.55) / totalCriteria) * 40);
  }

  // 2. Financial Compatibility (25 points max)
  let financePoints = 0;
  let financialCompatibility: MatchCompatibilityResult["financialCompatibility"] = "no_budget_set";

  if (profile.budgetAmountUsd === null) {
    financialCompatibility = "no_budget_set";
    financePoints = 8;
    reasons.push({
      dimension: "financial",
      label: "Tuition Budget",
      status: "insufficient_information",
      detail: "Set an annual tuition budget in your profile to evaluate financial compatibility.",
    });
  } else if (program.tuitionAnnualAmount === null) {
    financialCompatibility = "tuition_unverified";
    financePoints = 10;
    reasons.push({
      dimension: "financial",
      label: "Tuition Schedule",
      status: "insufficient_information",
      detail: `Annual tuition not normalized into a fixed figure (${program.feeCategory}); verify directly on the official tuition link.`,
    });
  } else {
    const converted = convertCurrency(program.tuitionAnnualAmount, program.currency, "USD", rates);
    const tuitionUsd = converted?.amount ?? 0;

    if (tuitionUsd <= profile.budgetAmountUsd) {
      financialCompatibility = "within_budget";
      financePoints = 25;
      reasons.push({
        dimension: "financial",
        label: "Tuition Budget Fit",
        status: "satisfied",
        detail: `Published annual tuition (${formatMoney(program.tuitionAnnualAmount, program.currency)}, approx. ${formatMoney(tuitionUsd, "USD")}) is within your ${formatMoney(profile.budgetAmountUsd, "USD")} target budget.`,
      });
    } else if (tuitionUsd <= profile.budgetAmountUsd * 1.15 && program.scholarshipIds.length > 0) {
      financialCompatibility = "above_budget";
      financePoints = 14;
      reasons.push({
        dimension: "financial",
        label: "Tuition Budget Margin",
        status: "partially_satisfied",
        detail: `Estimated ${formatMoney(tuitionUsd, "USD")} exceeds your budget by ~${formatMoney(tuitionUsd - profile.budgetAmountUsd, "USD")}, with ${program.scholarshipIds.length} linked scholarship opportunity(s).`,
      });
    } else {
      financialCompatibility = "above_budget";
      financePoints = 2;
      reasons.push({
        dimension: "financial",
        label: "Tuition Budget Fit",
        status: "not_satisfied",
        detail: `Published annual tuition (~${formatMoney(tuitionUsd, "USD")}) exceeds your recorded ${formatMoney(profile.budgetAmountUsd, "USD")} ceiling by ${formatMoney(tuitionUsd - profile.budgetAmountUsd, "USD")}.`,
      });
    }
  }

  // 3. Preference, Background & Experience Fit (35 points max)
  let prefPoints = 0;
  let prefPositiveSignals = 0;
  let prefMismatchSignals = 0;

  // Degree Level
  if (profile.preferredDegree) {
    if (profile.preferredDegree === program.degreeLevel) {
      prefPoints += 12;
      prefPositiveSignals++;
      reasons.push({
        dimension: "preference",
        label: "Target Degree",
        status: "satisfied",
        detail: `Matches your preferred ${profile.preferredDegree} degree level.`,
      });
    } else {
      prefMismatchSignals++;
      reasons.push({
        dimension: "preference",
        label: "Target Degree",
        status: "not_satisfied",
        detail: `Program is a ${program.degreeLevel} track, while your profile selects ${profile.preferredDegree}.`,
      });
    }
  }

  // Country preference
  if (profile.targetCountries.length > 0) {
    if (profile.targetCountries.includes(country.slug)) {
      prefPoints += 8;
      prefPositiveSignals++;
      reasons.push({
        dimension: "preference",
        label: "Destination Preference",
        status: "satisfied",
        detail: `${country.name} is listed among your target countries.`,
      });
    } else {
      prefPoints += 2;
      reasons.push({
        dimension: "preference",
        label: "Destination Preference",
        status: "partially_satisfied",
        detail: `${country.name} (${university.city}) is outside your saved target country list, included as a cross-border option.`,
      });
    }
  } else {
    prefPoints += 4;
  }

  // Field / Specialization / Background match
  const userFieldKeywords = new Set([
    ...extractKeywords(profile.fieldOfStudy),
    ...extractKeywords(profile.academicBackground),
  ]);
  const programText = `${program.subject} ${program.specialization} ${program.name} ${program.department}`.toLowerCase();
  const matchedKeywords = [...userFieldKeywords].filter((kw) => programText.includes(kw));

  if (userFieldKeywords.size === 0) {
    prefPoints += 4;
    reasons.push({
      dimension: "preference",
      label: "Discipline & Specialization",
      status: "insufficient_information",
      detail: "Add your field of study and academic background for closer topic matching.",
    });
  } else if (
    profile.fieldOfStudy &&
    program.subject.toLowerCase() === profile.fieldOfStudy.trim().toLowerCase()
  ) {
    prefPoints += 10;
    prefPositiveSignals++;
    reasons.push({
      dimension: "preference",
      label: "Discipline Alignment",
      status: "satisfied",
      detail: `Direct discipline alignment in ${program.subject} (${program.specialization}).`,
    });
  } else if (matchedKeywords.length > 0) {
    prefPoints += 8;
    prefPositiveSignals++;
    reasons.push({
      dimension: "preference",
      label: "Specialization Alignment",
      status: "satisfied",
      detail: `Aligns with your background terms (${matchedKeywords.slice(0, 3).join(", ")}) in ${program.specialization}.`,
    });
  } else {
    prefMismatchSignals++;
    reasons.push({
      dimension: "preference",
      label: "Specialization Alignment",
      status: "not_satisfied",
      detail: `Focuses on ${program.subject} — ${program.specialization}, which differs from your recorded field (${profile.fieldOfStudy ?? "general"}).`,
    });
  }

  // Research / Work Experience & Intake Fit (5 points)
  if (
    (program.studyFormat === "research" || program.degreeLevel === "phd") &&
    profile.researchExperienceSummary &&
    profile.researchExperienceSummary.trim().length >= 10
  ) {
    prefPoints += 3;
    prefPositiveSignals++;
    reasons.push({
      dimension: "preference",
      label: "Research Background",
      status: "satisfied",
      detail: `Your recorded research experience supports a ${program.studyFormat} / ${program.degreeLevel} track.`,
    });
  } else if (
    program.studyFormat === "coursework" &&
    (profile.workExperienceMonths ?? 0) >= 6
  ) {
    prefPoints += 3;
    prefPositiveSignals++;
    reasons.push({
      dimension: "preference",
      label: "Work Experience",
      status: "satisfied",
      detail: `${profile.workExperienceMonths} months of recorded work/internship experience complements an applied ${program.studyFormat} curriculum.`,
    });
  } else {
    prefPoints += 1;
  }

  if (profile.targetIntake) {
    if (intakeSeasonsMatch(profile.targetIntake, program.intakeTerms)) {
      prefPoints += 2;
    } else {
      reasons.push({
        dimension: "preference",
        label: "Intake Timing",
        status: "partially_satisfied",
        detail: `Published intakes (${program.intakeTerms.join(", ")}) differ from your target (${profile.targetIntake}).`,
      });
    }
  } else {
    prefPoints += 1;
  }

  const compatibilityScore = Math.min(100, Math.max(0, reqPoints + financePoints + prefPoints));

  let preferenceCompatibility: MatchCompatibilityResult["preferenceCompatibility"] = "partial";
  if (prefPositiveSignals >= 2 && prefMismatchSignals === 0) {
    preferenceCompatibility = "aligned";
  } else if (prefMismatchSignals >= 2) {
    preferenceCompatibility = "outside_preferences";
  }

  let compatibilityBand: MatchCompatibilityResult["compatibilityBand"] = "partial_alignment";
  if (
    eligibility.status === "insufficient_information" &&
    profile.gpaValue === null &&
    !profile.preferredDegree &&
    profile.budgetAmountUsd === null
  ) {
    compatibilityBand = "insufficient_profile";
  } else if (compatibilityScore >= 72 && notMetCount === 0) {
    compatibilityBand = "strong_alignment";
  } else if (compatibilityScore >= 48) {
    compatibilityBand = "moderate_alignment";
  }

  return {
    programId: program.id,
    compatibilityScore,
    compatibilityBand,
    eligibilityStatus: eligibility.status,
    financialCompatibility,
    preferenceCompatibility,
    reasons,
    eligibility,
  };
}

export function computeProgramMatches(
  profile: UserProfile | null,
  programs: EnrichedProgram[],
  rates: Record<CurrencyCode, ExchangeRateSnapshot>,
): MatchedProgramEntry[] {
  const results = programs.map((enriched) => ({
    ...enriched,
    match: evaluateProgramMatch(profile, enriched, rates),
  }));

  results.sort((a, b) => {
    // Rank strong alignment & satisfied requirements first, never rank does_not_meet above meets
    if (b.match.compatibilityScore !== a.match.compatibilityScore) {
      return b.match.compatibilityScore - a.match.compatibilityScore;
    }
    return a.university.name.localeCompare(b.university.name);
  });

  return results;
}
