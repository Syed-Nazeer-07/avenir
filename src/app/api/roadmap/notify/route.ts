import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/api/http";
import { isSmtpConfigured } from "@/lib/config/env";
import { getUserProfile } from "@/lib/db/repositories/users";
import { listRoadmapMilestones } from "@/lib/db/repositories/workspace";
import { sendDeadlineDigestEmail } from "@/lib/email/mailer";

export async function POST() {
  const auth = await requireApiUser();
  if (auth.errorResponse) return auth.errorResponse;

  const [profile, milestones] = await Promise.all([
    getUserProfile(auth.user.id),
    listRoadmapMilestones(auth.user.id),
  ]);

  if (!profile) {
    return NextResponse.json({ error: "Profile not found." }, { status: 404 });
  }

  const leadDays = profile.notificationPreferences.leadDays || 14;
  const now = Date.now();
  const horizonMs = now + leadDays * 24 * 60 * 60 * 1000;

  const upcoming = milestones
    .filter((m) => {
      if (m.status === "completed" || !m.dueDate) return false;
      const t = new Date(`${m.dueDate}T23:59:59Z`).getTime();
      return t >= now - 24 * 60 * 60 * 1000 && t <= horizonMs;
    })
    .map((m) => ({
      title: m.title,
      dueDate: m.dueDate!,
      status: m.status,
    }));

  const smtpConfigured = isSmtpConfigured();

  if (profile.notificationPreferences.emailDeadlines && smtpConfigured && upcoming.length > 0) {
    const emailRes = await sendDeadlineDigestEmail({
      to: profile.email,
      studentName: profile.fullName,
      items: upcoming,
    });
    return NextResponse.json({
      ok: emailRes.delivered,
      sentEmail: emailRes.delivered,
      smtpConfigured,
      matchingDeadlines: upcoming.length,
      message: emailRes.delivered
        ? `Sent email digest with ${upcoming.length} milestone(s) to ${profile.email}.`
        : emailRes.error ?? "Email digest failed.",
    });
  }

  return NextResponse.json({
    ok: true,
    sentEmail: false,
    smtpConfigured,
    matchingDeadlines: upcoming.length,
    message: !profile.notificationPreferences.emailDeadlines
      ? `In-app alerts active (${upcoming.length} milestone(s) within ${leadDays} days). Enable email alerts above to dispatch SMTP digests.`
      : !smtpConfigured
        ? `Preferences saved (${upcoming.length} upcoming item(s)). Configure SMTP_HOST/USER/PASS in your deployment environment for outbound email alerts.`
        : `No incomplete milestones due within ${leadDays} days.`,
  });
}
