import { NextResponse } from "next/server";
import { dispatchDueDeadlineNotifications } from "@/lib/notifications/dispatcher";
import { requireCronOrAdmin } from "@/lib/security/cron";

async function handleCron(request: Request) {
  const auth = await requireCronOrAdmin(request);
  if (auth.errorResponse) return auth.errorResponse;

  const summary = await dispatchDueDeadlineNotifications();
  return NextResponse.json({ ok: true, triggeredBy: auth.actor, summary });
}

export async function GET(request: Request) {
  return handleCron(request);
}

export async function POST(request: Request) {
  return handleCron(request);
}
