import fs from "node:fs";
import path from "node:path";

export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_EXT_MIME: Record<string, string[]> = {
  ".pdf": ["application/pdf"],
  ".docx": [
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/zip",
    "application/octet-stream",
  ],
  ".png": ["image/png"],
  ".jpg": ["image/jpeg", "image/jpg"],
  ".jpeg": ["image/jpeg", "image/jpg"],
};

export function getStorageBaseDir(): string {
  const configured = process.env.AVENIR_STORAGE_DIR;
  if (configured) {
    return path.isAbsolute(configured)
      ? configured
      : path.join(/*turbopackIgnore: true*/ process.cwd(), configured);
  }
  return path.join(/*turbopackIgnore: true*/ process.cwd(), "data", "storage");
}

export function sanitizeFilename(rawName: string): string {
  const base = path.basename(rawName || "document").replace(/[^\w.\- ()]/g, "_");
  return base.slice(0, 120) || "document";
}

export function validateDocumentFile(params: {
  filename: string;
  mimeType: string;
  buffer: Buffer;
}): { ok: true; ext: string; normalizedMime: string; safeName: string } | { ok: false; error: string } {
  const safeName = sanitizeFilename(params.filename);
  const ext = path.extname(safeName).toLowerCase();

  if (!Object.prototype.hasOwnProperty.call(ALLOWED_EXT_MIME, ext)) {
    return {
      ok: false,
      error: "Unsupported file extension. Allowed formats: PDF, DOCX, PNG, JPG.",
    };
  }

  if (params.buffer.length === 0) {
    return { ok: false, error: "Uploaded file is empty." };
  }

  if (params.buffer.length > MAX_DOCUMENT_BYTES) {
    return { ok: false, error: "File exceeds the 10 MB limit." };
  }

  const normalizedInputMime = (params.mimeType || "").toLowerCase();
  const allowedMimes = ALLOWED_EXT_MIME[ext];
  if (normalizedInputMime && !allowedMimes.includes(normalizedInputMime)) {
    return { ok: false, error: `MIME type ${normalizedInputMime} does not match ${ext}.` };
  }

  // Magic-byte validation
  const buf = params.buffer;
  if (ext === ".pdf") {
    if (buf.subarray(0, 5).toString("ascii") !== "%PDF-") {
      return { ok: false, error: "Invalid PDF file signature." };
    }
    return { ok: true, ext, normalizedMime: "application/pdf", safeName };
  }

  if (ext === ".docx") {
    if (!(buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04)) {
      return { ok: false, error: "Invalid DOCX archive signature." };
    }
    return {
      ok: true,
      ext,
      normalizedMime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      safeName,
    };
  }

  if (ext === ".png") {
    if (
      !(
        buf[0] === 0x89 &&
        buf[1] === 0x50 &&
        buf[2] === 0x4e &&
        buf[3] === 0x47 &&
        buf[4] === 0x0d &&
        buf[5] === 0x0a &&
        buf[6] === 0x1a &&
        buf[7] === 0x0a
      )
    ) {
      return { ok: false, error: "Invalid PNG image signature." };
    }
    return { ok: true, ext, normalizedMime: "image/png", safeName };
  }

  // .jpg / .jpeg
  if (!(buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff)) {
    return { ok: false, error: "Invalid JPEG image signature." };
  }
  return { ok: true, ext, normalizedMime: "image/jpeg", safeName };
}

export function saveUserDocumentFile(
  userId: string,
  docId: string,
  ext: string,
  buffer: Buffer,
): string {
  const baseDir = path.resolve(/*turbopackIgnore: true*/ getStorageBaseDir());
  const userFolder = path.resolve(/*turbopackIgnore: true*/ baseDir, userId);
  if (!userFolder.startsWith(baseDir + path.sep)) {
    throw new Error("Invalid user storage path");
  }
  fs.mkdirSync(userFolder, { recursive: true });
  const relativePath = path.join(userId, `${docId}${ext}`);
  const fullPath = path.resolve(/*turbopackIgnore: true*/ baseDir, relativePath);
  if (!fullPath.startsWith(userFolder + path.sep)) {
    throw new Error("Invalid document path");
  }
  fs.writeFileSync(/*turbopackIgnore: true*/ fullPath, buffer);
  return relativePath;
}

export function readUserDocumentFile(storagePath: string): Buffer | null {
  const baseDir = path.resolve(/*turbopackIgnore: true*/ getStorageBaseDir());
  const fullPath = path.resolve(/*turbopackIgnore: true*/ baseDir, storagePath);
  if (!fullPath.startsWith(baseDir + path.sep)) {
    return null;
  }
  if (!fs.existsSync(/*turbopackIgnore: true*/ fullPath)) return null;
  return fs.readFileSync(/*turbopackIgnore: true*/ fullPath);
}

export function deleteUserDocumentFile(storagePath: string): void {
  const baseDir = path.resolve(/*turbopackIgnore: true*/ getStorageBaseDir());
  const fullPath = path.resolve(/*turbopackIgnore: true*/ baseDir, storagePath);
  if (!fullPath.startsWith(baseDir + path.sep)) return;
  if (fs.existsSync(/*turbopackIgnore: true*/ fullPath)) {
    fs.unlinkSync(/*turbopackIgnore: true*/ fullPath);
  }
}
