import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, requireApiUser } from "@/lib/api/http";
import { insertStudentDocument, listStudentDocuments } from "@/lib/db/repositories/workspace";
import { checkRateLimit, rateLimitErrorResponse } from "@/lib/security/rate-limit";
import { deleteUserDocumentFile, saveUserDocumentFile, validateDocumentFile } from "@/lib/storage/documents";
import { deletePrivateSupabaseDocument, uploadPrivateSupabaseDocument } from "@/lib/storage/supabase-storage";
import { getDocumentStoragePolicy } from "@/lib/storage/mode";
import { DocumentQuotaError } from "@/lib/storage/policy";

const categorySchema = z.enum(["transcript", "sop", "lor", "resume", "exam_score", "application_doc"]);

export async function GET() {
  const auth = await requireApiUser();
  if (auth.errorResponse) return auth.errorResponse;
  return NextResponse.json({ items: await listStudentDocuments(auth.user.id) }, {headers: {"Cache-Control": "private, no-store"}});
}

export async function POST(request: Request) {
  const auth = await requireApiUser();
  if (auth.errorResponse) return auth.errorResponse;
  const policy = getDocumentStoragePolicy();
  if (policy.mode === "unavailable") return jsonError("Private file storage is not configured.", 503);

  const rate = await checkRateLimit(`docs:upload:${auth.user.id}`, 30, 5 * 60_000);
  if (!rate.allowed) return rateLimitErrorResponse(rate.retryAfterSeconds);

  if (Number(request.headers.get("content-length")) > policy.maximumBytes + 64 * 1024) {
    return jsonError(`File exceeds the ${policy.maximumBytes / 1048576} MB upload limit.`, 413);
  }
  let formData: FormData;
  try { formData = await request.formData(); }
  catch { return jsonError("Expected multipart form data upload.", 400); }

  const file = formData.get("file");
  if (!(file instanceof File)) return jsonError("Select a file to upload.", 400);
  if (file.size > policy.maximumBytes) return jsonError(`File exceeds the ${policy.maximumBytes / 1048576} MB upload limit.`, 413);
  const category = categorySchema.safeParse(String(formData.get("category") ?? "application_doc"));
  if (!category.success) return jsonError("Invalid document category.", 400);
  const applicationIdRaw = formData.get("applicationId");
  const applicationId = typeof applicationIdRaw === "string" && applicationIdRaw.trim() ? applicationIdRaw.trim() : null;
  const notes = String(formData.get("notes") ?? "").slice(0, 500);
  const buffer = Buffer.from(await file.arrayBuffer());
  const validation = validateDocumentFile({ filename: file.name, mimeType: file.type, buffer });
  if (!validation.ok) return jsonError(validation.error, 400);

  const id = randomUUID();
  const relativeObjectPath = `${auth.user.id}/${id}${validation.ext}`;
  let savedPath: string | null = null;
  try {
    let storagePath: string;
    if (policy.mode === "database") {
      storagePath = `db:${id}`;
    } else if (policy.mode === "supabase") {
      const uploaded = await uploadPrivateSupabaseDocument({ storagePath: relativeObjectPath, buffer, mimeType: validation.normalizedMime });
      if (!uploaded.ok) {
        console.error("Private object upload failed");
        return jsonError("Unable to upload to private storage. Please try again.", 503);
      }
      savedPath = uploaded.objectPath;
      storagePath = `supabase:${savedPath}`;
    } else {
      savedPath = saveUserDocumentFile(auth.user.id, id, validation.ext, buffer);
      storagePath = savedPath;
    }
    const item = await insertStudentDocument({
      id, userId: auth.user.id, applicationId, category: category.data,
      originalFilename: validation.safeName, storagePath,
      mimeType: validation.normalizedMime, sizeBytes: buffer.length, notes,
    }, policy.mode === "database" ? buffer : undefined);
    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    // Roll back the external payload if the database rejected its metadata.
    if (savedPath) {
      try {
        if (policy.mode === "supabase") await deletePrivateSupabaseDocument(savedPath);
        else deleteUserDocumentFile(savedPath);
      } catch { console.error("Private document cleanup failed"); }
    }
    if (error instanceof DocumentQuotaError) return jsonError(error.message, 413);
    if (error instanceof Error && error.message === "Referenced application not found") return jsonError(error.message, 400);
    console.error("Document upload failed");
    return jsonError("Unable to save document. Please try again.", 503);
  }
}
