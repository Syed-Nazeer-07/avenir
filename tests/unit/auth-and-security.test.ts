import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import {
  consumePasswordResetToken,
  createPasswordResetToken,
} from "@/lib/auth/session";
import { resetDbCacheForTests } from "@/lib/db/sqlite";
import { createUserAccount } from "@/lib/db/repositories/users";
import {
  createApplication,
  deleteApplication,
  deleteShortlistItem,
  getOwnedDocumentRecord,
  insertStudentDocument,
  upsertShortlistItem,
} from "@/lib/db/repositories/workspace";
import { validateDocumentFile } from "@/lib/storage/documents";

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "avenir-unit-"));
const tmpDbPath = path.join(tmpDir, "test.db");

beforeAll(() => {
  process.env.AVENIR_DB_PATH = tmpDbPath;
  process.env.AVENIR_STORAGE_DIR = path.join(tmpDir, "storage");
  resetDbCacheForTests();
});

afterAll(() => {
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
});
