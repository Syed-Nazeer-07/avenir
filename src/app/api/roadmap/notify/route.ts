import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/api/http";
import { getUserProfile } from "@/lib/db/repositories/users";
import {
  dispatchDueDeadlineNotifications,
  listUserNotifications,
} from "@/lib/notifications/dispatcher";

export async function POST() {
  const auth = await requireApiUser();
  if (auth.errorResponse) return auth.errorResponse;

  const profile = await getUserProfile(auth.user.id);
  if (!profile) {
    return NextResponse.json({ error: "Profile not found." }, { status: 404 });
  }

  const summary = await dispatchDueDeadlineNotifications({ userId: auth.user.id });
  const items = await listUserNotifications(auth.user.id, 30);

  let message: string;
  if (summary.matchedMilestones === 0) {
    message = `No incomplete roadmap milestones fall within your ${profile.notificationPreferences.leadDays}-day window.`;
  } else if (summary.emailSent > 0) {
    message = `Delivered ${summary.emailSent} email digest item(s) and recorded ${summary.inAppSent} new in-app alert(s).`;
  } else if (profile.notificationPreferences.emailDeadlines && !summary.smtpConfigured) {
    message = `Recorded ${summary.inAppSent} in-app alert(s) (${summary.inAppDeduplicated} deduplicated). Configure SMTP_* credentials to dispatch email digests.`;
  } else if (summary.emailFailed > 0) {
    message = `Recorded ${summary.inAppSent} in-app alert(s); email delivery queued for backoff retry.`;
  } else {
    message = `Checked ${summary.matchedMilestones} due milestone(s): ${summary.inAppSent} new in-app alert(s), ${summary.inAppDeduplicated} already delivered.`;
  }

  return NextResponse.json({
    ok: true,
    summary,
    items,
    sentEmail: summary.emailSent > 0,
    smtpConfigured: summary.smtpConfigured,
    matchingDeadlines: summary.matchedMilestones,
    message,
  });
}
