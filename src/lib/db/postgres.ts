import { Pool } from "pg";
import { isPostgresConfigured } from "@/lib/config/env";

export interface PgQueryResult<T = Record<string, unknown>> {
  rows: T[];
  rowCount?: number | null;
  affectedRows?: number;
}

export interface PgQueryable {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<PgQueryResult<T>>;
  exec?: (sql: string) => Promise<unknown>;
  transaction?: <T>(fn: (tx: PgQueryable) => Promise<T>) => Promise<T>;
}

const globalPg = globalThis as unknown as {
  __avenirPgPool?: Pool;
  __avenirPgUrl?: string;
  __avenirTestPgExecutor?: PgQueryable;
};

export function setTestPgExecutorForTests(executor: PgQueryable | null): void {
  globalPg.__avenirTestPgExecutor = executor ?? undefined;
}

export function getTestPgExecutor(): PgQueryable | null {
  return globalPg.__avenirTestPgExecutor ?? null;
}

export function getPgPool(): Pool | null {
  if (!isPostgresConfigured()) return null;
  const connectionString = process.env.DATABASE_URL!.trim();

  if (globalPg.__avenirPgPool && globalPg.__avenirPgUrl === connectionString) {
    return globalPg.__avenirPgPool;
  }

  const url = new URL(connectionString);
  const ca = process.env.AVENIR_PG_SSL_CA?.replace(/\\n/g, "\n").trim();
  // pg connection-string SSL options would otherwise override the supplied CA.
  if (ca) {
    for (const key of ["sslmode", "sslcert", "sslkey", "sslrootcert", "ssl"]) {
      url.searchParams.delete(key);
    }
  }
  const isLocal = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);

  const pool = new Pool({
    connectionString: ca ? url.toString() : connectionString,
    max: 10,
    idleTimeoutMillis: 15_000,
    connectionTimeoutMillis: 8_000,
    ssl: isLocal
      ? undefined
      : ca
        ? { ca, rejectUnauthorized: true }
        : { rejectUnauthorized: process.env.AVENIR_PG_SSL_REJECT_UNAUTHORIZED !== "false" },
  });

  pool.on("error", () => {
    // Prevent unhandled pool idle errors from crashing the Node process
  });

  globalPg.__avenirPgPool = pool;
  globalPg.__avenirPgUrl = connectionString;
  return pool;
}

export async function closePgPoolForTests(): Promise<void> {
  if (globalPg.__avenirPgPool) {
    try {
      await globalPg.__avenirPgPool.end();
    } catch {
      // ignore close errors during teardown
    }
  }
  globalPg.__avenirPgPool = undefined;
  globalPg.__avenirPgUrl = undefined;
}

export function getActivePgExecutor(): PgQueryable | null {
  return globalPg.__avenirTestPgExecutor ?? getPgPool();
}

export async function checkPostgresHealth(): Promise<{
  configured: boolean;
  connected: boolean;
  error?: string;
}> {
  const executor = getActivePgExecutor();
  if (!executor) {
    return { configured: false, connected: false };
  }
  try {
    await executor.query("SELECT 1");
    return { configured: true, connected: true };
  } catch (err) {
    return {
      configured: true,
      connected: false,
      error: err instanceof Error ? err.message : "PostgreSQL connection check failed",
    };
  }
}

export const REQUIRED_PG_TABLES = [
  "users",
  "sessions",
  "password_reset_tokens",
  "profiles",
  "countries",
  "universities",
  "programs",
  "scholarships",
  "shortlist_categories",
  "shortlists",
  "applications",
  "application_tasks",
  "documents",
  "roadmap_milestones",
  "financial_plans",
  "saved_filters",
  "recently_viewed",
  "exchange_rates",
  "audit_logs",
  "rate_limit_entries",
  "schema_meta",
  "notification_deliveries",
  "fx_sync_runs",
  "external_auth_identities",
  "document_payloads",
] as const;

export async function verifyPostgresSchema(): Promise<{
  configured: boolean;
  valid: boolean;
  missingTables: string[];
}> {
  const executor = getActivePgExecutor();
  if (!executor) {
    return { configured: false, valid: false, missingTables: [...REQUIRED_PG_TABLES] };
  }

  const result = await executor.query<{ table_name: string }>(
    `SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'`,
  );
  const existing = new Set(result.rows.map((r) => r.table_name));
  const missingTables = REQUIRED_PG_TABLES.filter((t) => !existing.has(t));

  return {
    configured: true,
    valid: missingTables.length === 0,
    missingTables,
  };
}
