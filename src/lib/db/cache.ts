import { createHash } from "node:crypto";
import { unstable_cache, revalidateTag, revalidatePath } from "next/cache";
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
const PUBLIC_CATALOGUE_TAG = "avenir-public-catalogue-v4";
const PERSISTENT_TTL_SECONDS = 180;

function isPersistentCatalogueCacheEnabled(): boolean {
  return process.env.VERCEL === "1" && process.env.NODE_ENV === "production" && Boolean(process.env.DATABASE_URL) && process.env.VITEST !== "true" && process.env.PLAYWRIGHT_TEST !== "1";
}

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
      ? createHash("sha256").update(process.env.DATABASE_URL ?? "pg-test").digest("hex")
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

  // Only catalogue reads use this cache; no cookies, sessions, profile or student data are included.
  const load = isPersistentCatalogueCacheEnabled()
    ? unstable_cache(loader, [PUBLIC_CATALOGUE_TAG, fullKey], { revalidate: PERSISTENT_TTL_SECONDS, tags: [PUBLIC_CATALOGUE_TAG] })
    : loader;
  const promise = load()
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

/** Called after successful catalogue edits from admin route handlers (never from seeding). */
export function revalidatePublicCatalogue(): void {
  invalidateCatalogueCache();
  if (isPersistentCatalogueCacheEnabled()) {
    revalidateTag(PUBLIC_CATALOGUE_TAG, { expire: 0 });
    revalidatePath("/");
  }
}
