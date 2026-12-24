import { randomUUID } from "node:crypto";
import {
  getDbClient,
  toBool,
  toIsoDate,
  toIsoTimestamp,
  toNullableNumber,
  toNumber,
} from "@/lib/db/adapter";
import {
  getAllCountries,
  getAllScholarships,
  getProgramsByIds,
} from "@/lib/db/repositories/catalogue";
import { getUserProfile } from "@/lib/db/repositories/users";
import { ensureSeeded } from "@/lib/db/seed";
import { DATABASE_DOCUMENT_COUNT, DATABASE_DOCUMENT_QUOTA, DATABASE_TOTAL_COUNT, DATABASE_TOTAL_QUOTA, DocumentQuotaError, HOSTED_DOCUMENT_BYTES } from "@/lib/storage/policy";
import { generateRoadmapMilestones } from "@/lib/roadmap/generator";
import type {
  ApplicationRecord,
  ApplicationStage,
  ApplicationTask,
  CurrencyCode,
  DocumentCategory,
  FinancialPlan,
  MilestoneCategory,
  RoadmapMilestone,
  SavedFilter,
  ShortlistCategory,
  ShortlistItem,
  StudentDocument,
} from "@/types/domain";

// ---------------------------------------------------------------------------
// Shortlist & Categories
// ---------------------------------------------------------------------------

export async function listShortlistCategories(userId: string): Promise<ShortlistCategory[]> {
  await ensureSeeded();
  const db = getDbClient();
  const rows = await db.query<Record<string, unknown>>(
    "SELECT * FROM shortlist_categories WHERE user_id = $1 ORDER BY name ASC",
    [userId],
  );
  return rows.map((r) => ({
    id: String(r.id),
    userId: String(r.user_id),
    name: String(r.name),
    createdAt: toIsoTimestamp(r.created_at),
  }));
}

export async function createShortlistCategory(
  userId: string,
  name: string,
): Promise<ShortlistCategory> {
  await ensureSeeded();
  const db = getDbClient();
  const trimmed = name.trim();
  const existing = await db.queryOne<Record<string, unknown>>(
    "SELECT * FROM shortlist_categories WHERE user_id = $1 AND LOWER(name) = LOWER($2)",
    [userId, trimmed],
  );
  if (existing) {
    return {
      id: String(existing.id),
      userId: String(existing.user_id),
      name: String(existing.name),
      createdAt: toIsoTimestamp(existing.created_at),
    };
  }
  const id = randomUUID();
  const nowIso = new Date().toISOString();
  await db.execute(
    "INSERT INTO shortlist_categories (id, user_id, name, created_at) VALUES ($1, $2, $3, $4)",
    [id, userId, trimmed, nowIso],
  );
  return {
    id,
    userId,
    name: trimmed,
    createdAt: nowIso,
  };
}

export async function listShortlists(userId: string): Promise<ShortlistItem[]> {
  await ensureSeeded();
  const db = getDbClient();
  const rows = await db.query<Record<string, unknown>>(
    "SELECT * FROM shortlists WHERE user_id = $1 ORDER BY is_favorite DESC, updated_at DESC",
    [userId],
  );
  return rows.map((r) => ({
    id: String(r.id),
    userId: String(r.user_id),
    programId: String(r.program_id),
    categoryId: r.category_id ? String(r.category_id) : null,
    priority: r.priority as ShortlistItem["priority"],
    notes: String(r.notes ?? ""),
    isFavorite: toBool(r.is_favorite),
    createdAt: toIsoTimestamp(r.created_at),
    updatedAt: toIsoTimestamp(r.updated_at),
  }));
}

export async function upsertShortlistItem(
  userId: string,
  input: {
    programId: string;
    categoryId?: string | null;
    priority?: "high" | "medium" | "low";
    notes?: string;
    isFavorite?: boolean;
  },
): Promise<ShortlistItem> {
  await ensureSeeded();
  const db = getDbClient();

  if (input.categoryId) {
    const ownedCat = await db.queryOne<{ id: string }>(
      "SELECT id FROM shortlist_categories WHERE id = $1 AND user_id = $2",
      [input.categoryId, userId],
    );
    if (!ownedCat) {
      throw new Error("Invalid shortlist category");
    }
  }

  const existing = await db.queryOne<Record<string, unknown>>(
    "SELECT * FROM shortlists WHERE user_id = $1 AND program_id = $2",
    [userId, input.programId],
  );

  const nowIso = new Date().toISOString();

  if (existing) {
    await db.execute(
      `UPDATE shortlists
       SET category_id = $1, priority = $2, notes = $3, is_favorite = $4, updated_at = $5
       WHERE id = $6 AND user_id = $7`,
      [
        input.categoryId !== undefined ? input.categoryId : (existing.category_id as string | null),
        input.priority ?? String(existing.priority),
        input.notes ?? String(existing.notes),
        input.isFavorite !== undefined ? input.isFavorite : toBool(existing.is_favorite),
        nowIso,
        String(existing.id),
        userId,
      ],
    );
    const all = await listShortlists(userId);
    return all.find((item) => item.id === String(existing.id))!;
  }

  const id = randomUUID();
  await db.execute(
    `INSERT INTO shortlists (id, user_id, program_id, category_id, priority, notes, is_favorite, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [
      id,
      userId,
      input.programId,
      input.categoryId ?? null,
      input.priority ?? "medium",
      input.notes ?? "",
      Boolean(input.isFavorite),
      nowIso,
      nowIso,
    ],
  );
  const all = await listShortlists(userId);
  return all.find((item) => item.id === id)!;
}

export async function patchShortlistItem(
  userId: string,
  shortlistId: string,
  patch: {
    categoryId?: string | null;
    priority?: "high" | "medium" | "low";
    notes?: string;
    isFavorite?: boolean;
  },
): Promise<ShortlistItem | null> {
  await ensureSeeded();
  const db = getDbClient();
  const existing = await db.queryOne<Record<string, unknown>>(
    "SELECT * FROM shortlists WHERE id = $1 AND user_id = $2",
    [shortlistId, userId],
  );
  if (!existing) return null;

  if (patch.categoryId) {
    const ownedCat = await db.queryOne<{ id: string }>(
      "SELECT id FROM shortlist_categories WHERE id = $1 AND user_id = $2",
      [patch.categoryId, userId],
    );
    if (!ownedCat) {
      throw new Error("Invalid shortlist category");
    }
  }

  await db.execute(
    `UPDATE shortlists
     SET category_id = $1, priority = $2, notes = $3, is_favorite = $4, updated_at = $5
     WHERE id = $6 AND user_id = $7`,
    [
      patch.categoryId !== undefined ? patch.categoryId : (existing.category_id as string | null),
      patch.priority ?? String(existing.priority),
      patch.notes !== undefined ? patch.notes : String(existing.notes),
      patch.isFavorite !== undefined ? patch.isFavorite : toBool(existing.is_favorite),
      new Date().toISOString(),
      shortlistId,
      userId,
    ],
  );
  const all = await listShortlists(userId);
  return all.find((item) => item.id === shortlistId) ?? null;
}

export async function deleteShortlistItem(userId: string, shortlistId: string): Promise<boolean> {
  await ensureSeeded();
  const db = getDbClient();
  const res = await db.execute("DELETE FROM shortlists WHERE id = $1 AND user_id = $2", [
    shortlistId,
    userId,
  ]);
  return res.rowCount > 0;
}

// ---------------------------------------------------------------------------
// Applications & Tasks
// ---------------------------------------------------------------------------

function mapApplicationRow(
  row: Record<string, unknown>,
  tasks: ApplicationTask[],
): ApplicationRecord {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    programId: String(row.program_id),
    stage: row.stage as ApplicationStage,
    targetIntake: String(row.target_intake),
    deadlineOverride: toIsoDate(row.deadline_override),
    applicationFeePaid: toBool(row.application_fee_paid),
    applicationFeeAmount: toNullableNumber(row.application_fee_amount),
    applicationFeeCurrency: row.application_fee_currency
      ? (String(row.application_fee_currency) as CurrencyCode)
      : null,
    portalUrl: row.portal_url ? String(row.portal_url) : null,
    notes: String(row.notes ?? ""),
    createdAt: toIsoTimestamp(row.created_at),
    updatedAt: toIsoTimestamp(row.updated_at),
    tasks,
  };
}

export async function listApplications(userId: string): Promise<ApplicationRecord[]> {
  await ensureSeeded();
  const db = getDbClient();
  const appRows = await db.query<Record<string, unknown>>(
    "SELECT * FROM applications WHERE user_id = $1 ORDER BY updated_at DESC",
    [userId],
  );

  if (appRows.length === 0) return [];

  const taskRows = await db.query<Record<string, unknown>>(
    `SELECT t.* FROM application_tasks t
     JOIN applications a ON a.id = t.application_id
     WHERE a.user_id = $1
     ORDER BY t.sort_order ASC, t.id ASC`,
    [userId],
  );

  const tasksByApp = new Map<string, ApplicationTask[]>();
  for (const t of taskRows) {
    const appId = String(t.application_id);
    const arr = tasksByApp.get(appId) ?? [];
    arr.push({
      id: String(t.id),
      applicationId: appId,
      title: String(t.title),
      dueDate: toIsoDate(t.due_date),
      completed: toBool(t.completed),
      sortOrder: toNumber(t.sort_order),
    });
    tasksByApp.set(appId, arr);
  }

  return appRows.map((row) => mapApplicationRow(row, tasksByApp.get(String(row.id)) ?? []));
}

export async function createApplication(
  userId: string,
  input: {
    programId: string;
    stage: ApplicationStage;
    targetIntake: string;
    deadlineOverride?: string | null;
    portalUrl?: string | null;
    notes?: string;
  },
): Promise<ApplicationRecord> {
  await ensureSeeded();
  const db = getDbClient();
  const enriched = (await getProgramsByIds([input.programId]))[0];
  if (!enriched) {
    throw new Error("Program not found");
  }

  const id = randomUUID();
  const nowIso = new Date().toISOString();

  await db.transaction(async (tx) => {
    await tx.execute(
      `INSERT INTO applications (
        id, user_id, program_id, stage, target_intake, deadline_override,
        application_fee_paid, application_fee_amount, application_fee_currency, portal_url, notes,
        created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      [
        id,
        userId,
        enriched.program.id,
        input.stage,
        input.targetIntake,
        input.deadlineOverride ?? enriched.program.applicationDeadline,
        false,
        enriched.program.applicationFeeAmount,
        enriched.program.applicationFeeCurrency,
        input.portalUrl ?? enriched.university.admissionsPortalUrl,
        input.notes ?? "",
        nowIso,
        nowIso,
      ],
    );

    await tx.execute(
      "INSERT INTO application_tasks (id, application_id, title, due_date, completed, sort_order) VALUES ($1, $2, $3, $4, $5, $6)",
      [
        randomUUID(),
        id,
        `Verify final requirements on ${enriched.university.shortName} official portal`,
        enriched.program.applicationDeadline,
        false,
        1,
      ],
    );
    await tx.execute(
      "INSERT INTO application_tasks (id, application_id, title, due_date, completed, sort_order) VALUES ($1, $2, $3, $4, $5, $6)",
      [
        randomUUID(),
        id,
        "Prepare transcripts, SOP, and referee details",
        enriched.program.applicationDeadline,
        false,
        2,
      ],
    );
  });

  const all = await listApplications(userId);
  return all.find((a) => a.id === id)!;
}

export async function patchApplication(
  userId: string,
  applicationId: string,
  patch: Partial<{
    stage: ApplicationStage;
    targetIntake: string;
    deadlineOverride: string | null;
    applicationFeePaid: boolean;
    applicationFeeAmount: number | null;
    portalUrl: string | null;
    notes: string;
  }>,
): Promise<ApplicationRecord | null> {
  await ensureSeeded();
  const db = getDbClient();
  const existing = await db.queryOne<Record<string, unknown>>(
    "SELECT * FROM applications WHERE id = $1 AND user_id = $2",
    [applicationId, userId],
  );
  if (!existing) return null;

  await db.execute(
    `UPDATE applications SET
      stage = $1,
      target_intake = $2,
      deadline_override = $3,
      application_fee_paid = $4,
      application_fee_amount = $5,
      portal_url = $6,
      notes = $7,
      updated_at = $8
     WHERE id = $9 AND user_id = $10`,
    [
      patch.stage ?? String(existing.stage),
      patch.targetIntake ?? String(existing.target_intake),
      patch.deadlineOverride !== undefined
        ? patch.deadlineOverride
        : toIsoDate(existing.deadline_override),
      patch.applicationFeePaid !== undefined
        ? patch.applicationFeePaid
        : toBool(existing.application_fee_paid),
      patch.applicationFeeAmount !== undefined
        ? patch.applicationFeeAmount
        : toNullableNumber(existing.application_fee_amount),
      patch.portalUrl !== undefined ? patch.portalUrl : (existing.portal_url as string | null),
      patch.notes !== undefined ? patch.notes : String(existing.notes),
      new Date().toISOString(),
      applicationId,
      userId,
    ],
  );

  const all = await listApplications(userId);
  return all.find((a) => a.id === applicationId) ?? null;
}

export async function deleteApplication(userId: string, applicationId: string): Promise<boolean> {
  await ensureSeeded();
  const db = getDbClient();
  const res = await db.execute("DELETE FROM applications WHERE id = $1 AND user_id = $2", [
    applicationId,
    userId,
  ]);
  return res.rowCount > 0;
}

export async function addApplicationTask(
  userId: string,
  applicationId: string,
  input: { title: string; dueDate?: string | null },
): Promise<ApplicationTask | null> {
  await ensureSeeded();
  const db = getDbClient();
  const owned = await db.queryOne<{ id: string }>(
    "SELECT id FROM applications WHERE id = $1 AND user_id = $2",
    [applicationId, userId],
  );
  if (!owned) return null;

  const countRow = await db.queryOne<{ cnt: number | string }>(
    "SELECT COUNT(*) AS cnt FROM application_tasks WHERE application_id = $1",
    [applicationId],
  );

  const id = randomUUID();
  const sortOrder = toNumber(countRow?.cnt, 0) + 1;
  await db.execute(
    "INSERT INTO application_tasks (id, application_id, title, due_date, completed, sort_order) VALUES ($1, $2, $3, $4, $5, $6)",
    [id, applicationId, input.title, input.dueDate ?? null, false, sortOrder],
  );

  return {
    id,
    applicationId,
    title: input.title,
    dueDate: input.dueDate ?? null,
    completed: false,
    sortOrder,
  };
}

export async function patchApplicationTask(
  userId: string,
  applicationId: string,
  taskId: string,
  patch: Partial<{ title: string; dueDate: string | null; completed: boolean }>,
): Promise<ApplicationTask | null> {
  await ensureSeeded();
  const db = getDbClient();
  const existing = await db.queryOne<Record<string, unknown>>(
    `SELECT t.* FROM application_tasks t
     JOIN applications a ON a.id = t.application_id
     WHERE t.id = $1 AND t.application_id = $2 AND a.user_id = $3`,
    [taskId, applicationId, userId],
  );
  if (!existing) return null;

  const nextTitle = patch.title ?? String(existing.title);
  const nextDueDate =
    patch.dueDate !== undefined ? patch.dueDate : toIsoDate(existing.due_date);
  const nextCompleted =
    patch.completed !== undefined ? patch.completed : toBool(existing.completed);

  await db.execute(
    "UPDATE application_tasks SET title = $1, due_date = $2, completed = $3 WHERE id = $4",
    [nextTitle, nextDueDate, nextCompleted, taskId],
  );

  return {
    id: taskId,
    applicationId,
    title: nextTitle,
    dueDate: nextDueDate,
    completed: nextCompleted,
    sortOrder: toNumber(existing.sort_order),
  };
}

export async function deleteApplicationTask(
  userId: string,
  applicationId: string,
  taskId: string,
): Promise<boolean> {
  await ensureSeeded();
  const db = getDbClient();
  const owned = await db.queryOne<{ id: string }>(
    "SELECT id FROM applications WHERE id = $1 AND user_id = $2",
    [applicationId, userId],
  );
  if (!owned) return false;
  const res = await db.execute(
    "DELETE FROM application_tasks WHERE id = $1 AND application_id = $2",
    [taskId, applicationId],
  );
  return res.rowCount > 0;
}

// ---------------------------------------------------------------------------
// Documents
// ---------------------------------------------------------------------------

export async function listStudentDocuments(userId: string): Promise<StudentDocument[]> {
  await ensureSeeded();
  const db = getDbClient();
  const rows = await db.query<Record<string, unknown>>(
    "SELECT * FROM documents WHERE user_id = $1 ORDER BY created_at DESC",
    [userId],
  );
  return rows.map((r) => ({
    id: String(r.id),
    userId: String(r.user_id),
    applicationId: r.application_id ? String(r.application_id) : null,
    category: r.category as DocumentCategory,
    originalFilename: String(r.original_filename),
    mimeType: String(r.mime_type),
    sizeBytes: toNumber(r.size_bytes),
    notes: String(r.notes ?? ""),
    createdAt: toIsoTimestamp(r.created_at),
  }));
}

export async function insertStudentDocument(input: {
  id: string;
  userId: string;
  applicationId: string | null;
  category: DocumentCategory;
  originalFilename: string;
  storagePath: string;
  mimeType: string;
  sizeBytes: number;
  notes: string;
}, payload?: Buffer): Promise<StudentDocument> {
  await ensureSeeded();
  const db = getDbClient();
  const createdAt = new Date().toISOString();
  return db.transaction(async (tx) => {
    if (input.applicationId) {
      const ownedApp = await tx.queryOne<{ id: string }>(
        "SELECT id FROM applications WHERE id = $1 AND user_id = $2",
        [input.applicationId, input.userId],
      );
      if (!ownedApp) throw new Error("Referenced application not found");
    }

    if (payload) {
      if (payload.length !== input.sizeBytes || payload.length === 0 || payload.length > HOSTED_DOCUMENT_BYTES || input.storagePath !== `db:${input.id}`) {
        throw new DocumentQuotaError("Invalid document payload or size.");
      }
      // Serialize quota checks across function instances; bytes and metadata
      // are written atomically. SQLite transactions already serialize writers.
      if (tx.driver === "postgres") await tx.query("SELECT pg_advisory_xact_lock(48211623)");
      const usage = await tx.queryOne<{ total_bytes: unknown; user_bytes: unknown; total_count: unknown; user_count: unknown }>(
        `SELECT COALESCE(SUM(d.size_bytes), 0) AS total_bytes,
         (SELECT COALESCE(SUM(size_bytes), 0) FROM documents WHERE user_id = $1) AS user_bytes,
         COUNT(*) AS total_count,
         (SELECT COUNT(*) FROM documents WHERE user_id = $1) AS user_count
         FROM documents d JOIN document_payloads p ON p.document_id = d.id`, [input.userId],
      );
      if (toNumber(usage?.user_bytes) + payload.length > DATABASE_DOCUMENT_QUOTA || toNumber(usage?.user_count) >= DATABASE_DOCUMENT_COUNT) {
        throw new DocumentQuotaError("Your private storage is full. Delete an older file before uploading.");
      }
      if (toNumber(usage?.total_bytes) + payload.length > DATABASE_TOTAL_QUOTA || toNumber(usage?.total_count) >= DATABASE_TOTAL_COUNT) {
        throw new DocumentQuotaError("Private storage is at capacity. Try again later.");
      }
    }

    await tx.execute(
      `INSERT INTO documents (
        id, user_id, application_id, category, original_filename,
        storage_path, mime_type, size_bytes, notes, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [input.id, input.userId, input.applicationId, input.category, input.originalFilename,
       input.storagePath, input.mimeType, input.sizeBytes, input.notes, createdAt],
    );
    if (payload) {
      await tx.execute("INSERT INTO document_payloads (document_id, payload) VALUES ($1, $2)", [input.id, payload]);
    }
    const { storagePath: _storagePath, ...doc } = input;
    void _storagePath;
    return { ...doc, createdAt };
  });
}

export async function readOwnedDocumentPayload(userId: string, docId: string): Promise<Buffer | null> {
  await ensureSeeded();
  const row = await getDbClient().queryOne<{ payload: Uint8Array }>(
    `SELECT p.payload FROM document_payloads p JOIN documents d ON d.id = p.document_id
     WHERE d.id = $1 AND d.user_id = $2`, [docId, userId],
  );
  return row ? Buffer.from(row.payload) : null;
}

export async function getOwnedDocumentRecord(
  userId: string,
  docId: string,
): Promise<(StudentDocument & { storagePath: string }) | null> {
  await ensureSeeded();
  const db = getDbClient();
  const row = await db.queryOne<Record<string, unknown>>(
    "SELECT * FROM documents WHERE id = $1 AND user_id = $2",
    [docId, userId],
  );
  if (!row) return null;

  return {
    id: String(row.id),
    userId: String(row.user_id),
    applicationId: row.application_id ? String(row.application_id) : null,
    category: row.category as DocumentCategory,
    originalFilename: String(row.original_filename),
    storagePath: String(row.storage_path),
    mimeType: String(row.mime_type),
    sizeBytes: toNumber(row.size_bytes),
    notes: String(row.notes ?? ""),
    createdAt: toIsoTimestamp(row.created_at),
  };
}

export async function deleteStudentDocumentRecord(
  userId: string,
  docId: string,
): Promise<string | null> {
  await ensureSeeded();
  const db = getDbClient();
  const existing = await getOwnedDocumentRecord(userId, docId);
  if (!existing) return null;
  await db.execute("DELETE FROM documents WHERE id = $1 AND user_id = $2", [docId, userId]);
  return existing.storagePath;
}

// ---------------------------------------------------------------------------
// Financial Plans
// ---------------------------------------------------------------------------

function mapFinancialPlan(r: Record<string, unknown>): FinancialPlan {
  return {
    id: String(r.id),
    userId: String(r.user_id),
    programId: r.program_id ? String(r.program_id) : null,
    title: String(r.title),
    currency: r.currency as CurrencyCode,
    tuitionConfirmed: toNumber(r.tuition_confirmed),
    tuitionIsConfirmed: toBool(r.tuition_is_confirmed),
    programDurationMonths: toNumber(r.program_duration_months, 12),
    accommodationEst: toNumber(r.accommodation_est),
    foodEst: toNumber(r.food_est),
    transportEst: toNumber(r.transport_est),
    insuranceEst: toNumber(r.insurance_est),
    visaEst: toNumber(r.visa_est),
    travelEst: toNumber(r.travel_est),
    otherEst: toNumber(r.other_est),
    scholarshipOffset: toNumber(r.scholarship_offset),
    notes: String(r.notes ?? ""),
    updatedAt: toIsoTimestamp(r.updated_at),
  };
}

export async function listFinancialPlans(userId: string): Promise<FinancialPlan[]> {
  await ensureSeeded();
  const db = getDbClient();
  const rows = await db.query<Record<string, unknown>>(
    "SELECT * FROM financial_plans WHERE user_id = $1 ORDER BY updated_at DESC",
    [userId],
  );
  return rows.map(mapFinancialPlan);
}

export async function saveFinancialPlan(
  userId: string,
  input: Omit<FinancialPlan, "id" | "userId" | "updatedAt"> & { id?: string },
): Promise<FinancialPlan> {
  await ensureSeeded();
  const db = getDbClient();
  const nowIso = new Date().toISOString();

  if (input.id) {
    const owned = await db.queryOne<{ id: string }>(
      "SELECT id FROM financial_plans WHERE id = $1 AND user_id = $2",
      [input.id, userId],
    );
    if (owned) {
      await db.execute(
        `UPDATE financial_plans SET
          program_id = $1, title = $2, currency = $3, tuition_confirmed = $4, tuition_is_confirmed = $5,
          program_duration_months = $6, accommodation_est = $7, food_est = $8, transport_est = $9, insurance_est = $10,
          visa_est = $11, travel_est = $12, other_est = $13, scholarship_offset = $14, notes = $15,
          updated_at = $16
         WHERE id = $17 AND user_id = $18`,
        [
          input.programId,
          input.title,
          input.currency,
          Math.round(input.tuitionConfirmed),
          input.tuitionIsConfirmed,
          Math.max(6, Math.round(input.programDurationMonths || 12)),
          Math.round(input.accommodationEst),
          Math.round(input.foodEst),
          Math.round(input.transportEst),
          Math.round(input.insuranceEst),
          Math.round(input.visaEst),
          Math.round(input.travelEst),
          Math.round(input.otherEst),
          Math.round(input.scholarshipOffset),
          input.notes,
          nowIso,
          input.id,
          userId,
        ],
      );
      const all = await listFinancialPlans(userId);
      return all.find((p) => p.id === input.id)!;
    }
  }

  const id = randomUUID();
  await db.execute(
    `INSERT INTO financial_plans (
      id, user_id, program_id, title, currency, tuition_confirmed, tuition_is_confirmed,
      program_duration_months, accommodation_est, food_est, transport_est, insurance_est, visa_est, travel_est,
      other_est, scholarship_offset, notes, updated_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)`,
    [
      id,
      userId,
      input.programId,
      input.title,
      input.currency,
      Math.round(input.tuitionConfirmed),
      input.tuitionIsConfirmed,
      Math.max(6, Math.round(input.programDurationMonths || 12)),
      Math.round(input.accommodationEst),
      Math.round(input.foodEst),
      Math.round(input.transportEst),
      Math.round(input.insuranceEst),
      Math.round(input.visaEst),
      Math.round(input.travelEst),
      Math.round(input.otherEst),
      Math.round(input.scholarshipOffset),
      input.notes,
      nowIso,
    ],
  );

  const all = await listFinancialPlans(userId);
  return all.find((p) => p.id === id)!;
}

export async function deleteFinancialPlan(userId: string, planId: string): Promise<boolean> {
  await ensureSeeded();
  const db = getDbClient();
  const res = await db.execute("DELETE FROM financial_plans WHERE id = $1 AND user_id = $2", [
    planId,
    userId,
  ]);
  return res.rowCount > 0;
}

// ---------------------------------------------------------------------------
// Roadmap Milestones
// ---------------------------------------------------------------------------

function mapMilestone(r: Record<string, unknown>): RoadmapMilestone {
  return {
    id: String(r.id),
    userId: String(r.user_id),
    programId: r.program_id ? String(r.program_id) : null,
    category: r.category as MilestoneCategory,
    title: String(r.title),
    description: String(r.description ?? ""),
    dueDate: toIsoDate(r.due_date),
    status: r.status as RoadmapMilestone["status"],
    isAutoGenerated: toBool(r.is_auto_generated),
    createdAt: toIsoTimestamp(r.created_at),
  };
}

export async function listRoadmapMilestones(userId: string): Promise<RoadmapMilestone[]> {
  await ensureSeeded();
  const db = getDbClient();
  const rows = await db.query<Record<string, unknown>>(
    "SELECT * FROM roadmap_milestones WHERE user_id = $1 ORDER BY CASE WHEN due_date IS NULL THEN 1 ELSE 0 END ASC, due_date ASC, created_at ASC",
    [userId],
  );
  return rows.map(mapMilestone);
}

export async function createRoadmapMilestone(
  userId: string,
  input: {
    programId?: string | null;
    category: MilestoneCategory;
    title: string;
    description: string;
    dueDate?: string | null;
    status?: "pending" | "in_progress" | "completed";
    isAutoGenerated?: boolean;
  },
): Promise<RoadmapMilestone> {
  await ensureSeeded();
  const db = getDbClient();
  const id = randomUUID();
  const nowIso = new Date().toISOString();
  await db.execute(
    `INSERT INTO roadmap_milestones (
      id, user_id, program_id, category, title, description, due_date, status, is_auto_generated, created_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
    [
      id,
      userId,
      input.programId ?? null,
      input.category,
      input.title,
      input.description,
      input.dueDate ?? null,
      input.status ?? "pending",
      Boolean(input.isAutoGenerated),
      nowIso,
    ],
  );
  const all = await listRoadmapMilestones(userId);
  return all.find((m) => m.id === id)!;
}

export async function patchRoadmapMilestone(
  userId: string,
  milestoneId: string,
  patch: Partial<{
    title: string;
    description: string;
    dueDate: string | null;
    status: "pending" | "in_progress" | "completed";
  }>,
): Promise<RoadmapMilestone | null> {
  await ensureSeeded();
  const db = getDbClient();
  const existing = await db.queryOne<Record<string, unknown>>(
    "SELECT * FROM roadmap_milestones WHERE id = $1 AND user_id = $2",
    [milestoneId, userId],
  );
  if (!existing) return null;

  await db.execute(
    "UPDATE roadmap_milestones SET title = $1, description = $2, due_date = $3, status = $4 WHERE id = $5 AND user_id = $6",
    [
      patch.title ?? String(existing.title),
      patch.description !== undefined ? patch.description : String(existing.description),
      patch.dueDate !== undefined ? patch.dueDate : toIsoDate(existing.due_date),
      patch.status ?? String(existing.status),
      milestoneId,
      userId,
    ],
  );
  const all = await listRoadmapMilestones(userId);
  return all.find((m) => m.id === milestoneId) ?? null;
}

export async function deleteRoadmapMilestone(userId: string, milestoneId: string): Promise<boolean> {
  await ensureSeeded();
  const db = getDbClient();
  const res = await db.execute("DELETE FROM roadmap_milestones WHERE id = $1 AND user_id = $2", [
    milestoneId,
    userId,
  ]);
  return res.rowCount > 0;
}

export async function regenerateUserRoadmap(userId: string): Promise<RoadmapMilestone[]> {
  await ensureSeeded();
  const db = getDbClient();
  const [profile, shortlists, applications, scholarships, countries] = await Promise.all([
    getUserProfile(userId),
    listShortlists(userId),
    listApplications(userId),
    getAllScholarships(),
    getAllCountries(),
  ]);

  const programIdSet = new Set<string>([
    ...shortlists.map((s) => s.programId),
    ...applications.map((a) => a.programId),
  ]);
  const enrichedPrograms = await getProgramsByIds([...programIdSet]);

  const generated = generateRoadmapMilestones({
    profile,
    programs: enrichedPrograms,
    applications,
    scholarships,
    countries,
  });

  await db.transaction(async (tx) => {
    await tx.execute(
      "DELETE FROM roadmap_milestones WHERE user_id = $1 AND is_auto_generated = TRUE",
      [userId],
    );

    const nowIso = new Date().toISOString();
    for (const item of generated) {
      await tx.execute(
        `INSERT INTO roadmap_milestones (
          id, user_id, program_id, category, title, description, due_date, status, is_auto_generated, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          randomUUID(),
          userId,
          item.programId ?? null,
          item.category,
          item.title,
          item.description,
          item.dueDate ?? null,
          item.status,
          Boolean(item.isAutoGenerated),
          nowIso,
        ],
      );
    }
  });

  return listRoadmapMilestones(userId);
}

// ---------------------------------------------------------------------------
// Saved Filters
// ---------------------------------------------------------------------------

export async function listSavedFilters(userId: string): Promise<SavedFilter[]> {
  await ensureSeeded();
  const db = getDbClient();
  const rows = await db.query<Record<string, unknown>>(
    "SELECT * FROM saved_filters WHERE user_id = $1 ORDER BY created_at DESC",
    [userId],
  );
  return rows.map((r) => ({
    id: String(r.id),
    userId: String(r.user_id),
    name: String(r.name),
    queryJson: String(r.query_json),
    createdAt: toIsoTimestamp(r.created_at),
  }));
}

export async function createSavedFilter(
  userId: string,
  name: string,
  queryJson: string,
): Promise<SavedFilter> {
  await ensureSeeded();
  const db = getDbClient();
  const id = randomUUID();
  const nowIso = new Date().toISOString();
  await db.execute(
    "INSERT INTO saved_filters (id, user_id, name, query_json, created_at) VALUES ($1, $2, $3, $4, $5)",
    [id, userId, name.trim(), queryJson, nowIso],
  );
  const all = await listSavedFilters(userId);
  return all.find((f) => f.id === id)!;
}

export async function deleteSavedFilter(userId: string, filterId: string): Promise<boolean> {
  await ensureSeeded();
  const db = getDbClient();
  const res = await db.execute("DELETE FROM saved_filters WHERE id = $1 AND user_id = $2", [
    filterId,
    userId,
  ]);
  return res.rowCount > 0;
}
