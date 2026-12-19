import { NextResponse } from "next/server";
import { jsonError, requireApiUser, safeJson } from "@/lib/api/http";
import {
  listShortlistCategories,
  listShortlists,
  upsertShortlistItem,
} from "@/lib/db/repositories/workspace";
import { shortlistCreateSchema } from "@/lib/validation/schemas";

export async function GET() {
  const auth = await requireApiUser();
  if (auth.errorResponse) return auth.errorResponse;

  const [items, categories] = await Promise.all([
    listShortlists(auth.user.id),
    listShortlistCategories(auth.user.id),
  ]);

  return NextResponse.json({ items, categories });
}

export async function POST(request: Request) {
  const auth = await requireApiUser();
  if (auth.errorResponse) return auth.errorResponse;

  const body = await safeJson(request);
  if (!body) return jsonError("Invalid JSON request body.", 400);

  const parsed = shortlistCreateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid shortlist payload.", 400);
  }

  try {
    const item = await upsertShortlistItem(auth.user.id, parsed.data);
    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : "Could not save shortlist entry.", 400);
  }
}
