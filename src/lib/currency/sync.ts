import { randomUUID } from "node:crypto";
import { z } from "zod";
import { invalidateCatalogueCache } from "@/lib/db/cache";
import { getDbClient, toIsoDate, toIsoTimestamp, toNumber } from "@/lib/db/adapter";
import { getExchangeRates } from "@/lib/db/repositories/catalogue";
import { ensureSeeded } from "@/lib/db/seed";
import type { CurrencyCode, ExchangeRateSnapshot } from "@/types/domain";

const TARGET_CURRENCIES: CurrencyCode[] = [
  "USD",
  "EUR",
  "GBP",
  "CAD",
  "CHF",
  "AUD",
  "SGD",
  "SEK",
  "JPY",
  "INR",
];

const fxRatesPayloadSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  rates: z.object({
    EUR: z.number().positive().finite(),
    GBP: z.number().positive().finite(),
    CAD: z.number().positive().finite(),
    CHF: z.number().positive().finite(),
    AUD: z.number().positive().finite(),
    SGD: z.number().positive().finite(),
    SEK: z.number().positive().finite(),
    JPY: z.number().positive().finite(),
    INR: z.number().positive().finite(),
  }),
});

export interface FxSyncRunRecord {
  id: string;
  provider: string;
  status: "succeeded" | "failed";
  ratesUpdated: number;
  rateDate: string | null;
  errorMessage: string | null;
  createdAt: string;
}

export interface FxSyncResult {
  ok: boolean;
  provider: string;
  rateDate: string | null;
  ratesUpdated: number;
  fallbackUsed: boolean;
  error?: string;
  rates: Record<CurrencyCode, ExchangeRateSnapshot>;
}

async function fetchFromFrankfurter(fetchImpl: typeof fetch): Promise<{
  provider: string;
  rateDate: string;
  rates: Record<CurrencyCode, number>;
}> {
  const res = await fetchImpl(
    "https://api.frankfurter.app/latest?from=USD&to=EUR,GBP,CAD,CHF,AUD,SGD,SEK,JPY,INR",
    { signal: AbortSignal.timeout(7_000) },
  );
  if (!res.ok) {
    throw new Error(`Frankfurter HTTP ${res.status}`);
  }
  const raw = (await res.json()) as { date?: unknown; rates?: unknown };
  const parsed = fxRatesPayloadSchema.parse({ date: raw.date, rates: raw.rates });
  return {
    provider: "Frankfurter / ECB Reference Feed",
    rateDate: parsed.date,
    rates: { USD: 1, ...parsed.rates },
  };
}

async function fetchFromOpenErApi(fetchImpl: typeof fetch): Promise<{
  provider: string;
  rateDate: string;
  rates: Record<CurrencyCode, number>;
}> {
  const res = await fetchImpl("https://open.er-api.com/v6/latest/USD", {
    signal: AbortSignal.timeout(7_000),
  });
  if (!res.ok) {
    throw new Error(`Open ER-API HTTP ${res.status}`);
  }
  const raw = (await res.json()) as { time_last_update_utc?: string; rates?: unknown };
  const parsedDate = raw.time_last_update_utc
    ? new Date(raw.time_last_update_utc).toISOString().slice(0, 10)
    : new Date().toISOString().slice(0, 10);
  const parsed = fxRatesPayloadSchema.parse({ date: parsedDate, rates: raw.rates });
  return {
    provider: "Open ExchangeRate-API Reference Feed",
    rateDate: parsed.date,
    rates: { USD: 1, ...parsed.rates },
  };
}

export async function getLatestFxSyncRun(): Promise<FxSyncRunRecord | null> {
  await ensureSeeded();
  const db = getDbClient();
  const row = await db.queryOne<Record<string, unknown>>(
    "SELECT * FROM fx_sync_runs ORDER BY created_at DESC LIMIT 1",
  );
  if (!row) return null;
  return {
    id: String(row.id),
    provider: String(row.provider),
    status: row.status as "succeeded" | "failed",
    ratesUpdated: toNumber(row.rates_updated, 0),
    rateDate: toIsoDate(row.rate_date),
    errorMessage: row.error_message ? String(row.error_message) : null,
    createdAt: toIsoTimestamp(row.created_at),
  };
}

export async function syncExchangeRates(options?: {
  fetchImpl?: typeof fetch;
}): Promise<FxSyncResult> {
  await ensureSeeded();
  const db = getDbClient();
  const fetchImpl = options?.fetchImpl ?? fetch;
  const nowIso = new Date().toISOString();

  let synced: {
    provider: string;
    rateDate: string;
    rates: Record<CurrencyCode, number>;
  } | null = null;
  const errors: string[] = [];

  for (const fetcher of [fetchFromFrankfurter, fetchFromOpenErApi]) {
    try {
      synced = await fetcher(fetchImpl);
      break;
    } catch (err) {
      errors.push(err instanceof Error ? err.message : "FX fetch failed");
    }
  }

  if (!synced) {
    const errMsg = errors.join(" | ").slice(0, 400);
    await db.execute(
      `INSERT INTO fx_sync_runs (id, provider, status, rates_updated, rate_date, error_message, created_at)
       VALUES ($1, $2, 'failed', 0, NULL, $3, $4)`,
      [randomUUID(), "Frankfurter / Open ER-API", errMsg, nowIso],
    );
    return {
      ok: false,
      provider: "Cached Snapshot Fallback",
      rateDate: null,
      ratesUpdated: 0,
      fallbackUsed: true,
      error: errMsg,
      rates: await getExchangeRates(),
    };
  }

  const finalSynced = synced;
  await db.transaction(async (tx) => {
    for (const currency of TARGET_CURRENCIES) {
      await tx.execute(
        `INSERT INTO exchange_rates (target_currency, base_currency, rate_from_usd, rate_date, source_name)
         VALUES ($1, 'USD', $2, $3, $4)
         ON CONFLICT (target_currency) DO UPDATE SET
           rate_from_usd = EXCLUDED.rate_from_usd,
           rate_date = EXCLUDED.rate_date,
           source_name = EXCLUDED.source_name`,
        [currency, finalSynced.rates[currency], finalSynced.rateDate, finalSynced.provider],
      );
    }
    await tx.execute(
      `INSERT INTO fx_sync_runs (id, provider, status, rates_updated, rate_date, error_message, created_at)
       VALUES ($1, $2, 'succeeded', $3, $4, NULL, $5)`,
      [
        randomUUID(),
        finalSynced.provider,
        TARGET_CURRENCIES.length,
        finalSynced.rateDate,
        nowIso,
      ],
    );
  });

  invalidateCatalogueCache();

  return {
    ok: true,
    provider: finalSynced.provider,
    rateDate: finalSynced.rateDate,
    ratesUpdated: TARGET_CURRENCIES.length,
    fallbackUsed: false,
    rates: await getExchangeRates(),
  };
}
