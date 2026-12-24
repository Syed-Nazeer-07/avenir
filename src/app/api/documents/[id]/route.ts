import { NextResponse } from "next/server";
import { jsonError, requireApiUser } from "@/lib/api/http";
import { isProductionRuntime } from "@/lib/config/env";
import { deleteStudentDocumentRecord, getOwnedDocumentRecord } from "@/lib/db/repositories/workspace";
import { deleteUserDocumentFile } from "@/lib/storage/documents";
import { deletePrivateSupabaseDocument, shouldUseSupabaseStorage } from "@/lib/storage/supabase-storage";

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiUser();
  if (auth.errorResponse) return auth.errorResponse;
  const { id } = await context.params;
  const doc = await getOwnedDocumentRecord(auth.user.id, id);
  if (!doc) return jsonError("Document not found.", 404);
  try {
    if (doc.storagePath.startsWith("supabase:")) {
      if (!await deletePrivateSupabaseDocument(doc.storagePath.slice("supabase:".length))) {
        return jsonError("Unable to delete the stored file. Please try again.", 503);
      }
    } else if (!doc.storagePath.startsWith("db:")) {
      if (shouldUseSupabaseStorage() && !await deletePrivateSupabaseDocument(doc.storagePath)) {
        return jsonError("Unable to delete the stored file. Please try again.", 503);
      }
      if (!isProductionRuntime() || process.env.VERCEL !== "1") deleteUserDocumentFile(doc.storagePath);
    }
    // Database payloads cascade atomically with the owner-scoped metadata deletion.
    await deleteStudentDocumentRecord(auth.user.id, id);
    return NextResponse.json({ ok: true });
  } catch {
    return jsonError("Unable to delete the stored file. Please try again.", 503);
  }
}
