import { randomUUID } from "node:crypto";
import { hashPassword } from "@/lib/auth/password";
import {
  getDbClient,
  parseJsonArray,
  parseJsonObject,
  toBool,
  toNullableNumber,
} from "@/lib/db/adapter";
import { ensureSeeded } from "@/lib/db/seed";
import type {
  DegreeLevel,
  GradingScale,
  NotificationPreferences,
  UserProfile,
} from "@/types/domain";

export interface DbUserRow {
  id: string;
  email: string;
  password_hash: string | null;
  full_name: string;
  role: "student" | "admin";
}

const DEFAULT_NOTIFICATION_PREFS: NotificationPreferences = {
  inAppDeadlines: true,
  emailDeadlines: false,
  leadDays: 14,
};

export async function findUserByEmail(email: string): Promise<DbUserRow | null> {
  await ensureSeeded();
  const db = getDbClient();
  return db.queryOne<DbUserRow>(
    "SELECT id, email, password_hash, full_name, role FROM users WHERE email = $1",
    [email.toLowerCase()],
  );
}

export async function findUserById(userId: string): Promise<DbUserRow | null> {
  await ensureSeeded();
  const db = getDbClient();
  return db.queryOne<DbUserRow>(
    "SELECT id, email, password_hash, full_name, role FROM users WHERE id = $1",
    [userId],
  );
}

export async function createUserAccount(params: {
  email: string;
  password: string;
  fullName: string;
  role?: "student" | "admin";
}): Promise<DbUserRow> {
  await ensureSeeded();
  const db = getDbClient();
  const id = randomUUID();
  const normalizedEmail = params.email.toLowerCase().trim();
  const passwordHash = hashPassword(params.password);
  const role = params.role ?? "student";
  const trimmedName = params.fullName.trim();

  await db.transaction(async (tx) => {
    await tx.execute(
      "INSERT INTO users (id, email, password_hash, full_name, role) VALUES ($1, $2, $3, $4, $5)",
      [id, normalizedEmail, passwordHash, trimmedName, role],
    );
    await tx.execute(
      "INSERT INTO profiles (user_id, onboarding_completed) VALUES ($1, $2)",
      [id, false],
    );
  });

  return {
    id,
    email: normalizedEmail,
    password_hash: passwordHash,
    full_name: trimmedName,
    role,
  };
}

export class ExternalAccountConflictError extends Error {
  constructor() {
    super("This email belongs to an existing account. Sign in with your password and connect Google in Profile & Settings.");
    this.name = "ExternalAccountConflictError";
  }
}

export async function hasExternalSignIn(userId: string): Promise<boolean> {
  await ensureSeeded();
  const db = getDbClient();
  const user = await findUserById(userId);
  if (!user) return false;
  if (user.password_hash === null) return true;
  return Boolean(await db.queryOne(
    "SELECT identity_id FROM external_auth_identities WHERE user_id = $1 LIMIT 1",
    [userId],
  ));
}

/** Call only with a stable, authenticated provider identity and verified email. */
export async function ensureLocalUserForExternalAuth(params: {
  id: string;
  email: string;
  fullName: string;
  role?: "student" | "admin";
  linkToUserId?: string;
}): Promise<DbUserRow> {
  await ensureSeeded();
  const db = getDbClient();
  const normalizedEmail = params.email.toLowerCase().trim();
  return db.transaction(async (tx) => {
    const linked = await tx.queryOne<DbUserRow>(
      `SELECT u.id, u.email, u.password_hash, u.full_name, u.role
       FROM external_auth_identities e JOIN users u ON u.id = e.user_id
       WHERE e.identity_id = $1`, [params.id],
    );
    const existingById = linked ?? await tx.queryOne<DbUserRow>(
      "SELECT id, email, password_hash, full_name, role FROM users WHERE id = $1",
      [params.id],
    );
    if (existingById) {
      if (params.linkToUserId && existingById.id !== params.linkToUserId) {
        throw new ExternalAccountConflictError();
      }
      return existingById;
    }

    const existingByEmail = await tx.queryOne<DbUserRow>(
      "SELECT id, email, password_hash, full_name, role FROM users WHERE email = $1",
      [normalizedEmail],
    );
    if (params.linkToUserId) {
      if (!existingByEmail || existingByEmail.id !== params.linkToUserId) {
        throw new ExternalAccountConflictError();
      }
      await tx.execute(
        "INSERT INTO external_auth_identities (identity_id, user_id) VALUES ($1, $2) ON CONFLICT (identity_id) DO NOTHING",
        [params.id, existingByEmail.id],
      );
      const binding = await tx.queryOne<{ user_id: string }>(
        "SELECT user_id FROM external_auth_identities WHERE identity_id = $1", [params.id],
      );
      if (binding?.user_id !== existingByEmail.id) throw new ExternalAccountConflictError();
      return existingByEmail;
    }

    // Email alone is not proof that a password account belongs to this identity.
    if (existingByEmail) throw new ExternalAccountConflictError();

    const fullName = params.fullName.trim() || "Student";
    const role = params.role ?? "student";
    const inserted = await tx.execute(
      "INSERT INTO users (id, email, password_hash, full_name, role) VALUES ($1, $2, NULL, $3, $4) ON CONFLICT DO NOTHING",
      [params.id, normalizedEmail, fullName, role],
    );
    if (!inserted.rowCount) {
      const concurrent = await tx.queryOne<DbUserRow>(
        "SELECT id, email, password_hash, full_name, role FROM users WHERE id = $1",
        [params.id],
      );
      if (!concurrent) throw new ExternalAccountConflictError();
      return concurrent;
    }
    await tx.execute(
      "INSERT INTO profiles (user_id, onboarding_completed) VALUES ($1, $2) ON CONFLICT (user_id) DO NOTHING",
      [params.id, false],
    );
    return { id: params.id, email: normalizedEmail, password_hash: null, full_name: fullName, role };
  });
}

export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  await ensureSeeded();
  const db = getDbClient();
  const row = await db.queryOne<Record<string, unknown>>(
    `SELECT u.id, u.email, u.full_name, u.role, p.*
     FROM users u
     LEFT JOIN profiles p ON p.user_id = u.id
     WHERE u.id = $1`,
    [userId],
  );

  if (!row) return null;

  const notifRaw = parseJsonObject(row.notification_preferences, {
    ...DEFAULT_NOTIFICATION_PREFS,
  });

  return {
    userId: String(row.id),
    fullName: String(row.full_name),
    email: String(row.email),
    role: row.role as "student" | "admin",
    educationLevel: row.education_level ? String(row.education_level) : null,
    academicBackground: row.academic_background ? String(row.academic_background) : null,
    gpaValue: toNullableNumber(row.gpa_value),
    gpaScale: (row.gpa_scale ? String(row.gpa_scale) : "4.0") as GradingScale,
    preferredDegree: row.preferred_degree ? (String(row.preferred_degree) as DegreeLevel) : null,
    fieldOfStudy: row.field_of_study ? String(row.field_of_study) : null,
    targetCountries: parseJsonArray<string>(row.target_countries),
    targetIntake: row.target_intake ? String(row.target_intake) : null,
    budgetAmountUsd: toNullableNumber(row.budget_amount_usd),
    greQuant: toNullableNumber(row.gre_quant),
    greVerbal: toNullableNumber(row.gre_verbal),
    greAwa: toNullableNumber(row.gre_awa),
    ieltsScore: toNullableNumber(row.ielts_score),
    toeflScore: toNullableNumber(row.toefl_score),
    workExperienceMonths: toNullableNumber(row.work_experience_months),
    researchExperienceSummary: row.research_experience_summary
      ? String(row.research_experience_summary)
      : null,
    onboardingCompleted: toBool(row.onboarding_completed),
    notificationPreferences: {
      inAppDeadlines: Boolean(notifRaw.inAppDeadlines ?? true),
      emailDeadlines: Boolean(notifRaw.emailDeadlines ?? false),
      leadDays: Number(notifRaw.leadDays ?? 14),
    },
  };
}

export async function updateUserProfile(
  userId: string,
  patch: Partial<{
    fullName: string;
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
  }>,
): Promise<UserProfile | null> {
  await ensureSeeded();
  const db = getDbClient();

  await db.execute(
    "INSERT INTO profiles (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING",
    [userId],
  );

  if (patch.fullName !== undefined) {
    await db.execute(
      "UPDATE users SET full_name = $1, updated_at = $2 WHERE id = $3",
      [patch.fullName, new Date().toISOString(), userId],
    );
  }

  const current = await getUserProfile(userId);
  if (!current) return null;

  const next = {
    educationLevel:
      patch.educationLevel !== undefined ? patch.educationLevel : current.educationLevel,
    academicBackground:
      patch.academicBackground !== undefined
        ? patch.academicBackground
        : current.academicBackground,
    gpaValue: patch.gpaValue !== undefined ? patch.gpaValue : current.gpaValue,
    gpaScale: patch.gpaScale !== undefined ? patch.gpaScale : current.gpaScale,
    preferredDegree:
      patch.preferredDegree !== undefined ? patch.preferredDegree : current.preferredDegree,
    fieldOfStudy:
      patch.fieldOfStudy !== undefined ? patch.fieldOfStudy : current.fieldOfStudy,
    targetCountries:
      patch.targetCountries !== undefined ? patch.targetCountries : current.targetCountries,
    targetIntake:
      patch.targetIntake !== undefined ? patch.targetIntake : current.targetIntake,
    budgetAmountUsd:
      patch.budgetAmountUsd !== undefined ? patch.budgetAmountUsd : current.budgetAmountUsd,
    greQuant: patch.greQuant !== undefined ? patch.greQuant : current.greQuant,
    greVerbal: patch.greVerbal !== undefined ? patch.greVerbal : current.greVerbal,
    greAwa: patch.greAwa !== undefined ? patch.greAwa : current.greAwa,
    ieltsScore: patch.ieltsScore !== undefined ? patch.ieltsScore : current.ieltsScore,
    toeflScore: patch.toeflScore !== undefined ? patch.toeflScore : current.toeflScore,
    workExperienceMonths:
      patch.workExperienceMonths !== undefined
        ? patch.workExperienceMonths
        : current.workExperienceMonths,
    researchExperienceSummary:
      patch.researchExperienceSummary !== undefined
        ? patch.researchExperienceSummary
        : current.researchExperienceSummary,
    onboardingCompleted:
      patch.onboardingCompleted !== undefined
        ? patch.onboardingCompleted
        : current.onboardingCompleted,
    notificationPreferences:
      patch.notificationPreferences !== undefined
        ? patch.notificationPreferences
        : current.notificationPreferences,
  };

  await db.execute(
    `UPDATE profiles SET
      education_level = $1,
      academic_background = $2,
      gpa_value = $3,
      gpa_scale = $4,
      preferred_degree = $5,
      field_of_study = $6,
      target_countries = $7,
      target_intake = $8,
      budget_amount_usd = $9,
      gre_quant = $10,
      gre_verbal = $11,
      gre_awa = $12,
      ielts_score = $13,
      toefl_score = $14,
      work_experience_months = $15,
      research_experience_summary = $16,
      notification_preferences = $17,
      onboarding_completed = $18,
      updated_at = $19
    WHERE user_id = $20`,
    [
      next.educationLevel,
      next.academicBackground,
      next.gpaValue,
      next.gpaScale,
      next.preferredDegree,
      next.fieldOfStudy,
      JSON.stringify(next.targetCountries),
      next.targetIntake,
      next.budgetAmountUsd,
      next.greQuant,
      next.greVerbal,
      next.greAwa,
      next.ieltsScore,
      next.toeflScore,
      next.workExperienceMonths,
      next.researchExperienceSummary,
      JSON.stringify(next.notificationPreferences),
      next.onboardingCompleted,
      new Date().toISOString(),
      userId,
    ],
  );

  return getUserProfile(userId);
}

export function computeProfileCompletion(profile: UserProfile | null): {
  percent: number;
  completedCount: number;
  totalCount: number;
  missingLabels: string[];
} {
  if (!profile) {
    return {
      percent: 0,
      completedCount: 0,
      totalCount: 9,
      missingLabels: [
        "Education level",
        "Academic background",
        "GPA",
        "Preferred degree",
        "Field of study",
        "Target countries",
        "Target intake",
        "Annual budget",
        "English test (IELTS/TOEFL)",
      ],
    };
  }

  const checks: [string, boolean][] = [
    ["Education level", Boolean(profile.educationLevel)],
    ["Academic background", Boolean(profile.academicBackground)],
    ["GPA", profile.gpaValue !== null],
    ["Preferred degree", Boolean(profile.preferredDegree)],
    ["Field of study", Boolean(profile.fieldOfStudy)],
    ["Target countries", profile.targetCountries.length > 0],
    ["Target intake", Boolean(profile.targetIntake)],
    ["Annual budget", profile.budgetAmountUsd !== null],
    ["English test (IELTS/TOEFL)", profile.ieltsScore !== null || profile.toeflScore !== null],
  ];

  const completedCount = checks.filter(([, ok]) => ok).length;
  const missingLabels = checks.filter(([, ok]) => !ok).map(([label]) => label);
  return {
    percent: Math.round((completedCount / checks.length) * 100),
    completedCount,
    totalCount: checks.length,
    missingLabels,
  };
}
