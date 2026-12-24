/**
 * Centralized server environment configuration helpers.
 * Never exposes secret values; answers capability and mode checks safely.
 */

export function isProductionRuntime(): boolean {
  return (
    process.env.NODE_ENV === "production" &&
    process.env.PLAYWRIGHT_TEST !== "1" &&
    process.env.VITEST !== "true"
  );
}

export function isDemoModeEnabled(): boolean {
  if (process.env.AVENIR_ENABLE_DEMO_ACCOUNTS === "false") {
    return false;
  }
  if (process.env.AVENIR_ENABLE_DEMO_ACCOUNTS === "true") {
    return !isProductionRuntime();
  }
  if (process.env.PLAYWRIGHT_TEST === "1" || process.env.VITEST === "true") {
    return true;
  }
  return process.env.NODE_ENV !== "production";
}

export function isDevResetLinkAllowed(): boolean {
  if (isProductionRuntime()) {
    return false;
  }
  if (process.env.AVENIR_ALLOW_DEV_RESET_URL === "true") {
    return true;
  }
  return process.env.NODE_ENV !== "production";
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

export function isSupabaseStorageConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY,
  );
}

export function isPostgresConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

export function isSmtpConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

/** Email password reset needs a real delivery channel (or an explicit local-only demo). */
export function isPasswordResetAvailable(): boolean {
  return isSmtpConfigured() || isDevResetLinkAllowed();
}

export function isDirectGoogleOAuthConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim(),
  );
}

export function isGoogleOAuthConfigured(): boolean {
  return (
    (isSupabaseConfigured() && process.env.NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH === "true") ||
    isDirectGoogleOAuthConfigured()
  );
}

export function getSessionSecret(): string {
  const configured = process.env.AVENIR_SESSION_SECRET?.trim();
  if (configured && configured.length >= 32) {
    return configured;
  }
  if (isProductionRuntime()) {
    throw new Error(
      "AVENIR_SESSION_SECRET must be set to at least 32 characters in production.",
    );
  }
  return configured || "avenir-local-dev-secret-change-in-prod";
}

export function getDatabaseDriver(hasInjectedPgExecutor = false): "postgres" | "sqlite" {
  const explicit = process.env.AVENIR_DB_DRIVER?.trim().toLowerCase();

  if (explicit === "postgres") {
    if (!isPostgresConfigured() && !hasInjectedPgExecutor) {
      throw new Error(
        "AVENIR_DB_DRIVER=postgres requires DATABASE_URL (or an active PostgreSQL executor).",
      );
    }
    return "postgres";
  }

  if (explicit === "sqlite") {
    if (
      isProductionRuntime() &&
      process.env.NEXT_PHASE !== "phase-production-build" &&
      process.env.AVENIR_ALLOW_SQLITE_IN_PRODUCTION !== "true"
    ) {
      throw new Error(
        "SQLite cannot run in production without AVENIR_ALLOW_SQLITE_IN_PRODUCTION=true. Configure DATABASE_URL for PostgreSQL.",
      );
    }
    return "sqlite";
  }

  if (hasInjectedPgExecutor || isPostgresConfigured()) {
    return "postgres";
  }

  if (
    isProductionRuntime() &&
    process.env.NEXT_PHASE !== "phase-production-build" &&
    process.env.AVENIR_ALLOW_SQLITE_IN_PRODUCTION !== "true"
  ) {
    throw new Error(
      "Production runtime requires PostgreSQL (DATABASE_URL). Silent fallback to SQLite is disabled unless AVENIR_ALLOW_SQLITE_IN_PRODUCTION=true is explicitly set.",
    );
  }

  return "sqlite";
}
