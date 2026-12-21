import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  getDatabaseDriver,
  isDemoModeEnabled,
  isDevResetLinkAllowed,
} from "@/lib/config/env";
import { checkPostgresHealth } from "@/lib/db/postgres";
import { ensureSeeded, resetSeedStateForTests } from "@/lib/db/seed";
import { getDb, resetDbCacheForTests } from "@/lib/db/sqlite";
import { sendPasswordResetEmail } from "@/lib/email/mailer";
import { checkRateLimit, resetRateLimitsForTests } from "@/lib/security/rate-limit";

const originalNodeEnv = process.env.NODE_ENV;
const originalDemoFlag = process.env.AVENIR_ENABLE_DEMO_ACCOUNTS;
const originalPlaywright = process.env.PLAYWRIGHT_TEST;
const originalVitest = process.env.VITEST;
const originalDevReset = process.env.AVENIR_ALLOW_DEV_RESET_URL;
const originalDbUrl = process.env.DATABASE_URL;
const originalDbPath = process.env.AVENIR_DB_PATH;
const originalAllowSqlite = process.env.AVENIR_ALLOW_SQLITE_IN_PRODUCTION;
const originalSmtpHost = process.env.SMTP_HOST;

function restoreEnv(key: string, val: string | undefined) {
  if (val === undefined) {
    delete process.env[key];
  } else {
    process.env[key] = val;
  }
}

afterEach(async () => {
  restoreEnv("NODE_ENV", originalNodeEnv);
  restoreEnv("AVENIR_ENABLE_DEMO_ACCOUNTS", originalDemoFlag);
  restoreEnv("PLAYWRIGHT_TEST", originalPlaywright);
  restoreEnv("VITEST", originalVitest);
  restoreEnv("AVENIR_ALLOW_DEV_RESET_URL", originalDevReset);
  restoreEnv("DATABASE_URL", originalDbUrl);
  restoreEnv("AVENIR_DB_PATH", originalDbPath);
  restoreEnv("AVENIR_ALLOW_SQLITE_IN_PRODUCTION", originalAllowSqlite);
  restoreEnv("SMTP_HOST", originalSmtpHost);
  resetSeedStateForTests();
  resetDbCacheForTests();
});

describe("Production hardening, demo gating, rate limits, and migrations", () => {
  it("gates demo accounts strictly and blocks silent SQLite fallback in real production", () => {
    process.env = {
      ...process.env,
      NODE_ENV: "production",
      AVENIR_ENABLE_DEMO_ACCOUNTS: "true",
      AVENIR_ALLOW_DEV_RESET_URL: "true",
    };
    delete process.env.PLAYWRIGHT_TEST;
    delete process.env.VITEST;
    delete process.env.DATABASE_URL;
    delete process.env.AVENIR_ALLOW_SQLITE_IN_PRODUCTION;

    expect(isDemoModeEnabled()).toBe(false);
    expect(isDevResetLinkAllowed()).toBe(false);
    expect(() => getDatabaseDriver(false)).toThrow();

    process.env.AVENIR_ALLOW_SQLITE_IN_PRODUCTION = "true";
    expect(getDatabaseDriver(false)).toBe("sqlite");
  });

  it("does not seed demo student or admin accounts into SQLite when demo mode is false", async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "avenir-nodemo-"));
    const dbPath = path.join(tmpDir, "nodemo.db");

    try {
      process.env = {
        ...process.env,
        NODE_ENV: "production",
        AVENIR_ENABLE_DEMO_ACCOUNTS: "false",
        AVENIR_ALLOW_SQLITE_IN_PRODUCTION: "true",
        AVENIR_DB_PATH: dbPath,
      };
      delete process.env.PLAYWRIGHT_TEST;
      delete process.env.VITEST;

      resetSeedStateForTests();
      resetDbCacheForTests();
      await ensureSeeded();
      const db = getDb();
      const usersCount = (db.prepare("SELECT COUNT(*) AS cnt FROM users").get() as { cnt: number })
        .cnt;
      const programsCount = (
        db.prepare("SELECT COUNT(*) AS cnt FROM programs").get() as { cnt: number }
      ).cnt;

      expect(usersCount).toBe(0);
      expect(programsCount).toBe(250);
    } finally {
      resetSeedStateForTests();
      resetDbCacheForTests();
      delete process.env.AVENIR_DB_PATH;
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("enforces DB-backed sliding-window rate limits with Retry-After seconds", async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "avenir-ratelimit-"));
    process.env.AVENIR_DB_PATH = path.join(tmpDir, "rate.db");

    try {
      resetDbCacheForTests();
      await resetRateLimitsForTests();
      const key = "test:login:127.0.0.1";
      expect((await checkRateLimit(key, 3, 60_000)).allowed).toBe(true);
      expect((await checkRateLimit(key, 3, 60_000)).allowed).toBe(true);
      expect((await checkRateLimit(key, 3, 60_000)).allowed).toBe(true);

      const fourth = await checkRateLimit(key, 3, 60_000);
      expect(fourth.allowed).toBe(false);
      expect(fourth.retryAfterSeconds).toBeGreaterThan(0);
    } finally {
      resetDbCacheForTests();
      delete process.env.AVENIR_DB_PATH;
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("gracefully reports unconfigured PostgreSQL and SMTP services", async () => {
    delete process.env.DATABASE_URL;
    delete process.env.SMTP_HOST;

    const pgHealth = await checkPostgresHealth();
    expect(pgHealth).toEqual({ configured: false, connected: false });

    const mailRes = await sendPasswordResetEmail({
      to: "user@example.com",
      resetUrl: "https://avenir.edu/reset?token=abc",
    });
    expect(mailRes).toEqual({ delivered: false, mode: "skipped" });
  });

  it("keeps Supabase SQL migrations up to date with 16/60/250/64 data, Phase 3 schema, and indexes", () => {
    const seedSql = fs.readFileSync(
      path.join(process.cwd(), "supabase", "migrations", "0004_seed_verified_data.sql"),
      "utf8",
    );
    const indexSql = fs.readFileSync(
      path.join(process.cwd(), "supabase", "migrations", "0005_study_format_and_indexes.sql"),
      "utf8",
    );
    const phase3Sql = fs.readFileSync(
      path.join(process.cwd(), "supabase", "migrations", "0006_phase3_features.sql"),
      "utf8",
    );
    const phase4Sql = fs.readFileSync(
      path.join(process.cwd(), "supabase", "migrations", "0007_notifications_and_fx_sync.sql"),
      "utf8",
    );
    const phase5Sql = fs.readFileSync(
      path.join(process.cwd(), "supabase", "migrations", "0008_catalogue_accuracy_and_urls.sql"),
      "utf8",
    );

    const expansionSql = fs.readFileSync(path.join(process.cwd(), "supabase", "migrations", "0009_catalogue_global_expansion.sql"), "utf8");
    const photosSql = fs.readFileSync(path.join(process.cwd(), "supabase", "migrations", "0010_catalogue_photo_coverage.sql"), "utf8");
    expect(photosSql).toContain("/images/universities/harvard.jpg");
    expect(photosSql).toContain("AND hero_image = ''");
    expect(expansionSql).toContain("uni-harvard");
    expect(expansionSql).toContain("country-fi");
    expect(expansionSql).toContain("ON CONFLICT (id) DO NOTHING");
    expect(seedSql).toContain("INSERT INTO public.programs");
    expect(seedSql).toContain("uni-cmu");
    expect(seedSql).toContain("uni-trinity-dublin");
    expect(indexSql).toContain("ADD COLUMN IF NOT EXISTS study_format");
    expect(indexSql).toContain("idx_programs_country_degree");
    expect(indexSql).toContain("idx_programs_format");
    expect(phase3Sql).toContain("rate_limit_entries");
    expect(phase3Sql).toContain("notification_preferences");
    expect(phase3Sql).toContain("program_duration_months");
    expect(phase3Sql).toContain("field_sources");
    expect(phase3Sql).toContain("INR");
    expect(phase4Sql).toContain("notification_deliveries");
    expect(phase4Sql).toContain("fx_sync_runs");
    expect(phase5Sql).toContain("UPDATE public.programs");
    expect(phase5Sql).toContain("phase5_catalogue_audit");
    expect(phase5Sql).toContain("prog-imperial-msc-comp-sci");
  });
});
