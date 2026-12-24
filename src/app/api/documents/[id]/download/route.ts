import { NextResponse } from "next/server";
import { jsonError, requireApiUser } from "@/lib/api/http";
import { isProductionRuntime } from "@/lib/config/env";
import { getOwnedDocumentRecord, readOwnedDocumentPayload } from "@/lib/db/repositories/workspace";
import { readUserDocumentFile } from "@/lib/storage/documents";
import { downloadPrivateSupabaseDocument, shouldUseSupabaseStorage } from "@/lib/storage/supabase-storage";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireApiUser();
  if (auth.errorResponse) return auth.errorResponse;
  const { id } = await context.params;
  const doc = await getOwnedDocumentRecord(auth.user.id, id);
  if (!doc) return jsonError("Document not found or access denied.", 404);

  try {
    let buffer: Buffer | null = null;
    if (doc.storagePath === `db:${id}`) {
      buffer = await readOwnedDocumentPayload(auth.user.id, id);
    } else if (doc.storagePath.startsWith("supabase:")) {
      buffer = await downloadPrivateSupabaseDocument(doc.storagePath.slice("supabase:".length));
    } else {
      // Compatibility for earlier, unprefixed paths; never use ephemeral hosted disk.
      if (!isProductionRuntime() || process.env.VERCEL !== "1") buffer = readUserDocumentFile(doc.storagePath);
      if (!buffer && shouldUseSupabaseStorage()) buffer = await downloadPrivateSupabaseDocument(doc.storagePath);
    }
    if (!buffer) return jsonError("Stored file payload is missing.", 404);
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": doc.mimeType,
        "Content-Disposition": `attachment; filename="${doc.originalFilename.replace(/[^\w.\- ()]/g, "_")}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return jsonError("Unable to download this file. Please try again.", 503);
  }
}
