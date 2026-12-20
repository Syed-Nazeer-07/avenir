import { randomUUID } from "node:crypto";
import { isSmtpConfigured } from "@/lib/config/env";
import {
  getDbClient,
  parseJsonObject,
  toIsoDate,
  toIsoTimestamp,
  toNumber,
} from "@/lib/db/adapter";
import { ensureSeeded } from "@/lib/db/seed";
import { sendDeadlineDigestEmail, type EmailSendResult } from "@/lib/email/mailer";
import type { NotificationPreferences } from "@/types/domain";

export interface NotificationDeliveryRecord {
  id: string;
  userId: string;
  milestoneId: string | null;
  dedupeKey: string;
  channel: "in_app" | "email";
  title: string;
  body: string;
  dueDate: string | null;
  status: "pending" | "sent" | "failed";
  attemptCount: number;
  maxAttempts: number;
  nextRetryAt: string | null;
  lastError: string | null;
  sentAt: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationDispatchSummary {
  evaluatedUsers: number;
  matchedMilestones: number;
  inAppSent: number;
  inAppDeduplicated: number;
  emailSent: number;
  emailFailed: number;
  emailDeduplicated: number;
  smtpConfigured: boolean;
}

const DEFAULT_PREFS: NotificationPreferences = {
  inAppDeadlines: true,
  emailDeadlines: false,
  leadDays: 14,
};

function computeNextRetryIso(now: Date, attemptCount: number): string {
  const backoffMinutes = Math.pow(2, Math.max(0, attemptCount - 1)) * 15;
  return new Date(now.getTime() + backoffMinutes * 60_000).toISOString();
}

function mapDelivery(row: Record<string, unknown>): NotificationDeliveryRecord {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    milestoneId: row.milestone_id ? String(row.milestone_id) : null,
    dedupeKey: String(row.dedupe_key),
    channel: row.channel as "in_app" | "email",
    title: String(row.title),
    body: String(row.body),
    dueDate: toIsoDate(row.due_date),
    status: row.status as "pending" | "sent" | "failed",
    attemptCount: toNumber(row.attempt_count, 0),
    maxAttempts: toNumber(row.max_attempts, 3),
    nextRetryAt: row.next_retry_at ? toIsoTimestamp(row.next_retry_at) : null,
    lastError: row.last_error ? String(row.last_error) : null,
    sentAt: row.sent_at ? toIsoTimestamp(row.sent_at) : null,
    readAt: row.read_at ? toIsoTimestamp(row.read_at) : null,
    createdAt: toIsoTimestamp(row.created_at),
  };
}

export async function listUserNotifications(
  userId: string,
  limit = 25,
): Promise<NotificationDeliveryRecord[]> {
  await ensureSeeded();
  const db = getDbClient();
  const rows = await db.query<Record<string, unknown>>(
    `SELECT * FROM notification_deliveries
     WHERE user_id = $1 AND channel = 'in_app'
     ORDER BY CASE WHEN read_at IS NULL THEN 0 ELSE 1 END ASC, created_at DESC
     LIMIT $2`,
    [userId, Math.max(1, Math.min(100, limit))],
  );
  return rows.map(mapDelivery);
}

export async function markNotificationRead(userId: string, id: string): Promise<boolean> {
  await ensureSeeded();
  const db = getDbClient();
  const nowIso = new Date().toISOString();
  const res = await db.execute(
    `UPDATE notification_deliveries
     SET read_at = COALESCE(read_at, $1)
     WHERE id = $2 AND user_id = $3`,
    [nowIso, id, userId],
  );
  return res.rowCount > 0;
}

export async function dispatchDueDeadlineNotifications(options?: {
  userId?: string;
  now?: Date;
  dryRun?: boolean;
  sendEmailFn?: (params: {
    to: string;
    studentName: string;
    items: { title: string; dueDate: string; status: string }[];
  }) => Promise<EmailSendResult>;
}): Promise<NotificationDispatchSummary> {
  await ensureSeeded();
  const db = getDbClient();
  const now = options?.now ?? new Date();
  const nowIso = now.toISOString();
  const dryRun = options?.dryRun ?? false;
  const sendEmail = options?.sendEmailFn ?? sendDeadlineDigestEmail;
  const smtpReady = options?.sendEmailFn ? true : isSmtpConfigured();

  const userRows = options?.userId
    ? await db.query<Record<string, unknown>>(
        `SELECT u.id, u.email, u.full_name, p.notification_preferences
         FROM users u
         LEFT JOIN profiles p ON p.user_id = u.id
         WHERE u.id = $1`,
        [options.userId],
      )
    : await db.query<Record<string, unknown>>(
        `SELECT u.id, u.email, u.full_name, p.notification_preferences
         FROM users u
         LEFT JOIN profiles p ON p.user_id = u.id`,
      );

  const summary: NotificationDispatchSummary = {
    evaluatedUsers: userRows.length,
    matchedMilestones: 0,
    inAppSent: 0,
    inAppDeduplicated: 0,
    emailSent: 0,
    emailFailed: 0,
    emailDeduplicated: 0,
    smtpConfigured: smtpReady,
  };

  for (const userRow of userRows) {
    const uid = String(userRow.id);
    const rawPrefs = parseJsonObject<Record<string, unknown>>(userRow.notification_preferences, {});
    const inAppEnabled = rawPrefs.inAppDeadlines !== false;
    const emailEnabled = rawPrefs.emailDeadlines === true;
    const leadDays = Math.min(90, Math.max(1, Number(rawPrefs.leadDays ?? DEFAULT_PREFS.leadDays)));

    if (!inAppEnabled && !emailEnabled) continue;

    const milestoneRows = await db.query<Record<string, unknown>>(
      `SELECT id, title, description, due_date, status
       FROM roadmap_milestones
       WHERE user_id = $1 AND status != 'completed' AND due_date IS NOT NULL`,
      [uid],
    );

    const horizonMs = now.getTime() + leadDays * 86_400_000;
    const floorMs = now.getTime() - 86_400_000;

    const dueMilestones = milestoneRows
      .map((r) => ({
        id: String(r.id),
        title: String(r.title),
        description: String(r.description ?? ""),
        dueDate: toIsoDate(r.due_date),
        status: String(r.status),
      }))
      .filter((m) => {
        if (!m.dueDate) return false;
        const dueTime = new Date(`${m.dueDate}T23:59:59Z`).getTime();
        return Number.isFinite(dueTime) && dueTime >= floorMs && dueTime <= horizonMs;
      });

    summary.matchedMilestones += dueMilestones.length;
    if (dueMilestones.length === 0) continue;

    const existingRows = await db.query<Record<string, unknown>>(
      "SELECT * FROM notification_deliveries WHERE user_id = $1",
      [uid],
    );
    const existingByKey = new Map<string, NotificationDeliveryRecord>();
    for (const row of existingRows) {
      const mapped = mapDelivery(row);
      existingByKey.set(mapped.dedupeKey, mapped);
    }

    const emailBatch: {
      milestone: (typeof dueMilestones)[number];
      dedupeKey: string;
      existing?: NotificationDeliveryRecord;
    }[] = [];

    for (const m of dueMilestones) {
      const bodyText = `${m.title} is scheduled for ${m.dueDate} (${m.status.replace("_", " ")}). ${m.description}`.trim();

      if (inAppEnabled) {
        const dedupeKey = `${uid}:${m.id}:${m.dueDate}:in_app`;
        if (existingByKey.has(dedupeKey)) {
          summary.inAppDeduplicated++;
        } else {
          if (!dryRun) {
            await db.execute(
              `INSERT INTO notification_deliveries
               (id, user_id, milestone_id, dedupe_key, channel, title, body, due_date, status, attempt_count, max_attempts, sent_at, created_at)
               VALUES ($1, $2, $3, $4, 'in_app', $5, $6, $7, 'sent', 1, 3, $8, $9)
               ON CONFLICT (dedupe_key) DO NOTHING`,
              [randomUUID(), uid, m.id, dedupeKey, m.title, bodyText, m.dueDate, nowIso, nowIso],
            );
          }
          summary.inAppSent++;
        }
      }

      if (emailEnabled) {
        const emailKey = `${uid}:${m.id}:${m.dueDate}:email`;
        const existing = existingByKey.get(emailKey);
        if (existing?.status === "sent") {
          summary.emailDeduplicated++;
        } else if (existing) {
          const retryDue =
            !existing.nextRetryAt ||
            new Date(existing.nextRetryAt).getTime() <= now.getTime();
          if (existing.attemptCount < existing.maxAttempts && retryDue) {
            emailBatch.push({ milestone: m, dedupeKey: emailKey, existing });
          } else {
            summary.emailDeduplicated++;
          }
        } else {
          emailBatch.push({ milestone: m, dedupeKey: emailKey });
        }
      }
    }

    if (emailEnabled && emailBatch.length > 0 && !dryRun) {
      for (const item of emailBatch) {
        if (!item.existing) {
          await db.execute(
            `INSERT INTO notification_deliveries
             (id, user_id, milestone_id, dedupe_key, channel, title, body, due_date, status, attempt_count, max_attempts, created_at)
             VALUES ($1, $2, $3, $4, 'email', $5, $6, $7, 'pending', 0, 3, $8)
             ON CONFLICT (dedupe_key) DO NOTHING`,
            [
              randomUUID(),
              uid,
              item.milestone.id,
              item.dedupeKey,
              item.milestone.title,
              `${item.milestone.title} (${item.milestone.dueDate})`,
              item.milestone.dueDate,
              nowIso,
            ],
          );
        }
      }

      const emailRes = smtpReady
        ? await sendEmail({
            to: String(userRow.email),
            studentName: String(userRow.full_name || "Student"),
            items: emailBatch.map((b) => ({
              title: b.milestone.title,
              dueDate: b.milestone.dueDate ?? "",
              status: b.milestone.status,
            })),
          })
        : { delivered: false, mode: "skipped" as const, error: "SMTP transport not configured" };

      for (const item of emailBatch) {
        const nextAttempt = (item.existing?.attemptCount ?? 0) + 1;
        if (emailRes.delivered) {
          await db.execute(
            `UPDATE notification_deliveries
             SET status = 'sent', attempt_count = $1, sent_at = $2, next_retry_at = NULL, last_error = NULL
             WHERE dedupe_key = $3`,
            [nextAttempt, nowIso, item.dedupeKey],
          );
          summary.emailSent++;
        } else {
          const nextRetry = nextAttempt < 3 ? computeNextRetryIso(now, nextAttempt) : null;
          await db.execute(
            `UPDATE notification_deliveries
             SET status = 'failed', attempt_count = $1, next_retry_at = $2, last_error = $3
             WHERE dedupe_key = $4`,
            [
              nextAttempt,
              nextRetry,
              emailRes.error ?? "Email transport error",
              item.dedupeKey,
            ],
          );
          summary.emailFailed++;
        }
      }
    }
  }

  return summary;
}
