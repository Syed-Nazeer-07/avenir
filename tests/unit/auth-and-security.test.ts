import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createPkcePair, verifyOAuthStateEqual } from "@/lib/auth/oauth";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import {
  consumePasswordResetToken,
  createPasswordResetToken,
  sanitizeRedirectPath,
} from "@/lib/auth/session";
import { syncExchangeRates, getLatestFxSyncRun } from "@/lib/currency/sync";
import { invalidateCatalogueCache } from "@/lib/db/cache";
import { resetSeedStateForTests } from "@/lib/db/seed";
import { resetDbCacheForTests } from "@/lib/db/sqlite";
import { createUserAccount, ensureLocalUserForExternalAuth, ExternalAccountConflictError, hasExternalSignIn, updateUserProfile } from "@/lib/db/repositories/users";
import {
  createApplication,
  createRoadmapMilestone,
  deleteApplication,
  deleteShortlistItem,
  getOwnedDocumentRecord,
  insertStudentDocument,
  upsertShortlistItem,
} from "@/lib/db/repositories/workspace";
import {
  dispatchDueDeadlineNotifications,
  listUserNotifications,
  markNotificationRead,
} from "@/lib/notifications/dispatcher";
import { validateDocumentFile } from "@/lib/storage/documents";

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "avenir-unit-"));
const tmpDbPath = path.join(tmpDir, "test.db");

beforeAll(() => {
  process.env.AVENIR_DB_PATH = tmpDbPath;
  process.env.AVENIR_STORAGE_DIR = path.join(tmpDir, "storage");
  resetDbCacheForTests();
});

  afterAll(() => {
  invalidateCatalogueCache();
  resetSeedStateForTests();
  resetDbCacheForTests();
  delete process.env.AVENIR_DB_PATH;
  delete process.env.AVENIR_STORAGE_DIR;
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

describe("Password hashing, reset tokens, and document security", () => {
  it("hashes and verifies passwords with scrypt timingSafeEqual", () => {
    const hash = hashPassword("CorrectHorse2026!");
    expect(hash).toContain(":");
    expect(verifyPassword("CorrectHorse2026!", hash)).toBe(true);
    expect(verifyPassword("WrongPassword", hash)).toBe(false);
    expect(verifyPassword("CorrectHorse2026!", null)).toBe(false);
  });

  it("enforces single-use password reset token consumption", async () => {
    const user = await createUserAccount({
      email: "reset-user@avenir.edu",
      password: "InitialPassword1!",
      fullName: "Reset Test",
    });

    const reset = await createPasswordResetToken(user.email);
    expect(reset).not.toBeNull();

    const firstUse = await consumePasswordResetToken(
      reset!.rawToken,
      hashPassword("UpdatedPass99!"),
    );
    expect(firstUse).toBe(true);

    // Token must be single-use
    const secondUse = await consumePasswordResetToken(
      reset!.rawToken,
      hashPassword("AnotherPass88!"),
    );
    expect(secondUse).toBe(false);
  });

  it("requires explicit same-account linking instead of merging password accounts by email", async () => {
    const local = await createUserAccount({
      email: "link-test@avenir.edu", password: "LinkPass123!", fullName: "Link test",
    });
    const identity = { id: "google-link-test", email: local.email, fullName: "Google test" };
    await expect(ensureLocalUserForExternalAuth(identity)).rejects.toBeInstanceOf(ExternalAccountConflictError);
    await expect(ensureLocalUserForExternalAuth({ ...identity, linkToUserId: "another-user" })).rejects.toBeInstanceOf(ExternalAccountConflictError);
    expect(await hasExternalSignIn(local.id)).toBe(false);
    expect((await ensureLocalUserForExternalAuth({...identity, linkToUserId: local.id})).id).toBe(local.id);
    expect(await hasExternalSignIn(local.id)).toBe(true);
    expect((await ensureLocalUserForExternalAuth(identity)).id).toBe(local.id);
    await expect(ensureLocalUserForExternalAuth({...identity, linkToUserId: "another-user"})).rejects.toBeInstanceOf(ExternalAccountConflictError);
    const newUser = await ensureLocalUserForExternalAuth({ id: "google-new-test", email: "new-google@avenir.edu", fullName: "New Google" });
    expect(newUser.password_hash).toBeNull();
    expect(await createPasswordResetToken(newUser.email)).toBeNull();
  });

  it("invalidates all outstanding reset links after a successful reset", async () => {
    const local = await createUserAccount({ email: "reset-concurrent@avenir.edu", password: "InitialPass123!", fullName: "Reset tests" });
    const one = await createPasswordResetToken(local.email);
    const two = await createPasswordResetToken(local.email);
    expect(one && two).toBeTruthy();
    const outcomes = await Promise.all([one, two].map((token) => consumePasswordResetToken(token!.rawToken, hashPassword("NewPassword123!"))));
    expect(outcomes.filter(Boolean)).toHaveLength(1);
  });

  it("validates uploaded document extensions and magic bytes strictly", () => {
    const validPdf = validateDocumentFile({
      filename: "transcript.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.7\n1 0 obj\n<<>>\nendobj\n", "ascii"),
    });
    expect(validPdf.ok).toBe(true);

    const spoofedPdf = validateDocumentFile({
      filename: "malicious.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("MZ<html><script>alert(1)</script></html>", "ascii"),
    });
    expect(spoofedPdf.ok).toBe(false);

    const exeUpload = validateDocumentFile({
      filename: "payload.exe",
      mimeType: "application/octet-stream",
      buffer: Buffer.from("MZ...", "ascii"),
    });
    expect(exeUpload.ok).toBe(false);
  });

  it("prevents cross-user access to documents, shortlists, and applications", async () => {
    const alice = await createUserAccount({
      email: "alice@avenir.edu",
      password: "PasswordAlice1!",
      fullName: "Alice",
    });
    const bob = await createUserAccount({
      email: "bob@avenir.edu",
      password: "PasswordBob1!",
      fullName: "Bob",
    });

    const aliceShortlist = await upsertShortlistItem(alice.id, {
      programId: "prog-eth-msc-cs",
      priority: "high",
      notes: "Alice private note",
    });
    expect(await deleteShortlistItem(bob.id, aliceShortlist.id)).toBe(false);

    const aliceApp = await createApplication(alice.id, {
      programId: "prog-eth-msc-cs",
      stage: "preparing",
      targetIntake: "Autumn 2027",
    });
    expect(await deleteApplication(bob.id, aliceApp.id)).toBe(false);

    const aliceDoc = await insertStudentDocument({
      id: "doc-alice-1",
      userId: alice.id,
      applicationId: aliceApp.id,
      category: "transcript",
      originalFilename: "alice-transcript.pdf",
      storagePath: `${alice.id}/doc-alice-1.pdf`,
      mimeType: "application/pdf",
      sizeBytes: 128,
      notes: "Confidential",
    });

    expect(await getOwnedDocumentRecord(alice.id, aliceDoc.id)).not.toBeNull();
    expect(await getOwnedDocumentRecord(bob.id, aliceDoc.id)).toBeNull();
  });

  it("generates RFC 7636 S256 PKCE pairs, verifies OAuth state in constant time, and sanitizes redirects", () => {
    const first = createPkcePair();
    const second = createPkcePair();
    expect(first.method).toBe("S256");
    expect(first.codeVerifier.length).toBeGreaterThanOrEqual(43);
    expect(first.codeVerifier).not.toBe(second.codeVerifier);
    const expectedChallenge = createHash("sha256").update(first.codeVerifier).digest("base64url");
    expect(first.codeChallenge).toBe(expectedChallenge);

    expect(verifyOAuthStateEqual("state-token-1234", "state-token-1234")).toBe(true);
    expect(verifyOAuthStateEqual("state-token-1234", "state-token-1235")).toBe(false);
    expect(verifyOAuthStateEqual("short", "longer-state")).toBe(false);
    expect(verifyOAuthStateEqual("", "")).toBe(false);
    expect(verifyOAuthStateEqual(null, "abc")).toBe(false);

    expect(sanitizeRedirectPath("/discover?country=germany")).toBe("/discover?country=germany");
    expect(sanitizeRedirectPath("//evil.example/steal")).toBe("/dashboard");
    expect(sanitizeRedirectPath("/\\evil.example")).toBe("/dashboard");
    expect(sanitizeRedirectPath("https://evil.example/phish")).toBe("/dashboard");
    expect(sanitizeRedirectPath("/auth")).toBe("/dashboard");
    expect(sanitizeRedirectPath("/auth/reset-password?token=x")).toBe("/dashboard");
    expect(sanitizeRedirectPath("/discover\u0000injected")).toBe("/dashboard");
  });

  it("dispatches deadline notifications with deduplication, retry backoff, and owner-only mark-read", async () => {
    const student = await createUserAccount({
      email: "notif-student@avenir.edu",
      password: "PasswordNotif1!",
      fullName: "Notif Student",
    });
    const bystander = await createUserAccount({
      email: "notif-other@avenir.edu",
      password: "PasswordOther1!",
      fullName: "Notif Bystander",
    });

    await updateUserProfile(student.id, {
      notificationPreferences: { inAppDeadlines: true, emailDeadlines: true, leadDays: 14 },
    });

    const baseNow = new Date("2026-10-01T10:00:00.000Z");
    const dueDate = "2026-10-08";
    await createRoadmapMilestone(student.id, {
      programId: "prog-eth-msc-cs",
      category: "university_applications",
      title: "Submit ETH Zurich Fall documents",
      description: "Upload final transcripts before cutoff.",
      dueDate,
      isAutoGenerated: false,
    });

    let emailCalls = 0;
    const failingSummary = await dispatchDueDeadlineNotifications({
      userId: student.id,
      now: baseNow,
      sendEmailFn: async () => {
        emailCalls++;
        return { delivered: false, mode: "smtp", error: "Temporary SMTP 421" };
      },
    });
    expect(failingSummary.inAppSent).toBe(1);
    expect(failingSummary.emailFailed).toBe(1);
    expect(failingSummary.emailSent).toBe(0);
    expect(emailCalls).toBe(1);

    // Immediate rerun is deduplicated by in_app dedupe_key and retry backoff window
    const backoffSummary = await dispatchDueDeadlineNotifications({
      userId: student.id,
      now: new Date("2026-10-01T10:05:00.000Z"),
      sendEmailFn: async () => {
        emailCalls++;
        return { delivered: true, mode: "smtp" };
      },
    });
    expect(backoffSummary.inAppDeduplicated).toBe(1);
    expect(backoffSummary.emailDeduplicated).toBe(1);
    expect(emailCalls).toBe(1);

    // After 15m backoff elapses, email retry succeeds without duplicating in-app delivery
    const retrySummary = await dispatchDueDeadlineNotifications({
      userId: student.id,
      now: new Date("2026-10-01T10:16:00.000Z"),
      sendEmailFn: async () => {
        emailCalls++;
        return { delivered: true, mode: "smtp" };
      },
    });
    expect(retrySummary.inAppDeduplicated).toBe(1);
    expect(retrySummary.emailSent).toBe(1);
    expect(emailCalls).toBe(2);

    const inbox = await listUserNotifications(student.id);
    expect(inbox).toHaveLength(1);
    expect(inbox[0]?.readAt).toBeNull();
    expect(await markNotificationRead(bystander.id, inbox[0]!.id)).toBe(false);
    expect(await markNotificationRead(student.id, inbox[0]!.id)).toBe(true);
    expect((await listUserNotifications(student.id))[0]?.readAt).not.toBeNull();
  });

  it("syncs exchange rates with schema validation, fallback provider, and cached preservation on error", async () => {
    const okFetch: typeof fetch = async (input) => {
      const url = String(input);
      if (url.includes("frankfurter")) {
        return new Response(
          JSON.stringify({
            date: "2026-12-18",
            rates: {
              EUR: 0.94,
              GBP: 0.79,
              CAD: 1.42,
              CHF: 0.89,
              AUD: 1.56,
              SGD: 1.35,
              SEK: 10.9,
              JPY: 154.2,
              INR: 84.95,
            },
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }
      return new Response("unexpected", { status: 500 });
    };

    const synced = await syncExchangeRates({ fetchImpl: okFetch });
    expect(synced.ok).toBe(true);
    expect(synced.provider).toBe("Frankfurter / ECB Reference Feed");
    expect(synced.rateDate).toBe("2026-12-18");
    expect(synced.ratesUpdated).toBe(10);
    expect(synced.fallbackUsed).toBe(false);
    expect(synced.rates.INR.rateFromUsd).toBe(84.95);
    expect((await getLatestFxSyncRun())?.status).toBe("succeeded");

    const fallbackFetch: typeof fetch = async (input) => {
      const url = String(input);
      if (url.includes("frankfurter")) {
        return new Response("upstream down", { status: 503 });
      }
      return new Response(
        JSON.stringify({
          time_last_update_utc: "Sat, 19 Dec 2026 00:00:01 +0000",
          rates: {
            EUR: 0.95,
            GBP: 0.8,
            CAD: 1.43,
            CHF: 0.9,
            AUD: 1.57,
            SGD: 1.36,
            SEK: 11.0,
            JPY: 155.0,
            INR: 85.1,
          },
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    };
    const fallbackSynced = await syncExchangeRates({ fetchImpl: fallbackFetch });
    expect(fallbackSynced.ok).toBe(true);
    expect(fallbackSynced.provider).toBe("Open ExchangeRate-API Reference Feed");
    expect(fallbackSynced.rates.INR.rateFromUsd).toBe(85.1);

    const bothFailFetch: typeof fetch = async () => new Response("bad payload", { status: 502 });
    const failedSynced = await syncExchangeRates({ fetchImpl: bothFailFetch });
    expect(failedSynced.ok).toBe(false);
    expect(failedSynced.fallbackUsed).toBe(true);
    expect(failedSynced.rates.INR.rateFromUsd).toBe(85.1);
    expect((await getLatestFxSyncRun())?.status).toBe("failed");
  });
});
