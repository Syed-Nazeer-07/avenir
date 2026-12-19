import { NextResponse } from "next/server";
import { jsonError, requireApiUser } from "@/lib/api/http";
import { deleteStudentDocumentRecord } from "@/lib/db/repositories/workspace";
import { deleteUserDocumentFile } from "@/lib/storage/documents";
import {
  deletePrivateSupabaseDocument,
  shouldUseSupabaseStorage,
} from "@/lib/storage/supabase-storage";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiUser();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  const storagePath = await deleteStudentDocumentRecord(auth.user.id, id);
  if (!storagePath) {
    return jsonError("Document not found.", 404);
  }

  if (shouldUseSupabaseStorage()) {
    await deletePrivateSupabaseDocument(storagePath);
  }
  deleteUserDocumentFile(storagePath);
  return NextResponse.json({ ok: true });
}
