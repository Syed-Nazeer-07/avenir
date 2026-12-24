// @vitest-environment node
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getDatabaseDriver } from "@/lib/config/env";
import { getDbClient } from "@/lib/db/adapter";
import { invalidateCatalogueCache } from "@/lib/db/cache";
import {
  setTestPgExecutorForTests,
  verifyPostgresSchema,
  type PgQueryable,
} from "@/lib/db/postgres";
import { resetSeedStateForTests } from "@/lib/db/seed";
import { resetDbCacheForTests } from "@/lib/db/sqlite";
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
import { checkRateLimit, resetRateLimitsForTests } from "@/lib/security/rate-limit";

let pg: PGlite;
const originalDriverEnv = process.env.AVENIR_DB_DRIVER;

function readMigration(filename: string): string {
  const sql = fs.readFileSync(path.join(process.cwd(), "supabase", "migrations", filename), "utf8");
  return sql.replace(/CREATE\s+EXTENSION\s+IF\s+NOT\s+EXISTS\s+"pgcrypto"\s*;/gi, "");
}

beforeAll(async () => {
  pg = new PGlite();

  // Bootstrap minimal Supabase auth.uid() function and non-superuser student role for RLS testing
  await pg.exec(`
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

  // Apply real PostgreSQL migrations cleanly
  await pg.exec(readMigration("0001_initial_schema.sql"));
  await pg.exec(readMigration("0002_rls_policies.sql"));
  await pg.exec(readMigration("0005_study_format_and_indexes.sql"));
  await pg.exec(readMigration("0006_phase3_features.sql"));
  await pg.exec(readMigration("0007_notifications_and_fx_sync.sql"));
  await pg.exec(readMigration("0004_seed_verified_data.sql"));
  await pg.exec(readMigration("0008_catalogue_accuracy_and_urls.sql"));
  await pg.exec(readMigration("0009_catalogue_global_expansion.sql"));
  await pg.exec(readMigration("0010_catalogue_photo_coverage.sql"));
  await pg.exec(readMigration("20261224131652_secure_identity_and_document_storage.sql"));

  await pg.exec(`
    GRANT USAGE ON SCHEMA public TO avenir_student;
    GRANT USAGE ON SCHEMA auth TO avenir_student;
    GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO avenir_student;
    REVOKE ALL ON TABLE public.rate_limit_entries, public.external_auth_identities, public.document_payloads FROM avenir_student;
  `);

  process.env.AVENIR_DB_DRIVER = "postgres";
  setTestPgExecutorForTests(pg as unknown as PgQueryable);
  invalidateCatalogueCache();
  resetSeedStateForTests();
  resetDbCacheForTests();
});

afterAll(async () => {
  invalidateCatalogueCache();
  resetSeedStateForTests();
  setTestPgExecutorForTests(null);
  if (originalDriverEnv === undefined) {
    delete process.env.AVENIR_DB_DRIVER;
  } else {
    process.env.AVENIR_DB_DRIVER = originalDriverEnv;
  }
  await pg.close();
});

describe("PostgreSQL runtime & RLS integration suite (PGlite)", () => {
  it("verifies PostgreSQL schema, driver selection, and 250-program seed data", async () => {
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
    expect(scholarships.length).toBeGreaterThanOrEqual(64);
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

  it("executes full repository CRUD, atomic transactions, CHECK constraints, and DB rate limiting on PostgreSQL", async () => {
    const alice = await createUserAccount({
      email: "pg-alice@avenir.edu",
      password: "PasswordAlice1!",
      fullName: "PG Alice",
    });
    const bob = await createUserAccount({
      email: "pg-bob@avenir.edu",
      password: "PasswordBob1!",
      fullName: "PG Bob",
    });
    const admin = await createUserAccount({
      email: "pg-admin@avenir.edu",
      password: "PasswordAdmin1!",
      fullName: "PG Admin",
      role: "admin",
    });

    // Profile with JSONB notificationPreferences
    const updated = await updateUserProfile(alice.id, {
      gpaValue: 9.2,
      gpaScale: "10.0",
      targetCountries: ["switzerland", "netherlands"],
      notificationPreferences: { inAppDeadlines: true, emailDeadlines: true, leadDays: 14 },
    });
    expect(updated?.notificationPreferences.emailDeadlines).toBe(true);
    expect((await getUserProfile(alice.id))?.gpaValue).toBe(9.2);

    // Shortlists
    const shortlist = await upsertShortlistItem(alice.id, {
      programId: "prog-eth-msc-cs",
      priority: "high",
      notes: "PG note",
    });
    await patchShortlistItem(alice.id, shortlist.id, { isFavorite: true });
    expect((await listShortlists(alice.id))[0]?.isFavorite).toBe(true);
    expect(await deleteShortlistItem(bob.id, shortlist.id)).toBe(false);

    // Applications + tasks
    const app = await createApplication(alice.id, {
      programId: "prog-eth-msc-cs",
      stage: "preparing",
      targetIntake: "Autumn 2027",
    });
    const task = await addApplicationTask(alice.id, app.id, {
      title: "Finalize statement of purpose",
      dueDate: "2026-11-30",
    });
    expect(task).not.toBeNull();
    await patchApplicationTask(alice.id, app.id, task!.id, { completed: true });
    await patchApplication(alice.id, app.id, { stage: "submitted" });
    expect((await listApplications(alice.id))[0]?.stage).toBe("submitted");

    // Financial plans (INR + programDurationMonths)
    const plan = await saveFinancialPlan(alice.id, {
      programId: "prog-eth-msc-cs",
      title: "PG INR Scenario",
      currency: "INR",
      programDurationMonths: 24,
      tuitionConfirmed: 369600,
      tuitionIsConfirmed: true,
      accommodationEst: 900000,
      foodEst: 420000,
      transportEst: 100000,
      insuranceEst: 150000,
      visaEst: 42000,
      travelEst: 95000,
      otherEst: 50000,
      scholarshipOffset: 100000,
      notes: "Postgres INR plan",
    });
    expect(plan.currency).toBe("INR");
    expect(await listFinancialPlans(alice.id)).toHaveLength(1);
    expect(await deleteFinancialPlan(bob.id, plan.id)).toBe(false);

    // Roadmap milestones
    const roadmap = await regenerateUserRoadmap(alice.id);
    expect(roadmap.length).toBeGreaterThan(0);
    const milestone = await createRoadmapMilestone(alice.id, {
      programId: "prog-eth-msc-cs",
      category: "visa_preparation",
      title: "Collect cantonal permit forms",
      description: "Official Swiss migration checklist",
      dueDate: "2027-06-01",
      isAutoGenerated: false,
    });
    await patchRoadmapMilestone(alice.id, milestone.id, { status: "in_progress" });
    expect(
      (await listRoadmapMilestones(alice.id)).find((m) => m.id === milestone.id)?.status,
    ).toBe("in_progress");
    expect(await deleteRoadmapMilestone(bob.id, milestone.id)).toBe(false);
    expect(await deleteRoadmapMilestone(alice.id, milestone.id)).toBe(true);

    // Documents & Saved filters
    const doc = await insertStudentDocument({
      id: "doc-pg-1",
      userId: alice.id,
      applicationId: app.id,
      category: "transcript",
      originalFilename: "pg-transcript.pdf",
      storagePath: `${alice.id}/doc-pg-1.pdf`,
      mimeType: "application/pdf",
      sizeBytes: 512,
      notes: "PG private file",
    });
    expect(await listStudentDocuments(alice.id)).toHaveLength(1);
    expect(await getOwnedDocumentRecord(bob.id, doc.id)).toBeNull();
    expect(await deleteStudentDocumentRecord(alice.id, doc.id)).toBe(`${alice.id}/doc-pg-1.pdf`);

    const saved = await createSavedFilter(alice.id, "PG Master Filter", JSON.stringify({ degree: "master" }));
    expect(await listSavedFilters(alice.id)).toHaveLength(1);
    expect(await deleteSavedFilter(alice.id, saved.id)).toBe(true);

    // Admin verification + cache invalidation
    await adminMarkProgramVerified(admin.id, "prog-eth-msc-cs", "verified", "PG verified");
    expect((await getProgramBySlug("eth-msc-computer-science"))?.program.verificationStatus).toBe("verified");

    // Atomic transaction rollback verification
    const client = getDbClient();
    await expect(
      client.transaction(async (tx) => {
        await tx.execute(
          "INSERT INTO saved_filters (id, user_id, name, query_json) VALUES ($1, $2, $3, $4)",
          ["sf-rollback-test", alice.id, "ShouldRollback", "{}"],
        );
        throw new Error("Simulated transaction failure");
      }),
    ).rejects.toThrow("Simulated transaction failure");
    expect((await listSavedFilters(alice.id)).some((f) => f.id === "sf-rollback-test")).toBe(false);

    // CHECK constraint enforcement (invalid application stage)
    await expect(
      client.execute(
        "INSERT INTO applications (id, user_id, program_id, stage) VALUES ($1, $2, $3, $4)",
        ["app-bad-stage", alice.id, "prog-eth-msc-cs", "not_a_real_stage"],
      ),
    ).rejects.toThrow();

    // Distributed PostgreSQL rate limit atomic UPSERT
    await resetRateLimitsForTests();
    const rlKey = "pg-int:rl";
    expect((await checkRateLimit(rlKey, 2, 60_000)).allowed).toBe(true);
    expect((await checkRateLimit(rlKey, 2, 60_000)).allowed).toBe(true);
    const blocked = await checkRateLimit(rlKey, 2, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    // Clean up non-RLS entities
    expect(await deleteApplication(alice.id, app.id)).toBe(true);
    expect(await deleteFinancialPlan(alice.id, plan.id)).toBe(true);
    expect(await deleteShortlistItem(alice.id, shortlist.id)).toBe(true);
  });

  it("enforces real PostgreSQL Row-Level Security across two distinct user UUIDs", async () => {
    const userAId = crypto.randomUUID();
    const userBId = crypto.randomUUID();

    await pg.query(
      "INSERT INTO public.users (id, email, full_name, role) VALUES ($1, $2, $3, 'student'), ($4, $5, $6, 'student')",
      [userAId, "rls-a@avenir.edu", "RLS User A", userBId, "rls-b@avenir.edu", "RLS User B"],
    );

    await pg.query(
      `INSERT INTO public.shortlists (id, user_id, program_id, priority, is_favorite, notes)
       VALUES ($1, $2, 'prog-eth-msc-cs', 'high', TRUE, 'User A private shortlist')`,
      ["sl-rls-a", userAId],
    );
    await pg.query(
      `INSERT INTO public.applications (id, user_id, program_id, stage, target_intake, notes)
       VALUES ($1, $2, 'prog-eth-msc-cs', 'preparing', 'Autumn 2027', 'User A private application')`,
      ["app-rls-a", userAId],
    );
    await pg.query(
      `INSERT INTO public.documents (id, user_id, application_id, category, original_filename, storage_path, mime_type, size_bytes)
       VALUES ($1, $2, $3, 'transcript', 'secret-a.pdf', $4, 'application/pdf', 120)`,
      ["doc-rls-a", userAId, "app-rls-a", `${userAId}/secret-a.pdf`],
    );
    await pg.query(
      `INSERT INTO public.financial_plans (id, user_id, program_id, title, currency, program_duration_months, tuition_confirmed, tuition_is_confirmed)
       VALUES ($1, $2, 'prog-eth-msc-cs', 'User A Plan', 'INR', 24, 300000, TRUE)`,
      ["fp-rls-a", userAId],
    );
    await pg.query(
      `INSERT INTO public.roadmap_milestones (id, user_id, program_id, category, title, description, status)
       VALUES ($1, $2, 'prog-eth-msc-cs', 'visa_preparation', 'User A Milestone', 'Private', 'pending')`,
      ["rm-rls-a", userAId],
    );

    // Query as User A under non-superuser role avenir_student
    await pg.exec("BEGIN");
    await pg.exec(`SET LOCAL ROLE avenir_student; SET LOCAL "request.jwt.claim.sub" = '${userAId}';`);
    const aShortlists = await pg.query<{ id: string }>("SELECT id FROM public.shortlists");
    const aApps = await pg.query<{ id: string }>("SELECT id FROM public.applications");
    const aDocs = await pg.query<{ id: string }>("SELECT id FROM public.documents");
    const aPlans = await pg.query<{ id: string }>("SELECT id FROM public.financial_plans");
    const aMilestones = await pg.query<{ id: string }>("SELECT id FROM public.roadmap_milestones");
    await pg.exec("COMMIT");

    expect(aShortlists.rows.map((r) => r.id)).toContain("sl-rls-a");
    expect(aApps.rows.map((r) => r.id)).toContain("app-rls-a");
    expect(aDocs.rows.map((r) => r.id)).toContain("doc-rls-a");
    expect(aPlans.rows.map((r) => r.id)).toContain("fp-rls-a");
    expect(aMilestones.rows.map((r) => r.id)).toContain("rm-rls-a");

    // Query as User B under non-superuser role avenir_student -> RLS MUST hide all User A rows & block mutations
    await pg.exec("BEGIN");
    await pg.exec(`SET LOCAL ROLE avenir_student; SET LOCAL "request.jwt.claim.sub" = '${userBId}';`);
    const bShortlists = await pg.query<{ id: string }>(
      "SELECT id FROM public.shortlists WHERE id = 'sl-rls-a'",
    );
    const bApps = await pg.query<{ id: string }>(
      "SELECT id FROM public.applications WHERE id = 'app-rls-a'",
    );
    const bDocs = await pg.query<{ id: string }>(
      "SELECT id FROM public.documents WHERE id = 'doc-rls-a'",
    );
    const bPlans = await pg.query<{ id: string }>(
      "SELECT id FROM public.financial_plans WHERE id = 'fp-rls-a'",
    );
    const bMilestones = await pg.query<{ id: string }>(
      "SELECT id FROM public.roadmap_milestones WHERE id = 'rm-rls-a'",
    );
    const bDeleteRes = await pg.query("DELETE FROM public.documents WHERE id = 'doc-rls-a'");
    await pg.exec("COMMIT");

    expect(bShortlists.rows).toHaveLength(0);
    expect(bApps.rows).toHaveLength(0);
    expect(bDocs.rows).toHaveLength(0);
    expect(bPlans.rows).toHaveLength(0);
    expect(bMilestones.rows).toHaveLength(0);
    expect(bDeleteRes.affectedRows ?? 0).toBe(0);

    // Rate limit table has RLS enabled with no client policies -> completely inaccessible to avenir_student
    await pg.exec("BEGIN");
    await pg.exec(`SET LOCAL ROLE avenir_student; SET LOCAL "request.jwt.claim.sub" = '${userBId}';`);
    await expect(pg.query("SELECT * FROM public.rate_limit_entries")).rejects.toThrow();
    await pg.exec("ROLLBACK");
  });
});
