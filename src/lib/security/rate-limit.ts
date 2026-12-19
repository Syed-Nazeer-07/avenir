import { NextResponse } from "next/server";
import { getDbClient, toNumber } from "@/lib/db/adapter";
import { ensureSeeded } from "@/lib/db/seed";

export function extractClientIdentifier(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  return "local-client";
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * Persistent distributed rate limiter backed by PostgreSQL (`rate_limit_entries`)
 * or SQLite in local zero-config mode, preventing per-instance bypass across workers.
 */
export async function checkRateLimit(
  bucketKey: string,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult> {
  await ensureSeeded();
  const db = getDbClient();

  const nowMs = Date.now();
  const windowStartMs = Math.floor(nowMs / windowMs) * windowMs;
  const windowStartIso = new Date(windowStartMs).toISOString();
  const expiresAtIso = new Date(windowStartMs + windowMs + 60_000).toISOString();
  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((windowStartMs + windowMs - nowMs) / 1000),
  );

  // Opportunistic expired-bucket sweep (~5% probability)
  if (Math.random() < 0.05) {
    await db
      .execute("DELETE FROM rate_limit_entries WHERE expires_at < $1", [
        new Date(nowMs).toISOString(),
      ])
      .catch(() => undefined);
  }

  const row = await db.queryOne<{ hit_count: number | string }>(
    `INSERT INTO rate_limit_entries (bucket_key, window_start, hit_count, expires_at)
     VALUES ($1, $2, 1, $3)
     ON CONFLICT (bucket_key, window_start) DO UPDATE SET
       hit_count = rate_limit_entries.hit_count + 1,
       expires_at = EXCLUDED.expires_at
     RETURNING hit_count`,
    [bucketKey, windowStartIso, expiresAtIso],
  );

  const count = toNumber(row?.hit_count, 1);

  if (count > limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  return {
    allowed: true,
    remaining: Math.max(0, limit - count),
    retryAfterSeconds: 0,
  };
}

export function rateLimitErrorResponse(retryAfterSeconds: number): NextResponse {
  return NextResponse.json(
    {
      error: `Too many requests. Please wait ${retryAfterSeconds} seconds before trying again.`,
    },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfterSeconds),
      },
    },
  );
}

export async function resetRateLimitsForTests(): Promise<void> {
  try {
    const db = getDbClient();
    await db.execute("DELETE FROM rate_limit_entries");
  } catch {
    // Ignore cleanup errors during uninitialized teardown
  }
}
