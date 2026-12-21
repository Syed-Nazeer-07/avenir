import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { cache } from "react";
import { getSessionSecret } from "@/lib/config/env";
import { getDbClient, toIsoTimestamp } from "@/lib/db/adapter";
import { ensureLocalUserForExternalAuth } from "@/lib/db/repositories/users";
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

  // Do not create an auth client or check the provider for public visitors without a session.
  // Cookie presence is only a fast-path check; existing sessions are still verified by the provider.
  const hasSupabaseSession = cookieStore.getAll().some(({ name, value }) =>
    name.startsWith("sb-") && /-auth-token(?:\.\d+)?$/.test(name) && Boolean(value),
  );
  if (hasSupabaseSession && isSupabaseServerConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      const { data } = await supabase.auth.getUser();
      if (data?.user?.email) {
        const localUser = await ensureLocalUserForExternalAuth({
          id: data.user.id,
          email: data.user.email,
          fullName:
            (data.user.user_metadata?.full_name as string | undefined) ?? "Student",
          role: data.user.app_metadata?.role === "admin" ? "admin" : "student",
        });
        return {
          id: localUser.id,
          email: localUser.email,
          fullName: localUser.full_name,
          role: localUser.role,
        };
      }
    } catch {
      return null;
    }
  }

  return null;
});

export async function createPasswordResetToken(
  email: string,
): Promise<{ rawToken: string; userId: string } | null> {
  await ensureSeeded();
  const db = getDbClient();
  const user = await db.queryOne<{ id: string }>(
    "SELECT id FROM users WHERE email = $1",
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
    const row = await tx.queryOne<{
      id: string;
      user_id: string;
      expires_at: unknown;
      consumed_at: unknown;
    }>(
      `SELECT id, user_id, expires_at, consumed_at
       FROM password_reset_tokens
       WHERE token_hash = $1`,
      [tokenHash],
    );

    if (!row || row.consumed_at) return false;
    if (new Date(toIsoTimestamp(row.expires_at)).getTime() <= Date.now()) return false;

    const nowIso = new Date().toISOString();
    await tx.execute(
      "UPDATE users SET password_hash = $1, updated_at = $2 WHERE id = $3",
      [newPasswordHash, nowIso, row.user_id],
    );
    await tx.execute(
      "UPDATE password_reset_tokens SET consumed_at = $1 WHERE id = $2",
      [nowIso, row.id],
    );
    await tx.execute("DELETE FROM sessions WHERE user_id = $1", [row.user_id]);

    return true;
  });
}
