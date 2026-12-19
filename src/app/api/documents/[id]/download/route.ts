import { NextResponse } from "next/server";
import { jsonError, requireApiUser } from "@/lib/api/http";
import { getOwnedDocumentRecord } from "@/lib/db/repositories/workspace";
import { readUserDocumentFile } from "@/lib/storage/documents";
import {
  downloadPrivateSupabaseDocument,
  shouldUseSupabaseStorage,
} from "@/lib/storage/supabase-storage";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiUser();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  const doc = await getOwnedDocumentRecord(auth.user.id, id);
  if (!doc) {
    return jsonError("Document not found or access denied.", 404);
  }

  let buffer = readUserDocumentFile(doc.storagePath);
  if (!buffer && shouldUseSupabaseStorage()) {
    buffer = await downloadPrivateSupabaseDocument(doc.storagePath);
  }
  if (!buffer) {
    return jsonError("Stored file payload is missing.", 404);
  }

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": doc.mimeType,
      "Content-Disposition": `attachment; filename="${doc.originalFilename.replace(/"/g, "")}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
