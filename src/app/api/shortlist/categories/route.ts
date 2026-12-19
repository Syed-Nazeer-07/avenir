import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, requireApiUser, safeJson } from "@/lib/api/http";
import {
  createShortlistCategory,
  listShortlistCategories,
} from "@/lib/db/repositories/workspace";

const categorySchema = z.object({
  name: z.string().trim().min(2, "Category name must be at least 2 characters").max(60),
});

export async function GET() {
  const auth = await requireApiUser();
  if (auth.errorResponse) return auth.errorResponse;
  return NextResponse.json({ categories: await listShortlistCategories(auth.user.id) });
}

export async function POST(request: Request) {
  const auth = await requireApiUser();
  if (auth.errorResponse) return auth.errorResponse;

  const body = await safeJson(request);
  if (!body) return jsonError("Invalid JSON request body.", 400);

  const parsed = categorySchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid category name.", 400);
  }

  const category = await createShortlistCategory(auth.user.id, parsed.data.name);
  return NextResponse.json({ category }, { status: 201 });
}
