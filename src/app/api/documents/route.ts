import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, requireApiUser } from "@/lib/api/http";
import {
  insertStudentDocument,
  listStudentDocuments,
} from "@/lib/db/repositories/workspace";
import { checkRateLimit, rateLimitErrorResponse } from "@/lib/security/rate-limit";
import {
  saveUserDocumentFile,
  validateDocumentFile,
} from "@/lib/storage/documents";
import {
  shouldUseSupabaseStorage,
  uploadPrivateSupabaseDocument,
} from "@/lib/storage/supabase-storage";
import type { DocumentCategory } from "@/types/domain";

const categorySchema = z.enum([
  "transcript",
  "sop",
  "lor",
  "resume",
  "exam_score",
  "application_doc",
]);

export async function GET() {
  const auth = await requireApiUser();
  if (auth.errorResponse) return auth.errorResponse;
  return NextResponse.json({ items: await listStudentDocuments(auth.user.id) });
}

export async function POST(request: Request) {
  const auth = await requireApiUser();
  if (auth.errorResponse) return auth.errorResponse;

  const rl = await checkRateLimit(`docs:upload:${auth.user.id}`, 30, 5 * 60_000);
  if (!rl.allowed) {
    return rateLimitErrorResponse(rl.retryAfterSeconds);
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return jsonError("Expected multipart form data upload.", 400);
  }

  const file = formData.get("file");
  if (!file || !(file instanceof File)) {
    return jsonError("Select a file to upload.", 400);
  }

  const categoryRaw = String(formData.get("category") ?? "application_doc");
  const parsedCategory = categorySchema.safeParse(categoryRaw);
  if (!parsedCategory.success) {
    return jsonError("Invalid document category.", 400);
  }

  const applicationIdRaw = formData.get("applicationId");
  const applicationId =
    typeof applicationIdRaw === "string" && applicationIdRaw.trim().length > 0
      ? applicationIdRaw.trim()
      : null;
  const notes = String(formData.get("notes") ?? "").slice(0, 500);

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const validation = validateDocumentFile({
    filename: file.name,
    mimeType: file.type,
    buffer,
  });
  if (!validation.ok) {
    return jsonError(validation.error, 400);
  }

  const docId = randomUUID();
  const relativeObjectPath = `${auth.user.id}/${docId}${validation.ext}`;

  try {
    let storagePath: string;
    if (shouldUseSupabaseStorage()) {
      const uploaded = await uploadPrivateSupabaseDocument({
        storagePath: relativeObjectPath,
        buffer,
        mimeType: validation.normalizedMime,
      });
      if (!uploaded.ok) {
        return jsonError(uploaded.error, 500);
      }
      storagePath = uploaded.objectPath;
    } else {
      storagePath = saveUserDocumentFile(auth.user.id, docId, validation.ext, buffer);
    }

    const created = await insertStudentDocument({
      id: docId,
      userId: auth.user.id,
      applicationId,
      category: parsedCategory.data as DocumentCategory,
      originalFilename: validation.safeName,
      storagePath,
      mimeType: validation.normalizedMime,
      sizeBytes: buffer.length,
      notes,
    });
    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : "Failed to save document.", 400);
  }
}
