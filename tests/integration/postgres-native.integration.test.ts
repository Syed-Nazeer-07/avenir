// @vitest-environment node
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getDatabaseDriver } from "@/lib/config/env";
import { getLatestFxSyncRun, syncExchangeRates } from "@/lib/currency/sync";
import { getDbClient } from "@/lib/db/adapter";
import { invalidateCatalogueCache } from "@/lib/db/cache";
import {
  closePgPoolForTests,
  getPgPool,
  getTestPgExecutor,
  setTestPgExecutorForTests,
  verifyPostgresSchema,
} from "@/lib/db/postgres";
import { adminMarkProgramVerified } from "@/lib/db/repositories/admin";
import {
  getAllCountries,
  getAllScholarships,
  getAllUniversities,
  getProgramBySlug,
  searchProgramsPaginated,
} from "@/lib/db/repositories/catalogue";
import { createUserAccount, ensureLocalUserForExternalAuth, ExternalAccountConflictError, getUserProfile, updateUserProfile } from "@/lib/db/repositories/users";
import {
  addApplicationTask,
  createApplication,
  createRoadmapMilestone,
  createSavedFilter,
  deleteApplication,
  deleteFinancialPlan,
  deleteRoadmapMilestone,
  deleteSavedFilter,
  deleteShortlistItem,
  deleteStudentDocumentRecord,
  getOwnedDocumentRecord,
  insertStudentDocument,
  readOwnedDocumentPayload,
  listApplications,
  listFinancialPlans,
  listRoadmapMilestones,
  listSavedFilters,
  listShortlists,
  listStudentDocuments,
  patchApplication,
  patchApplicationTask,
  patchRoadmapMilestone,
  patchShortlistItem,
  regenerateUserRoadmap,
  saveFinancialPlan,
  upsertShortlistItem,
} from "@/lib/db/repositories/workspace";
import { resetSeedStateForTests } from "@/lib/db/seed";
import { resetDbCacheForTests } from "@/lib/db/sqlite";
import {
  dispatchDueDeadlineNotifications,
  listUserNotifications,
  markNotificationRead,
} from "@/lib/notifications/dispatcher";
import { checkRateLimit, resetRateLimitsForTests } from "@/lib/security/rate-limit";

const nativePgUrl = process.env.AVENIR_NATIVE_PG_URL?.trim() || "";
const originalDriverEnv = process.env.AVENIR_DB_DRIVER;
const originalDatabaseUrl = process.env.DATABASE_URL;

function readMigrationVerbatim(filename: string): string {
  return fs.readFileSync(path.join(process.cwd(), "supabase", "migrations", filename), "utf8");
}

describe.skipIf(!nativePgUrl)("Native PostgreSQL pg.Pool TCP integration suite", () => {
  beforeAll(async () => {
    if (!nativePgUrl) return;

    const parsed = new URL(nativePgUrl);
    if (parsed.hostname !== "127.0.0.1" && parsed.hostname !== "localhost") {
      throw new Error(
        `Refusing destructive schema reset on non-local host: ${parsed.hostname}`,
      );
    }

    const bootstrapClient = new Client({ connectionString: nativePgUrl });
    await bootstrapClient.connect();
    try {
      await bootstrapClient.query("DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;");
      await bootstrapClient.query(`
        CREATE SCHEMA IF NOT EXISTS auth;
        CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid
        LANGUAGE sql STABLE AS $$
          SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid
        $$;
        DO $$
        BEGIN
          IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'avenir_student') THEN
            CREATE ROLE avenir_student NOLOGIN;
          END IF;
        END $$;
      `);

      for (const migration of [
        "0001_initial_schema.sql",
        "0002_rls_policies.sql",
        "0005_study_format_and_indexes.sql",
        "0006_phase3_features.sql",
        "0007_notifications_and_fx_sync.sql",
        "0004_seed_verified_data.sql",
        "0008_catalogue_accuracy_and_urls.sql",
        "0009_catalogue_global_expansion.sql",
        "0010_catalogue_photo_coverage.sql",
        "20261224131652_secure_identity_and_document_storage.sql",
      ]) {
        await bootstrapClient.query(readMigrationVerbatim(migration));
      }

      await bootstrapClient.query(`
        GRANT USAGE ON SCHEMA public TO avenir_student;
        GRANT USAGE ON SCHEMA auth TO avenir_student;
        GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO avenir_student;
        REVOKE ALL ON TABLE public.rate_limit_entries, public.external_auth_identities, public.document_payloads FROM avenir_student;
      `);
    } finally {
      await bootstrapClient.end();
    }

    setTestPgExecutorForTests(null);
    process.env.DATABASE_URL = nativePgUrl;
    process.env.AVENIR_DB_DRIVER = "postgres";
    invalidateCatalogueCache();
    resetSeedStateForTests();
    resetDbCacheForTests();
  }, 60_000);

  afterAll(async () => {
    if (!nativePgUrl) return;

    invalidateCatalogueCache();
    resetSeedStateForTests();
    setTestPgExecutorForTests(null);
    await closePgPoolForTests();

    if (originalDriverEnv === undefined) {
      delete process.env.AVENIR_DB_DRIVER;
    } else {
      process.env.AVENIR_DB_DRIVER = originalDriverEnv;
    }
    if (originalDatabaseUrl === undefined) {
      delete process.env.DATABASE_URL;
    } else {
      process.env.DATABASE_URL = originalDatabaseUrl;
    }
  }, 30_000);

  it("routes all queries through real pg.Pool TCP and passes full 25-table schema verification", async () => {
    expect(getTestPgExecutor()).toBeNull();
    expect(getPgPool()).not.toBeNull();
    expect(getDatabaseDriver(true)).toBe("postgres");
    expect(getDbClient().driver).toBe("postgres");

    const schemaCheck = await verifyPostgresSchema();
    expect(schemaCheck.configured).toBe(true);
    expect(schemaCheck.valid).toBe(true);
    expect(schemaCheck.missingTables).toHaveLength(0);

    const [countries, universities, scholarships, paginated] = await Promise.all([
      getAllCountries(),
      getAllUniversities(),
      getAllScholarships(),
      searchProgramsPaginated({ q: "computer", degree: "master" }, 1, 15),
    ]);

    expect(countries).toHaveLength(16);
    expect(universities).toHaveLength(60);
    expect(countries.every((country) => country.heroImage.startsWith("/images/destinations/"))).toBe(true);
    expect(universities.every((university) => university.heroImage.startsWith("/images/universities/"))).toBe(true);
    expect(scholarships).toHaveLength(64);
    expect(paginated.total).toBeGreaterThan(30);
    expect(paginated.items).toHaveLength(15);
  });

  it("persists owner-scoped document bytes atomically and binds only explicitly linked identities", async () => {
    const owner = await createUserAccount({email: "vault-owner@example.test", password: "OwnerPass123!", fullName: "Vault owner"});
    const other = await createUserAccount({email: "vault-other@example.test", password: "OtherPass123!", fullName: "Other user"});
    const identity = {id: "google-vault-owner", email: owner.email, fullName: "Owner"};
    await expect(ensureLocalUserForExternalAuth(identity)).rejects.toBeInstanceOf(ExternalAccountConflictError);
    expect((await ensureLocalUserForExternalAuth({...identity, linkToUserId: owner.id})).id).toBe(owner.id);
    expect((await ensureLocalUserForExternalAuth(identity)).id).toBe(owner.id);

    const payload = Buffer.from("%PDF-1.7\nSynthetic test document");
    const id = crypto.randomUUID();
    const input = {id, userId: owner.id, applicationId: null, category: "transcript" as const, originalFilename: "test.pdf", storagePath: `db:${id}`, mimeType: "application/pdf", sizeBytes: payload.length, notes: ""};
    await insertStudentDocument(input, payload);
    expect(await readOwnedDocumentPayload(owner.id, id)).toEqual(payload);
    expect(await readOwnedDocumentPayload(other.id, id)).toBeNull();
    expect(await deleteStudentDocumentRecord(other.id, id)).toBeNull();
    expect(await deleteStudentDocumentRecord(owner.id, id)).toBe(`db:${id}`);
    expect(await readOwnedDocumentPayload(owner.id, id)).toBeNull();
    const oversizedId = crypto.randomUUID();
    await expect(insertStudentDocument({...input, id: oversizedId, storagePath: `db:${oversizedId}`, sizeBytes: 4194305}, Buffer.alloc(4194305))).rejects.toThrow("Invalid document payload or size");
    expect(await getOwnedDocumentRecord(owner.id, oversizedId)).toBeNull();
  });

  it("executes CRUD, notifications, FX sync, concurrent writes, transactions, and rate limiting over pg.Pool", async () => {
    const alice = await createUserAccount({
      email: "native-alice@avenir.edu",
      password: "PasswordAlice1!",
      fullName: "Native PG Alice",
    });
    const bob = await createUserAccount({
      email: "native-bob@avenir.edu",
      password: "PasswordBob1!",
      fullName: "Native PG Bob",
    });
    const admin = await createUserAccount({
      email: "native-admin@avenir.edu",
      password: "PasswordAdmin1!",
      fullName: "Native PG Admin",
      role: "admin",
    });

    const updated = await updateUserProfile(alice.id, {
      gpaValue: 9.1,
      gpaScale: "10.0",
      targetCountries: ["switzerland", "germany"],
      notificationPreferences: { inAppDeadlines: true, emailDeadlines: false, leadDays: 21 },
    });
    expect(updated?.notificationPreferences.leadDays).toBe(21);
    expect((await getUserProfile(alice.id))?.gpaValue).toBe(9.1);

    // Concurrent writes across pg.Pool connections
    const sampleBatch = await searchProgramsPaginated({}, 1, 5);
    const concurrentPrograms = sampleBatch.items.map((entry) => entry.program.id);
    expect(concurrentPrograms).toHaveLength(5);
    const concurrentShortlists = await Promise.all(
      concurrentPrograms.map((programId) =>
        upsertShortlistItem(alice.id, { programId, priority: "high", notes: `Concurrent ${programId}` }),
      ),
    );
    expect(concurrentShortlists).toHaveLength(5);
    expect(await listShortlists(alice.id)).toHaveLength(5);

    const primaryShortlist = concurrentShortlists[0]!;
    await patchShortlistItem(alice.id, primaryShortlist.id, { isFavorite: true });
    expect(await deleteShortlistItem(bob.id, primaryShortlist.id)).toBe(false);

    // Applications & Tasks
    const app = await createApplication(alice.id, {
      programId: "prog-eth-msc-cs",
      stage: "preparing",
      targetIntake: "Autumn 2027",
    });
    const task = await addApplicationTask(alice.id, app.id, {
      title: "Submit GRE score report",
      dueDate: "2026-11-15",
    });
    expect(task).not.toBeNull();
    await patchApplicationTask(alice.id, app.id, task!.id, { completed: true });
    await patchApplication(alice.id, app.id, { stage: "submitted" });
    expect((await listApplications(alice.id))[0]?.stage).toBe("submitted");

    // Financial Plan (INR)
    const plan = await saveFinancialPlan(alice.id, {
      programId: "prog-eth-msc-cs",
      title: "Native PG INR Budget",
      currency: "INR",
      programDurationMonths: 24,
      tuitionConfirmed: 369600,
      tuitionIsConfirmed: true,
      accommodationEst: 920000,
      foodEst: 430000,
      transportEst: 100000,
      insuranceEst: 145000,
      visaEst: 42000,
      travelEst: 95000,
      otherEst: 45000,
      scholarshipOffset: 100000,
      notes: "Native pg.Pool verified",
    });
    expect(plan.currency).toBe("INR");
    expect(await listFinancialPlans(alice.id)).toHaveLength(1);
    expect(await deleteFinancialPlan(bob.id, plan.id)).toBe(false);

    // Roadmap + Notification Dispatch & Deduplication
    const roadmap = await regenerateUserRoadmap(alice.id);
    expect(roadmap.length).toBeGreaterThan(0);

    const dueMilestone = await createRoadmapMilestone(alice.id, {
      programId: "prog-eth-msc-cs",
      category: "university_applications",
      title: "Submit ETH Zurich Fall packet",
      description: "Final portal submission",
      dueDate: "2026-10-12",
      isAutoGenerated: false,
    });
    await patchRoadmapMilestone(alice.id, dueMilestone.id, { status: "in_progress" });
    expect(
      (await listRoadmapMilestones(alice.id)).find((m) => m.id === dueMilestone.id)?.status,
    ).toBe("in_progress");

    const dispatch1 = await dispatchDueDeadlineNotifications({
      userId: alice.id,
      now: new Date("2026-10-05T10:00:00.000Z"),
    });
    expect(dispatch1.inAppSent).toBeGreaterThanOrEqual(1);
    const dispatch2 = await dispatchDueDeadlineNotifications({
      userId: alice.id,
      now: new Date("2026-10-05T10:05:00.000Z"),
    });
    expect(dispatch2.inAppDeduplicated).toBeGreaterThanOrEqual(1);

    const inbox = await listUserNotifications(alice.id);
    expect(inbox.length).toBeGreaterThanOrEqual(1);
    expect(await markNotificationRead(bob.id, inbox[0]!.id)).toBe(false);
    expect(await markNotificationRead(alice.id, inbox[0]!.id)).toBe(true);

    expect(await deleteRoadmapMilestone(bob.id, dueMilestone.id)).toBe(false);
    expect(await deleteRoadmapMilestone(alice.id, dueMilestone.id)).toBe(true);

    // FX Sync persistence in exchange_rates + fx_sync_runs over pg.Pool transaction
    const fxResult = await syncExchangeRates({
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            date: "2026-12-19",
            rates: {
              EUR: 0.94,
              GBP: 0.79,
              CAD: 1.42,
              CHF: 0.89,
              AUD: 1.56,
              SGD: 1.35,
              SEK: 10.9,
              JPY: 154.2,
              INR: 85.05,
            },
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
    });
    expect(fxResult.ok).toBe(true);
    expect(fxResult.rates.INR.rateFromUsd).toBe(85.05);
    expect((await getLatestFxSyncRun())?.status).toBe("succeeded");

    // Documents & Saved Filters
    const doc = await insertStudentDocument({
      id: "doc-native-pg-1",
      userId: alice.id,
      applicationId: app.id,
      category: "transcript",
      originalFilename: "native-transcript.pdf",
      storagePath: `${alice.id}/doc-native-pg-1.pdf`,
      mimeType: "application/pdf",
      sizeBytes: 512,
      notes: "Native PG private document",
    });
    expect(await listStudentDocuments(alice.id)).toHaveLength(1);
    expect(await getOwnedDocumentRecord(bob.id, doc.id)).toBeNull();
    expect(await deleteStudentDocumentRecord(alice.id, doc.id)).toBe(`${alice.id}/doc-native-pg-1.pdf`);

    const saved = await createSavedFilter(alice.id, "Native PG Filter", JSON.stringify({ degree: "master" }));
    expect(await listSavedFilters(alice.id)).toHaveLength(1);
    expect(await deleteSavedFilter(alice.id, saved.id)).toBe(true);

    // Admin verification + cache invalidation
    await adminMarkProgramVerified(admin.id, "prog-eth-msc-cs", "verified", "Native PG verified");
    expect((await getProgramBySlug("eth-msc-computer-science"))?.program.verificationStatus).toBe("verified");

    // Atomic transaction rollback & CHECK constraints
    const client = getDbClient();
    await expect(
      client.transaction(async (tx) => {
        await tx.execute(
          "INSERT INTO saved_filters (id, user_id, name, query_json) VALUES ($1, $2, $3, $4)",
          ["sf-native-rollback", alice.id, "RollbackFilter", "{}"],
        );
        throw new Error("Simulated native pg rollback");
      }),
    ).rejects.toThrow("Simulated native pg rollback");
    expect((await listSavedFilters(alice.id)).some((f) => f.id === "sf-native-rollback")).toBe(false);

    await expect(
      client.execute(
        "INSERT INTO applications (id, user_id, program_id, stage) VALUES ($1, $2, $3, $4)",
        ["app-native-bad-stage", alice.id, "prog-eth-msc-cs", "invalid_stage"],
      ),
    ).rejects.toThrow();

    // Distributed PostgreSQL rate limiter
    await resetRateLimitsForTests();
    const rlKey = "native-pg:rl";
    expect((await checkRateLimit(rlKey, 2, 60_000)).allowed).toBe(true);
    expect((await checkRateLimit(rlKey, 2, 60_000)).allowed).toBe(true);
    const blocked = await checkRateLimit(rlKey, 2, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    // Cleanup entities created in this test
    for (const s of concurrentShortlists) {
      expect(await deleteShortlistItem(alice.id, s.id)).toBe(true);
    }
    expect(await deleteApplication(alice.id, app.id)).toBe(true);
    expect(await deleteFinancialPlan(alice.id, plan.id)).toBe(true);
  }, 30_000);

  it("enforces native PostgreSQL Row-Level Security across distinct UUIDs under non-superuser role", async () => {
    const pool = getPgPool()!;
    const userAId = crypto.randomUUID();
    const userBId = crypto.randomUUID();

    await pool.query(
      "INSERT INTO public.users (id, email, full_name, role) VALUES ($1, $2, $3, 'student'), ($4, $5, $6, 'student')",
      [userAId, "native-rls-a@avenir.edu", "Native RLS A", userBId, "native-rls-b@avenir.edu", "Native RLS B"],
    );
    await pool.query(
      `INSERT INTO public.shortlists (id, user_id, program_id, priority, is_favorite, notes)
       VALUES ($1, $2, 'prog-eth-msc-cs', 'high', TRUE, 'Native A shortlist')`,
      ["sl-native-rls-a", userAId],
    );
    await pool.query(
      `INSERT INTO public.documents (id, user_id, category, original_filename, storage_path, mime_type, size_bytes)
       VALUES ($1, $2, 'transcript', 'native-secret-a.pdf', $3, 'application/pdf', 256)`,
      ["doc-native-rls-a", userAId, `${userAId}/native-secret-a.pdf`],
    );
    await pool.query(
      `INSERT INTO public.notification_deliveries (id, user_id, dedupe_key, channel, title, body, status)
       VALUES ($1, $2, $3, 'in_app', 'Private Alert A', 'Secret alert body', 'sent')`,
      ["notif-native-rls-a", userAId, `${userAId}:rls:in_app`],
    );

    const connA = await pool.connect();
    try {
      await connA.query("BEGIN");
      await connA.query(`SET LOCAL ROLE avenir_student; SET LOCAL "request.jwt.claim.sub" = '${userAId}';`);
      const aDocs = await connA.query<{ id: string }>("SELECT id FROM public.documents");
      const aNotifs = await connA.query<{ id: string }>("SELECT id FROM public.notification_deliveries");
      await connA.query("COMMIT");
      expect(aDocs.rows.map((r) => r.id)).toContain("doc-native-rls-a");
      expect(aNotifs.rows.map((r) => r.id)).toContain("notif-native-rls-a");
    } finally {
      connA.release();
    }

    const connB = await pool.connect();
    try {
      await connB.query("BEGIN");
      await connB.query(`SET LOCAL ROLE avenir_student; SET LOCAL "request.jwt.claim.sub" = '${userBId}';`);
      const bDocs = await connB.query<{ id: string }>(
        "SELECT id FROM public.documents WHERE id = 'doc-native-rls-a'",
      );
      const bNotifs = await connB.query<{ id: string }>(
        "SELECT id FROM public.notification_deliveries WHERE id = 'notif-native-rls-a'",
      );
      const bDelete = await connB.query("DELETE FROM public.documents WHERE id = 'doc-native-rls-a'");
      await connB.query("COMMIT");

      expect(bDocs.rows).toHaveLength(0);
      expect(bNotifs.rows).toHaveLength(0);
      expect(bDelete.rowCount ?? 0).toBe(0);

      // Admin-only & server-only tables reject non-admin role under RLS/REVOKE
      await connB.query("BEGIN");
      await connB.query(`SET LOCAL ROLE avenir_student; SET LOCAL "request.jwt.claim.sub" = '${userBId}';`);
      const bFx = await connB.query("SELECT id FROM public.fx_sync_runs");
      expect(bFx.rows).toHaveLength(0);
      await expect(connB.query("SELECT * FROM public.rate_limit_entries")).rejects.toThrow();
      await connB.query("ROLLBACK");
    } finally {
      connB.release();
    }
  });
});
