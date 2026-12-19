import { z } from "zod";

export const currencyEnum = z.enum([
  "USD",
  "GBP",
  "CAD",
  "EUR",
  "CHF",
  "AUD",
  "SGD",
  "SEK",
  "JPY",
  "INR",
]);

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(100),
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password is too long"),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

export const resetRequestSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
});

export const resetConfirmSchema = z.object({
  token: z.string().min(16, "Invalid reset token"),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
});

export const notificationPreferencesSchema = z.object({
  inAppDeadlines: z.boolean(),
  emailDeadlines: z.boolean(),
  leadDays: z.number().int().min(1).max(90),
});

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  educationLevel: z.string().trim().max(100).nullable().optional(),
  academicBackground: z.string().trim().max(500).nullable().optional(),
  gpaValue: z.number().min(0).max(100).nullable().optional(),
  gpaScale: z.enum(["4.0", "10.0", "100", "uk_class", "german_5", "other"]).optional(),
  preferredDegree: z.enum(["bachelor", "master", "phd"]).nullable().optional(),
  fieldOfStudy: z.string().trim().max(120).nullable().optional(),
  targetCountries: z.array(z.string().trim()).max(12).optional(),
  targetIntake: z.string().trim().max(60).nullable().optional(),
  budgetAmountUsd: z.number().min(0).max(500_000).nullable().optional(),
  greQuant: z.number().int().min(130).max(170).nullable().optional(),
  greVerbal: z.number().int().min(130).max(170).nullable().optional(),
  greAwa: z.number().min(0).max(6).nullable().optional(),
  ieltsScore: z.number().min(0).max(9).nullable().optional(),
  toeflScore: z.number().int().min(0).max(120).nullable().optional(),
  workExperienceMonths: z.number().int().min(0).max(600).nullable().optional(),
  researchExperienceSummary: z.string().trim().max(1000).nullable().optional(),
  onboardingCompleted: z.boolean().optional(),
  notificationPreferences: notificationPreferencesSchema.optional(),
});

export const shortlistCreateSchema = z.object({
  programId: z.string().min(1),
  categoryId: z.string().nullable().optional(),
  priority: z.enum(["high", "medium", "low"]).default("medium"),
  notes: z.string().max(2000).default(""),
  isFavorite: z.boolean().default(false),
});

export const shortlistPatchSchema = z.object({
  categoryId: z.string().nullable().optional(),
  priority: z.enum(["high", "medium", "low"]).optional(),
  notes: z.string().max(2000).optional(),
  isFavorite: z.boolean().optional(),
});

export const applicationStageEnum = z.enum([
  "considering",
  "preparing",
  "ready_to_apply",
  "submitted",
  "under_review",
  "interview",
  "offer_received",
  "rejected",
  "withdrawn",
  "enrolled",
]);

export const applicationCreateSchema = z.object({
  programId: z.string().min(1),
  stage: applicationStageEnum.default("considering"),
  targetIntake: z.string().trim().min(2).max(60).default("Fall 2027"),
  deadlineOverride: z.string().trim().max(20).nullable().optional(),
  portalUrl: z.string().trim().max(300).nullable().optional(),
  notes: z.string().max(4000).default(""),
});

export const applicationPatchSchema = z.object({
  stage: applicationStageEnum.optional(),
  targetIntake: z.string().trim().min(2).max(60).optional(),
  deadlineOverride: z.string().trim().max(20).nullable().optional(),
  applicationFeePaid: z.boolean().optional(),
  applicationFeeAmount: z.number().min(0).max(10000).nullable().optional(),
  portalUrl: z.string().trim().max(300).nullable().optional(),
  notes: z.string().max(4000).optional(),
});

export const applicationTaskCreateSchema = z.object({
  title: z.string().trim().min(1, "Task title is required").max(200),
  dueDate: z.string().trim().max(20).nullable().optional(),
});

export const applicationTaskPatchSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  dueDate: z.string().trim().max(20).nullable().optional(),
  completed: z.boolean().optional(),
});

export const financialPlanSaveSchema = z.object({
  id: z.string().optional(),
  programId: z.string().nullable().optional(),
  title: z.string().trim().min(2, "Plan title is required").max(120),
  currency: currencyEnum,
  tuitionConfirmed: z.number().min(0).max(500_000),
  tuitionIsConfirmed: z.boolean(),
  programDurationMonths: z.number().int().min(6).max(84).default(12),
  accommodationEst: z.number().min(0).max(200_000),
  foodEst: z.number().min(0).max(100_000),
  transportEst: z.number().min(0).max(50_000),
  insuranceEst: z.number().min(0).max(50_000),
  visaEst: z.number().min(0).max(50_000),
  travelEst: z.number().min(0).max(50_000),
  otherEst: z.number().min(0).max(100_000),
  scholarshipOffset: z.number().min(0).max(500_000).default(0),
  notes: z.string().max(2000).default(""),
});

export const milestoneCreateSchema = z.object({
  programId: z.string().nullable().optional(),
  category: z.enum([
    "academic_preparation",
    "standardized_tests",
    "language_examinations",
    "university_research",
    "document_preparation",
    "scholarship_applications",
    "university_applications",
    "interviews",
    "visa_preparation",
    "pre_departure_planning",
  ]),
  title: z.string().trim().min(2).max(200),
  description: z.string().max(1000).default(""),
  dueDate: z.string().trim().max(20).nullable().optional(),
  status: z.enum(["pending", "in_progress", "completed"]).default("pending"),
});

export const milestonePatchSchema = z.object({
  title: z.string().trim().min(2).max(200).optional(),
  description: z.string().max(1000).optional(),
  dueDate: z.string().trim().max(20).nullable().optional(),
  status: z.enum(["pending", "in_progress", "completed"]).optional(),
});
