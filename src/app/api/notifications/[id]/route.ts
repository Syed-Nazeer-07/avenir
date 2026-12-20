import { NextResponse } from "next/server";
import { jsonError, requireApiUser } from "@/lib/api/http";
import { markNotificationRead } from "@/lib/notifications/dispatcher";

export async function PATCH(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiUser();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  if (!id) return jsonError("Missing notification id.", 400);

  const ok = await markNotificationRead(auth.user.id, id);
  if (!ok) {
    return jsonError("Notification not found.", 404);
  }

  return NextResponse.json({ ok: true });
}
