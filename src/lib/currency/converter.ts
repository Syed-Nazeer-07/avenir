import type { CurrencyCode, ExchangeRateSnapshot } from "@/types/domain";

export const DEFAULT_EXCHANGE_RATES: Record<CurrencyCode, ExchangeRateSnapshot> = {
  USD: {
    baseCurrency: "USD",
    targetCurrency: "USD",
    rateFromUsd: 1,
    rateDate: "2026-12-01",
    sourceName: "Reference FX Snapshot (USD Base)",
  },
  EUR: {
    baseCurrency: "USD",
    targetCurrency: "EUR",
    rateFromUsd: 0.946,
    rateDate: "2026-12-01",
    sourceName: "ECB / Federal Reserve Reference Snapshot",
  },
  GBP: {
    baseCurrency: "USD",
    targetCurrency: "GBP",
    rateFromUsd: 0.788,
    rateDate: "2026-12-01",
    sourceName: "ECB / Federal Reserve Reference Snapshot",
  },
  CAD: {
    baseCurrency: "USD",
    targetCurrency: "CAD",
    rateFromUsd: 1.405,
    rateDate: "2026-12-01",
    sourceName: "Bank of Canada / Federal Reserve Reference Snapshot",
  },
  CHF: {
    baseCurrency: "USD",
    targetCurrency: "CHF",
    rateFromUsd: 0.884,
    rateDate: "2026-12-01",
    sourceName: "SNB / Federal Reserve Reference Snapshot",
  },
  AUD: {
    baseCurrency: "USD",
    targetCurrency: "AUD",
    rateFromUsd: 1.545,
    rateDate: "2026-12-01",
    sourceName: "RBA / Federal Reserve Reference Snapshot",
  },
  SGD: {
    baseCurrency: "USD",
    targetCurrency: "SGD",
    rateFromUsd: 1.342,
    rateDate: "2026-12-01",
    sourceName: "MAS / Federal Reserve Reference Snapshot",
  },
  SEK: {
    baseCurrency: "USD",
    targetCurrency: "SEK",
    rateFromUsd: 10.95,
    rateDate: "2026-12-01",
    sourceName: "Sveriges Riksbank / Federal Reserve Reference Snapshot",
  },
  JPY: {
    baseCurrency: "USD",
    targetCurrency: "JPY",
    rateFromUsd: 152.4,
    rateDate: "2026-12-01",
    sourceName: "Bank of Japan / Federal Reserve Reference Snapshot",
  },
  INR: {
    baseCurrency: "USD",
    targetCurrency: "INR",
    rateFromUsd: 84.6,
    rateDate: "2026-12-01",
    sourceName: "RBI / Federal Reserve Reference Snapshot",
  },
};

export interface ConversionResult {
  amount: number;
  fromCurrency: CurrencyCode;
  toCurrency: CurrencyCode;
  effectiveRate: number;
  rateDate: string;
  sourceName: string;
}

export function convertCurrency(
  amount: number | null,
  fromCurrency: CurrencyCode,
  toCurrency: CurrencyCode,
  rates: Record<CurrencyCode, ExchangeRateSnapshot> = DEFAULT_EXCHANGE_RATES,
): ConversionResult | null {
  if (amount === null || Number.isNaN(amount)) return null;
  const fromSnap = rates[fromCurrency];
  const toSnap = rates[toCurrency];
  if (!fromSnap || !toSnap) return null;

  if (fromCurrency === toCurrency) {
    return {
      amount: Math.round(amount),
      fromCurrency,
      toCurrency,
      effectiveRate: 1,
      rateDate: toSnap.rateDate,
      sourceName: toSnap.sourceName,
    };
  }

  const usdAmount = amount / fromSnap.rateFromUsd;
  const converted = usdAmount * toSnap.rateFromUsd;
  const effectiveRate = toSnap.rateFromUsd / fromSnap.rateFromUsd;

  return {
    amount: Math.round(converted),
    fromCurrency,
    toCurrency,
    effectiveRate: Number(effectiveRate.toFixed(4)),
    rateDate: toSnap.rateDate,
    sourceName: toSnap.sourceName,
  };
}

const CURRENCY_PREFIX: Record<CurrencyCode, string> = {
  USD: "US$",
  GBP: "£",
  EUR: "€",
  CAD: "CA$",
  CHF: "CHF ",
  AUD: "A$",
  SGD: "S$",
  SEK: "SEK ",
  JPY: "¥",
  INR: "₹",
};

export function formatMoney(amount: number | null, currency: CurrencyCode): string {
  if (amount === null || Number.isNaN(amount)) return "Not published";
  const formatted = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
  return `${CURRENCY_PREFIX[currency]}${formatted}`;
}
