import type { PoolClient } from "pg";
import type { SQLInputValue } from "node:sqlite";
import { getDatabaseDriver } from "@/lib/config/env";
import {
  getActivePgExecutor,
  getPgPool,
  getTestPgExecutor,
  type PgQueryable,
} from "@/lib/db/postgres";
import { getDb } from "@/lib/db/sqlite";

export interface DbClient {
  driver: "postgres" | "sqlite";
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  queryOne<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T | null>;
  execute(sql: string, params?: unknown[]): Promise<{ rowCount: number }>;
  execBatch(sql: string): Promise<void>;
  transaction<T>(fn: (tx: DbClient) => Promise<T>): Promise<T>;
}

function normalizeSqliteParam(val: unknown): SQLInputValue {
  if (val === undefined || val === null) return null;
  if (typeof val === "boolean") return val ? 1 : 0;
  if (val instanceof Date) return val.toISOString();
  if (typeof val === "string" || typeof val === "number" || typeof val === "bigint") {
    return val;
  }
  if (val instanceof Uint8Array) return val;
  return JSON.stringify(val);
}

/**
 * Translates PostgreSQL positional placeholders ($1, $2, ...) into SQLite `?`
 * placeholders while accurately handling repeated or out-of-order references
 * and ignoring string literals wrapped in single quotes.
 */
export function translatePgPlaceholdersToSqlite(
  sql: string,
  params: unknown[] = [],
): { sql: string; params: SQLInputValue[] } {
  const bound: SQLInputValue[] = [];
  let out = "";
  let i = 0;

  while (i < sql.length) {
    const ch = sql[i];
    if (ch === "'") {
      out += ch;
      i++;
      while (i < sql.length) {
        const inner = sql[i];
        out += inner;
        i++;
        if (inner === "'" && sql[i] === "'") {
          out += sql[i];
          i++;
        } else if (inner === "'") {
          break;
        }
      }
      continue;
    }

    if (ch === "$") {
      let j = i + 1;
      while (j < sql.length && sql[j] >= "0" && sql[j] <= "9") {
        j++;
      }
      if (j > i + 1) {
        const index = Number(sql.slice(i + 1, j)) - 1;
        out += "?";
        bound.push(normalizeSqliteParam(params[index]));
        i = j;
        continue;
      }
    }

    out += ch;
    i++;
  }

  return { sql: out, params: bound };
}

class SqliteDbClient implements DbClient {
  driver = "sqlite" as const;
  private txMutex: Promise<void> = Promise.resolve();

  async query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
    const db = getDb();
    const translated = translatePgPlaceholdersToSqlite(sql, params);
    return db.prepare(translated.sql).all(...translated.params) as T[];
  }

  async queryOne<T = Record<string, unknown>>(
    sql: string,
    params: unknown[] = [],
  ): Promise<T | null> {
    const db = getDb();
    const translated = translatePgPlaceholdersToSqlite(sql, params);
    const row = db.prepare(translated.sql).get(...translated.params) as T | undefined;
    return row ?? null;
  }

  async execute(sql: string, params: unknown[] = []): Promise<{ rowCount: number }> {
    const db = getDb();
    const translated = translatePgPlaceholdersToSqlite(sql, params);
    const res = db.prepare(translated.sql).run(...translated.params);
    return { rowCount: Number(res.changes ?? 0) };
  }

  async execBatch(sql: string): Promise<void> {
    const db = getDb();
    db.exec(sql);
  }

  async transaction<T>(fn: (tx: DbClient) => Promise<T>): Promise<T> {
    const prev = this.txMutex;
    let release!: () => void;
    this.txMutex = new Promise<void>((resolve) => {
      release = resolve;
    });

    await prev;
    const db = getDb();
    db.exec("BEGIN IMMEDIATE");
    try {
      const result = await fn(this);
      db.exec("COMMIT");
      return result;
    } catch (err) {
      try {
        db.exec("ROLLBACK");
      } catch {
        // ignore rollback error
      }
      throw err;
    } finally {
      release();
    }
  }
}

class PostgresDbClient implements DbClient {
  driver = "postgres" as const;

  constructor(private readonly executor: PgQueryable) {}

  async query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
    const res = await this.executor.query<T>(sql, params);
    return res.rows;
  }

  async queryOne<T = Record<string, unknown>>(
    sql: string,
    params: unknown[] = [],
  ): Promise<T | null> {
    const res = await this.executor.query<T>(sql, params);
    return res.rows[0] ?? null;
  }

  async execute(sql: string, params: unknown[] = []): Promise<{ rowCount: number }> {
    const res = await this.executor.query(sql, params);
    return { rowCount: Number(res.rowCount ?? res.affectedRows ?? 0) };
  }

  async execBatch(sql: string): Promise<void> {
    if (this.executor.exec) {
      await this.executor.exec(sql);
    } else {
      await this.executor.query(sql);
    }
  }

  async transaction<T>(fn: (tx: DbClient) => Promise<T>): Promise<T> {
    if (this.executor.transaction) {
      return this.executor.transaction(async (txExec) => fn(new PostgresDbClient(txExec)));
    }

    const pool = getTestPgExecutor() ? null : getPgPool();
    if (pool && pool === this.executor) {
      const client: PoolClient = await pool.connect();
      const txClient = new PostgresDbClient(client);
      try {
        await client.query("BEGIN");
        const result = await fn(txClient);
        await client.query("COMMIT");
        return result;
      } catch (err) {
        try {
          await client.query("ROLLBACK");
        } catch {
          // ignore rollback error
        }
        throw err;
      } finally {
        client.release();
      }
    }

    await this.executor.query("BEGIN");
    try {
      const result = await fn(this);
      await this.executor.query("COMMIT");
      return result;
    } catch (err) {
      try {
        await this.executor.query("ROLLBACK");
      } catch {
        // ignore rollback error
      }
      throw err;
    }
  }
}

const sqliteSingleton = new SqliteDbClient();

export function getDbClient(): DbClient {
  const testPg = getTestPgExecutor();
  const driver = getDatabaseDriver(Boolean(testPg));

  if (driver === "postgres") {
    const executor = getActivePgExecutor();
    if (!executor) {
      throw new Error("PostgreSQL driver selected, but no pool or test executor is initialized.");
    }
    return new PostgresDbClient(executor);
  }

  return sqliteSingleton;
}

export function getActiveDbDriverName(): "postgres" | "sqlite" {
  return getDatabaseDriver(Boolean(getTestPgExecutor()));
}

// ---------------------------------------------------------------------------
// Cross-backend type coercion helpers (PostgreSQL NUMERIC/DATE/JSONB vs SQLite)
// ---------------------------------------------------------------------------

export function toNullableNumber(val: unknown): number | null {
  if (val === null || val === undefined || val === "") return null;
  const num = Number(val);
  return Number.isNaN(num) ? null : num;
}

export function toNumber(val: unknown, fallback = 0): number {
  if (val === null || val === undefined || val === "") return fallback;
  const num = Number(val);
  return Number.isNaN(num) ? fallback : num;
}

export function toBool(val: unknown): boolean {
  return val === true || val === 1 || val === "1" || val === "true";
}

export function toIsoDate(val: unknown): string | null {
  if (val === null || val === undefined || val === "") return null;
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  const str = String(val);
  return str.length >= 10 ? str.slice(0, 10) : str;
}

export function toIsoTimestamp(val: unknown): string {
  if (val === null || val === undefined || val === "") return new Date().toISOString();
  if (val instanceof Date) return val.toISOString();
  return String(val);
}

export function parseJsonArray<T = string>(val: unknown): T[] {
  if (Array.isArray(val)) return val as T[];
  if (typeof val !== "string" || !val.trim()) return [];
  try {
    const parsed = JSON.parse(val);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

export function parseJsonObject<T extends Record<string, unknown>>(val: unknown, fallback: T): T {
  if (val && typeof val === "object" && !Array.isArray(val)) {
    return { ...fallback, ...(val as Partial<T>) };
  }
  if (typeof val !== "string" || !val.trim()) return fallback;
  try {
    const parsed = JSON.parse(val);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return { ...fallback, ...(parsed as Partial<T>) };
    }
    return fallback;
  } catch {
    return fallback;
  }
}
