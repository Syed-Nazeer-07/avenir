import type {
  CurrencyCode,
  DegreeLevel,
  FundingCoverage,
  ProgramRecord,
  StudyFormat,
  VerificationStatus,
} from "@/types/domain";

export interface LandingCountryCard {
  id: string;
  slug: string;
  name: string;
  currency: CurrencyCode;
  heroImage: string;
  overview: string;
  postStudyWorkSummary: string;
  estimatedLivingMinMonthly: number;
  estimatedLivingMaxMonthly: number;
  universityCount: number;
}

export interface LandingTypeaheadEntry {
  key: string;
  title: string;
  subtitle: string;
  href: string;
  tag: string;
  degreeLevel: DegreeLevel | "university";
  searchText: string;
}

export interface LandingProgramRow {
  id: string;
  slug: string;
  name: string;
  degreeLevel: DegreeLevel;
  subject: string;
  studyFormat: StudyFormat;
  durationMonths: number;
  tuitionAnnualAmount: number | null;
  currency: CurrencyCode;
  feeCategory: string;
  ieltsMin: number | null;
  toeflMin: number | null;
  grePolicy: ProgramRecord["grePolicy"];
  applicationDeadline: string | null;
  applicationStatus: "open" | "upcoming" | "rolling" | "closed";
  verificationStatus: VerificationStatus;
  universityName: string;
  universityShortName: string;
  universitySlug: string;
  city: string;
  countryName: string;
}

export interface LandingScholarshipRow {
  id: string;
  name: string;
  provider: string;
  fundingCoverage: FundingCoverage;
  amountSummary: string;
  deadline: string | null;
  sourceUrl: string;
}

export interface FeaturedLandingProgram {
  id: string;
  slug: string;
  name: string;
  universityName: string;
  universityImage: string;
  countryName: string;
  durationMonths: number;
  tuitionAnnualAmount: number | null;
  currency: CurrencyCode;
  verificationStatus: VerificationStatus;
}
