import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { requireAdminApiUser } from "@/lib/api/http";

export async function requireCronOrAdmin(request: Request): Promise<{
  ok: boolean;
  actor: "cron" | "admin";
  errorResponse?: NextResponse;
}> {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = request.headers.get("authorization") ?? "";

  if (cronSecret && authHeader.startsWith("Bearer ")) {
    const provided = Buffer.from(authHeader.slice("Bearer ".length).trim(), "utf8");
    const expected = Buffer.from(cronSecret, "utf8");
    if (provided.length === expected.length && timingSafeEqual(provided, expected)) {
      return { ok: true, actor: "cron" };
    }
    return {
      ok: false,
      actor: "cron",
      errorResponse: NextResponse.json({ error: "Invalid cron bearer token." }, { status: 401 }),
    };
  }

  const adminCheck = await requireAdminApiUser();
  if (adminCheck.errorResponse) {
    return {
      ok: false,
      actor: "admin",
      errorResponse: adminCheck.errorResponse,
    };
  }

  return { ok: true, actor: "admin" };
}
