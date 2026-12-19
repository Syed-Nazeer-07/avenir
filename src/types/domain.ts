export type VerificationStatus = "verified" | "partial" | "unverified";

export type DegreeLevel = "bachelor" | "master" | "phd";

export type ApplicationStage =
  | "considering"
  | "preparing"
  | "ready_to_apply"
  | "submitted"
  | "under_review"
  | "interview"
  | "offer_received"
  | "rejected"
  | "withdrawn"
  | "enrolled";

export type FundingCoverage = "fully_funded" | "partially_funded" | "tuition_only";

export type MilestoneCategory =
  | "academic_preparation"
  | "standardized_tests"
  | "language_examinations"
  | "university_research"
  | "document_preparation"
  | "scholarship_applications"
  | "university_applications"
  | "interviews"
  | "visa_preparation"
  | "pre_departure_planning";

export type DocumentCategory =
  | "transcript"
  | "sop"
  | "lor"
  | "resume"
  | "exam_score"
  | "application_doc";

export type GradingScale = "4.0" | "10.0" | "100" | "uk_class" | "german_5" | "other";

export type CurrencyCode =
  | "USD"
  | "GBP"
  | "CAD"
  | "EUR"
  | "CHF"
  | "AUD"
  | "SGD"
  | "SEK"
  | "JPY"
  | "INR";

export type StudyFormat = "coursework" | "research" | "hybrid";

export interface SourceProvenance {
  sourceUrl: string;
  sourceOrganization: string;
  lastVerifiedDate: string; // YYYY-MM-DD
  academicYear: string;
  verificationStatus: VerificationStatus;
}

export interface CountryRecord extends SourceProvenance {
  id: string;
  slug: string;
  name: string;
  code: string;
  currency: CurrencyCode;
  region: string;
  heroImage: string;
  overview: string;
  gradingSystemSummary: string;
  postStudyWorkSummary: string;
  officialStudyPortalUrl: string;
  visaGuideUrl: string;
  estimatedLivingMinMonthly: number;
  estimatedLivingMaxMonthly: number;
  livingCostNotes: string;
}

export interface UniversityRecord extends SourceProvenance {
  id: string;
  slug: string;
  countrySlug: string;
  name: string;
  shortName: string;
  city: string;
  latitude: number;
  longitude: number;
  institutionType: "public" | "private_nonprofit";
  foundedYear: number;
  heroImage: string;
  overview: string;
  officialWebsiteUrl: string;
  admissionsPortalUrl: string;
  tuitionScheduleUrl: string;
  estimatedLivingAnnual: number | null;
  livingCurrency: CurrencyCode;
  livingCostNotes: string;
  rankingSummary: string | null;
  rankingMethodologyNote: string | null;
  campusNotes: string;
}

export interface ProgramFieldSources {
  tuition?: string;
  admissions?: string;
  deadlines?: string;
  language?: string;
}

export interface ProgramRecord extends SourceProvenance {
  id: string;
  slug: string;
  universityId: string;
  universitySlug: string;
  countrySlug: string;
  name: string;
  degreeLevel: DegreeLevel;
  subject: string;
  specialization: string;
  department: string;
  durationMonths: number;
  studyFormat: StudyFormat;
  deliveryLanguage: string;
  intakeTerms: string[];
  admissionsCycle: string;
  applicationStatus: "open" | "upcoming" | "rolling" | "closed";
  applicationDeadline: string | null;
  deadlineNotes: string;
  tuitionAnnualAmount: number | null;
  currency: CurrencyCode;
  feeCategory: string;
  tuitionNotes: string;
  applicationFeeAmount: number | null;
  applicationFeeCurrency: CurrencyCode | null;
  minGpa4Scale: number | null;
  academicRequirementSummary: string;
  ieltsMin: number | null;
  toeflMin: number | null;
  languagePolicyNotes: string;
  grePolicy: "required" | "optional" | "not_required" | "program_dependent" | "unverified";
  greMinQuant: number | null;
  greNotes: string;
  scholarshipIds: string[];
  fieldSources?: ProgramFieldSources;
}

export interface ScholarshipRecord extends SourceProvenance {
  id: string;
  slug: string;
  name: string;
  provider: string;
  countrySlug: string;
  universitySlug: string | null;
  fundingCoverage: FundingCoverage;
  amountSummary: string;
  degreeLevels: DegreeLevel[];
  eligibilitySummary: string;
  applicationInstructions: string;
  deadline: string | null;
  deadlineNotes: string;
}

export interface ExchangeRateSnapshot {
  baseCurrency: "USD";
  targetCurrency: CurrencyCode;
  rateFromUsd: number;
  rateDate: string;
  sourceName: string;
}

export interface NotificationPreferences {
  inAppDeadlines: boolean;
  emailDeadlines: boolean;
  leadDays: number;
}

export interface UserProfile {
  userId: string;
  fullName: string;
  email: string;
  role: "student" | "admin";
  educationLevel: string | null;
  academicBackground: string | null;
  gpaValue: number | null;
  gpaScale: GradingScale;
  preferredDegree: DegreeLevel | null;
  fieldOfStudy: string | null;
  targetCountries: string[];
  targetIntake: string | null;
  budgetAmountUsd: number | null;
  greQuant: number | null;
  greVerbal: number | null;
  greAwa: number | null;
  ieltsScore: number | null;
  toeflScore: number | null;
  workExperienceMonths: number | null;
  researchExperienceSummary: string | null;
  onboardingCompleted: boolean;
  notificationPreferences: NotificationPreferences;
}

export interface ShortlistCategory {
  id: string;
  userId: string;
  name: string;
  createdAt: string;
}

export interface ShortlistItem {
  id: string;
  userId: string;
  programId: string;
  categoryId: string | null;
  priority: "high" | "medium" | "low";
  notes: string;
  isFavorite: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ApplicationTask {
  id: string;
  applicationId: string;
  title: string;
  dueDate: string | null;
  completed: boolean;
  sortOrder: number;
}

export interface ApplicationRecord {
  id: string;
  userId: string;
  programId: string;
  stage: ApplicationStage;
  targetIntake: string;
  deadlineOverride: string | null;
  applicationFeePaid: boolean;
  applicationFeeAmount: number | null;
  applicationFeeCurrency: CurrencyCode | null;
  portalUrl: string | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
  tasks: ApplicationTask[];
}

export interface StudentDocument {
  id: string;
  userId: string;
  applicationId: string | null;
  category: DocumentCategory;
  originalFilename: string;
  mimeType: string;
  sizeBytes: number;
  notes: string;
  createdAt: string;
}

export interface RoadmapMilestone {
  id: string;
  userId: string;
  programId: string | null;
  category: MilestoneCategory;
  title: string;
  description: string;
  dueDate: string | null;
  status: "pending" | "in_progress" | "completed";
  isAutoGenerated: boolean;
  createdAt: string;
}

export interface FinancialPlan {
  id: string;
  userId: string;
  programId: string | null;
  title: string;
  currency: CurrencyCode;
  tuitionConfirmed: number;
  tuitionIsConfirmed: boolean;
  programDurationMonths: number;
  accommodationEst: number;
  foodEst: number;
  transportEst: number;
  insuranceEst: number;
  visaEst: number;
  travelEst: number;
  otherEst: number;
  scholarshipOffset: number;
  notes: string;
  updatedAt: string;
}

export interface SavedFilter {
  id: string;
  userId: string;
  name: string;
  queryJson: string;
  createdAt: string;
}

export interface EligibilityCriterionResult {
  criterion: string;
  status: "met" | "partial" | "not_met" | "unknown";
  explanation: string;
}

export interface EligibilityAssessment {
  programId: string;
  status:
    | "meets_minimum"
    | "does_not_meet"
    | "partially_satisfied"
    | "insufficient_information";
  qualitativeGuidance: string;
  criteria: EligibilityCriterionResult[];
  missingProfileFields: string[];
  missingProgramFields: string[];
  scaleNotice: string | null;
}

export interface MatchReasonItem {
  dimension: "requirements" | "financial" | "preference";
  label: string;
  status: "satisfied" | "partially_satisfied" | "not_satisfied" | "insufficient_information";
  detail: string;
}

export interface MatchCompatibilityResult {
  programId: string;
  compatibilityScore: number;
  compatibilityBand:
    | "strong_alignment"
    | "moderate_alignment"
    | "partial_alignment"
    | "insufficient_profile";
  eligibilityStatus: EligibilityAssessment["status"];
  financialCompatibility:
    | "within_budget"
    | "above_budget"
    | "tuition_unverified"
    | "no_budget_set";
  preferenceCompatibility: "aligned" | "partial" | "outside_preferences";
  reasons: MatchReasonItem[];
  eligibility: EligibilityAssessment;
}
