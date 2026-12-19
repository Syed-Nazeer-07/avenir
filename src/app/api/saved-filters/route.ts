import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, requireApiUser, safeJson } from "@/lib/api/http";
import { createSavedFilter, listSavedFilters } from "@/lib/db/repositories/workspace";

const createFilterSchema = z.object({
  name: z.string().trim().min(2, "Filter name must be at least 2 characters").max(80),
  queryJson: z.string().min(2).max(2000),
});

export async function GET() {
  const auth = await requireApiUser();
  if (auth.errorResponse) return auth.errorResponse;
  return NextResponse.json({ items: await listSavedFilters(auth.user.id) });
}

export async function POST(request: Request) {
  const auth = await requireApiUser();
  if (auth.errorResponse) return auth.errorResponse;

  const body = await safeJson(request);
  if (!body) return jsonError("Invalid JSON body.", 400);

  const parsed = createFilterSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid saved filter.", 400);
  }

  const created = await createSavedFilter(auth.user.id, parsed.data.name, parsed.data.queryJson);
  return NextResponse.json({ item: created }, { status: 201 });
}
