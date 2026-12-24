import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { cache } from "react";
import { getSessionSecret } from "@/lib/config/env";
import { getDbClient, toIsoTimestamp } from "@/lib/db/adapter";
import { ensureSeeded } from "@/lib/db/seed";
import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";

export const SESSION_COOKIE_NAME = "avenir_session";
const SESSION_TTL_DAYS = 14;

export interface AuthenticatedUser {
  id: string;
  email: string;
  fullName: string;
  role: "student" | "admin";
}

function hashToken(rawToken: string): string {
  const secret = getSessionSecret();
  return createHmac("sha256", secret).update(rawToken).digest("hex");
}

export function sanitizeRedirectPath(rawNext: string | null | undefined, fallback = "/dashboard"): string {
  if (!rawNext || typeof rawNext !== "string") return fallback;
  const trimmed = rawNext.trim();
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) return fallback;
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return fallback;
  }
  if (trimmed === "/auth" || trimmed.startsWith("/auth?") || trimmed.startsWith("/auth/")) {
    return fallback;
  }
  return trimmed;
}

export async function createSessionForUser(
  userId: string,
): Promise<{ token: string; expiresAt: Date }> {
  await ensureSeeded();
  const db = getDbClient();
  const cookieStore = await cookies();
  const priorRawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const nowIso = new Date().toISOString();

  if (priorRawToken) {
    await db.execute("DELETE FROM sessions WHERE token_hash = $1", [hashToken(priorRawToken)]);
  }
  await db.execute("DELETE FROM sessions WHERE user_id = $1 AND expires_at <= $2", [
    userId,
    nowIso,
  ]);

  const rawToken = randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);
  const expiresIso = expiresAt.toISOString();

  await db.execute(
    "INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at) VALUES ($1, $2, $3, $4, $5)",
    [randomUUID(), userId, tokenHash, expiresIso, nowIso],
  );

  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure:
      process.env.NODE_ENV === "production" &&
      process.env.PLAYWRIGHT_TEST !== "1" &&
      (process.env.NEXT_PUBLIC_APP_URL ?? "").startsWith("https://"),
    expires: expiresAt,
  });

  return { token: rawToken, expiresAt };
}

export async function revokeCurrentSession(): Promise<void> {
  await ensureSeeded();
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (rawToken) {
    const db = getDbClient();
    await db.execute("DELETE FROM sessions WHERE token_hash = $1", [hashToken(rawToken)]);
  }

  cookieStore.delete(SESSION_COOKIE_NAME);

  if (isSupabaseServerConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      await supabase.auth.signOut();
    } catch {
      // ignore if Supabase session unavailable
    }
  }
}

export async function getUserFromSessionToken(
  rawToken: string,
): Promise<AuthenticatedUser | null> {
  if (!rawToken) return null;
  await ensureSeeded();
  const db = getDbClient();
  const tokenHash = hashToken(rawToken);

  const row = await db.queryOne<{
    id: string;
    email: string;
    full_name: string;
    role: "student" | "admin";
    expires_at: unknown;
  }>(
    `SELECT u.id, u.email, u.full_name, u.role, s.expires_at
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1`,
    [tokenHash],
  );

  if (!row) return null;
  if (new Date(toIsoTimestamp(row.expires_at)).getTime() <= Date.now()) {
    await db.execute("DELETE FROM sessions WHERE token_hash = $1", [tokenHash]);
    return null;
  }

  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    role: row.role,
  };
}

export const getCurrentUser = cache(async (): Promise<AuthenticatedUser | null> => {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken) {
    const localUser = await getUserFromSessionToken(rawToken);
    if (localUser) return localUser;
  }

  // The provider callback explicitly establishes a local session after identity
  // verification. Provider cookies alone never authorize access to workspace data.
  return null;
});

export async function createPasswordResetToken(
  email: string,
): Promise<{ rawToken: string; userId: string } | null> {
  await ensureSeeded();
  const db = getDbClient();
  const user = await db.queryOne<{ id: string }>(
    "SELECT id FROM users WHERE email = $1 AND password_hash IS NOT NULL",
    [email.toLowerCase()],
  );
  if (!user) return null;

  const rawToken = randomBytes(24).toString("hex");
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();

  await db.execute(
    "INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at, created_at) VALUES ($1, $2, $3, $4, $5)",
    [randomUUID(), user.id, tokenHash, expiresAt, new Date().toISOString()],
  );

  return { rawToken, userId: user.id };
}

export async function consumePasswordResetToken(
  rawToken: string,
  newPasswordHash: string,
): Promise<boolean> {
  await ensureSeeded();
  const db = getDbClient();
  const tokenHash = hashToken(rawToken);

  return db.transaction(async (tx) => {
    const row = await tx.queryOne<{ id: string; user_id: string }>(
      "SELECT id, user_id FROM password_reset_tokens WHERE token_hash = $1",
      [tokenHash],
    );
    if (!row) return false;

    const nowIso = new Date().toISOString();
    // Serialize concurrent resets for the same account. Then atomically claim the
    // token before touching credentials; competing requests cannot both succeed.
    if (tx.driver === "postgres") {
      await tx.queryOne("SELECT id FROM users WHERE id = $1 FOR UPDATE", [row.user_id]);
    }
    const claimed = await tx.execute(
      "UPDATE password_reset_tokens SET consumed_at = $1 WHERE id = $2 AND consumed_at IS NULL AND expires_at > $1",
      [nowIso, row.id],
    );
    if (claimed.rowCount !== 1) return false;
    await tx.execute(
      "UPDATE users SET password_hash = $1, updated_at = $2 WHERE id = $3",
      [newPasswordHash, nowIso, row.user_id],
    );
    await tx.execute("UPDATE password_reset_tokens SET consumed_at = $1 WHERE user_id = $2 AND consumed_at IS NULL", [nowIso, row.user_id]);
    await tx.execute("DELETE FROM sessions WHERE user_id = $1", [row.user_id]);

    return true;
  });
}
