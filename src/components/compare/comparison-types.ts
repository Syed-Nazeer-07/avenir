import type { EnrichedProgram } from "@/lib/db/repositories/catalogue";
import { assessEligibility } from "@/lib/eligibility/engine";
import type { UserProfile } from "@/types/domain";

/** Only the displayed comparison fields and computed eligibility status cross the RSC boundary. */
export function toComparisonItem({ program, university, country }: EnrichedProgram, profile: UserProfile | null) {
  return {
    program: { id: program.id, slug: program.slug, name: program.name, degreeLevel: program.degreeLevel, durationMonths: program.durationMonths, studyFormat: program.studyFormat, tuitionAnnualAmount: program.tuitionAnnualAmount, currency: program.currency, feeCategory: program.feeCategory, applicationDeadline: program.applicationDeadline, applicationStatus: program.applicationStatus, intakeTerms: program.intakeTerms, minGpa4Scale: program.minGpa4Scale, academicRequirementSummary: program.academicRequirementSummary, ieltsMin: program.ieltsMin, toeflMin: program.toeflMin, languagePolicyNotes: program.languagePolicyNotes, grePolicy: program.grePolicy, greNotes: program.greNotes, scholarshipIds: program.scholarshipIds, sourceUrl: program.sourceUrl, sourceOrganization: program.sourceOrganization, lastVerifiedDate: program.lastVerifiedDate, verificationStatus: program.verificationStatus },
    university: { shortName: university.shortName, city: university.city, rankingSummary: university.rankingSummary, estimatedLivingAnnual: university.estimatedLivingAnnual, livingCurrency: university.livingCurrency },
    country: { name: country.name },
    eligibilityStatus: profile ? assessEligibility(profile, program).status : null,
  };
}

export type ComparisonItem = ReturnType<typeof toComparisonItem>;
