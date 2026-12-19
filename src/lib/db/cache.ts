import { getActiveDbDriverName } from "@/lib/db/adapter";

/**
 * Lightweight async in-memory catalogue cache keyed by active database driver + target.
 * Single-flight dedupes concurrent cold loads and invalidates on admin mutations or DB resets.
 */

type CacheEntry<T> = {
  value: T;
  expiresAt: number;
};

const DEFAULT_TTL_MS = 60_000;

const globalStore = globalThis as unknown as {
  __avenirCatalogueCache?: Map<string, CacheEntry<unknown>>;
  __avenirCacheInflight?: Map<string, Promise<unknown>>;
};

function getStore(): Map<string, CacheEntry<unknown>> {
  if (!globalStore.__avenirCatalogueCache) {
    globalStore.__avenirCatalogueCache = new Map();
  }
  return globalStore.__avenirCatalogueCache;
}

function getInflight(): Map<string, Promise<unknown>> {
  if (!globalStore.__avenirCacheInflight) {
    globalStore.__avenirCacheInflight = new Map();
  }
  return globalStore.__avenirCacheInflight;
}

function buildCacheKey(key: string): string {
  const driver = getActiveDbDriverName();
  const target =
    driver === "postgres"
      ? (process.env.DATABASE_URL ?? "pg-test").slice(0, 64)
      : (process.env.AVENIR_DB_PATH ?? "default");
  return `${driver}:${target}::${key}`;
}

export async function getCachedCatalogueValue<T>(
  key: string,
  loader: () => Promise<T>,
  ttlMs = DEFAULT_TTL_MS,
): Promise<T> {
  const fullKey = buildCacheKey(key);
  const store = getStore();
  const hit = store.get(fullKey);
  const now = Date.now();

  if (hit && hit.expiresAt > now) {
    return hit.value as T;
  }

  const inflight = getInflight();
  const pending = inflight.get(fullKey);
  if (pending) {
    return (await pending) as T;
  }

  const promise = loader()
    .then((value) => {
      store.set(fullKey, { value, expiresAt: Date.now() + ttlMs });
      return value;
    })
    .finally(() => {
      inflight.delete(fullKey);
    });

  inflight.set(fullKey, promise);
  return promise;
}

export function invalidateCatalogueCache(): void {
  getStore().clear();
  getInflight().clear();
}
