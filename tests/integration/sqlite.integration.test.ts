// @vitest-environment node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { setTestPgExecutorForTests } from "@/lib/db/postgres";
import { invalidateCatalogueCache } from "@/lib/db/cache";
import { resetSeedStateForTests } from "@/lib/db/seed";
import { resetDbCacheForTests } from "@/lib/db/sqlite";
import {
  getAllCountries,
  getAllScholarships,
  getAllUniversities,
  getProgramBySlug,
  searchProgramsPaginated,
} from "@/lib/db/repositories/catalogue";
import { adminMarkProgramVerified } from "@/lib/db/repositories/admin";
import { createUserAccount, getUserProfile, updateUserProfile } from "@/lib/db/repositories/users";
import {
  addApplicationTask,
  createApplication,
  createRoadmapMilestone,
  createSavedFilter,
  deleteApplication,
  deleteApplicationTask,
  deleteFinancialPlan,
  deleteRoadmapMilestone,
  deleteSavedFilter,
  deleteShortlistItem,
  deleteStudentDocumentRecord,
  getOwnedDocumentRecord,
  insertStudentDocument,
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

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "avenir-sqlite-int-"));

beforeAll(() => {
  setTestPgExecutorForTests(null);
  process.env.AVENIR_DB_DRIVER = "sqlite";
  process.env.AVENIR_DB_PATH = path.join(tmpDir, "avenir-sqlite.db");
  process.env.AVENIR_STORAGE_DIR = path.join(tmpDir, "storage");
  invalidateCatalogueCache();
  resetSeedStateForTests();
  resetDbCacheForTests();
});

afterAll(() => {
  invalidateCatalogueCache();
  resetSeedStateForTests();
  resetDbCacheForTests();
  delete process.env.AVENIR_DB_DRIVER;
  delete process.env.AVENIR_DB_PATH;
  delete process.env.AVENIR_STORAGE_DIR;
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

describe("SQLite runtime integration suite", () => {
  it("seeds catalogue and executes server-side paginated filtering cleanly", async () => {
    const [countries, universities, scholarships, paginated] = await Promise.all([
      getAllCountries(),
      getAllUniversities(),
      getAllScholarships(),
      searchProgramsPaginated({ country: "switzerland", degree: "master" }, 1, 10),
    ]);

    expect(countries).toHaveLength(16);
    expect(universities).toHaveLength(60);
    expect(countries.every((country) => country.heroImage.startsWith("/images/destinations/"))).toBe(true);
    expect(universities.every((university) => university.heroImage.startsWith("/images/universities/"))).toBe(true);
    expect(scholarships.length).toBeGreaterThanOrEqual(64);
    expect(paginated.total).toBeGreaterThanOrEqual(4);
    expect(paginated.items.length).toBeGreaterThanOrEqual(4);
    expect(paginated.items.every((i) => i.country.slug === "switzerland")).toBe(true);
  });

  it("persists full user workspace lifecycle and enforces ownership boundaries", async () => {
    const student = await createUserAccount({
      email: "sqlite-student@avenir.edu",
      password: "PasswordSqlite1!",
      fullName: "SQLite Student",
    });
    const otherStudent = await createUserAccount({
      email: "sqlite-other@avenir.edu",
      password: "PasswordOther1!",
      fullName: "Other Student",
    });
    const admin = await createUserAccount({
      email: "sqlite-admin@avenir.edu",
      password: "PasswordAdmin1!",
      fullName: "SQLite Steward",
      role: "admin",
    });

    const updatedProfile = await updateUserProfile(student.id, {
      gpaValue: 3.85,
      gpaScale: "4.0",
      targetCountries: ["switzerland", "germany"],
      notificationPreferences: { inAppDeadlines: true, emailDeadlines: true, leadDays: 21 },
    });
    expect(updatedProfile?.notificationPreferences.leadDays).toBe(21);
    expect((await getUserProfile(student.id))?.targetCountries).toContain("switzerland");

    // Shortlists
    const shortlist = await upsertShortlistItem(student.id, {
      programId: "prog-eth-msc-cs",
      priority: "high",
      notes: "Primary Swiss option",
    });
    expect(await listShortlists(student.id)).toHaveLength(1);
    const patchedShortlist = await patchShortlistItem(student.id, shortlist.id, { isFavorite: true });
    expect(patchedShortlist?.isFavorite).toBe(true);
    expect(await deleteShortlistItem(otherStudent.id, shortlist.id)).toBe(false);

    // Applications + tasks
    const app = await createApplication(student.id, {
      programId: "prog-eth-msc-cs",
      stage: "preparing",
      targetIntake: "Autumn 2027",
    });
    const task = await addApplicationTask(student.id, app.id, {
      title: "Send GRE official score",
      dueDate: "2026-11-15",
    });
    expect(task).not.toBeNull();
    expect(await addApplicationTask(otherStudent.id, app.id, { title: "Unauthorized" })).toBeNull();
    const toggledTask = await patchApplicationTask(student.id, app.id, task!.id, {
      completed: true,
    });
    expect(toggledTask?.completed).toBe(true);
    await patchApplication(student.id, app.id, { stage: "ready_to_apply" });
    expect((await listApplications(student.id))[0]?.stage).toBe("ready_to_apply");

    // Financial plans (INR + programDurationMonths)
    const plan = await saveFinancialPlan(student.id, {
      programId: "prog-eth-msc-cs",
      title: "ETH INR Budget",
      currency: "INR",
      programDurationMonths: 24,
      tuitionConfirmed: 369600,
      tuitionIsConfirmed: true,
      accommodationEst: 960000,
      foodEst: 480000,
      transportEst: 120000,
      insuranceEst: 160000,
      visaEst: 42000,
      travelEst: 95000,
      otherEst: 60000,
      scholarshipOffset: 200000,
      notes: "Phase 3 multi-year INR scenario",
    });
    expect(plan.currency).toBe("INR");
    expect(plan.programDurationMonths).toBe(24);
    expect(await listFinancialPlans(student.id)).toHaveLength(1);
    expect(await deleteFinancialPlan(otherStudent.id, plan.id)).toBe(false);

    // Roadmap milestones
    const generated = await regenerateUserRoadmap(student.id);
    expect(generated.length).toBeGreaterThan(0);
    const customMilestone = await createRoadmapMilestone(student.id, {
      programId: "prog-eth-msc-cs",
      category: "university_applications",
      title: "Upload certified diploma copy",
      description: "Final official scan before cutoff",
      dueDate: "2026-12-10",
      isAutoGenerated: false,
    });
    await patchRoadmapMilestone(student.id, customMilestone.id, { status: "completed" });
    expect(
      (await listRoadmapMilestones(student.id)).find((m) => m.id === customMilestone.id)?.status,
    ).toBe("completed");
    expect(await deleteRoadmapMilestone(otherStudent.id, customMilestone.id)).toBe(false);
    expect(await deleteRoadmapMilestone(student.id, customMilestone.id)).toBe(true);

    // Documents & Saved filters
    const doc = await insertStudentDocument({
      id: "doc-sqlite-1",
      userId: student.id,
      applicationId: app.id,
      category: "transcript",
      originalFilename: "transcript.pdf",
      storagePath: `${student.id}/doc-sqlite-1.pdf`,
      mimeType: "application/pdf",
      sizeBytes: 256,
      notes: "Verified scan",
    });
    expect(await getOwnedDocumentRecord(otherStudent.id, doc.id)).toBeNull();
    expect(await listStudentDocuments(student.id)).toHaveLength(1);
    expect(await deleteStudentDocumentRecord(student.id, doc.id)).toBe(`${student.id}/doc-sqlite-1.pdf`);

    const saved = await createSavedFilter(student.id, "Swiss CS", JSON.stringify({ country: "switzerland" }));
    expect(await listSavedFilters(student.id)).toHaveLength(1);
    expect(await deleteSavedFilter(otherStudent.id, saved.id)).toBe(false);
    expect(await deleteSavedFilter(student.id, saved.id)).toBe(true);

    // Cleanup remaining user-owned entities cleanly
    expect(await deleteApplicationTask(student.id, app.id, task!.id)).toBe(true);
    expect(await deleteApplication(student.id, app.id)).toBe(true);
    expect(await deleteFinancialPlan(student.id, plan.id)).toBe(true);
    expect(await deleteShortlistItem(student.id, shortlist.id)).toBe(true);

    // Admin catalogue steward verification + cache invalidation
    await adminMarkProgramVerified(
      admin.id,
      "prog-eth-msc-cs",
      "verified",
      "Checked official ETH registry",
    );
    const reloaded = await getProgramBySlug("eth-msc-computer-science");
    expect(reloaded?.program.verificationStatus).toBe("verified");

    // DB-backed rate limit persistence
    await resetRateLimitsForTests();
    const key = "sqlite-int:rl";
    expect((await checkRateLimit(key, 2, 60_000)).allowed).toBe(true);
    expect((await checkRateLimit(key, 2, 60_000)).allowed).toBe(true);
    expect((await checkRateLimit(key, 2, 60_000)).allowed).toBe(false);
  });
});
