import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/api/http";
import {
  dispatchDueDeadlineNotifications,
  listUserNotifications,
} from "@/lib/notifications/dispatcher";

export async function GET() {
  const auth = await requireApiUser();
  if (auth.errorResponse) return auth.errorResponse;

  const items = await listUserNotifications(auth.user.id, 30);
  const unreadCount = items.filter((n) => !n.readAt).length;
  return NextResponse.json({ items, unreadCount });
}

export async function POST() {
  const auth = await requireApiUser();
  if (auth.errorResponse) return auth.errorResponse;

  const summary = await dispatchDueDeadlineNotifications({ userId: auth.user.id });
  const items = await listUserNotifications(auth.user.id, 30);
  const unreadCount = items.filter((n) => !n.readAt).length;
  return NextResponse.json({ summary, items, unreadCount });
}
