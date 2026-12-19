import { convertCurrency, formatMoney } from "@/lib/currency/converter";
import type { EnrichedProgram } from "@/lib/db/repositories/catalogue";
import type { CurrencyCode, ExchangeRateSnapshot } from "@/types/domain";

export interface DiscoverFilterState {
  q: string;
  country: string;
  city: string;
  degree: string;
  subject: string;
  specialization: string;
  studyFormat: string;
  minDurationMonths: string;
  maxDurationMonths: string;
  minTuitionUsd: string;
  maxTuitionUsd: string;
  intake: string;
  maxMinGpa: string;
  maxIelts: string;
  maxToefl: string;
  gre: string;
  scholarship: boolean;
  status: string;
  maxDeadlineDate: string;
  sort: "deadline_asc" | "tuition_asc" | "tuition_desc" | "duration_asc" | "name_asc";
}

export const DEFAULT_DISCOVER_FILTERS: DiscoverFilterState = {
  q: "",
  country: "all",
  city: "all",
  degree: "all",
  subject: "all",
  specialization: "",
  studyFormat: "all",
  minDurationMonths: "",
  maxDurationMonths: "",
  minTuitionUsd: "",
  maxTuitionUsd: "",
  intake: "all",
  maxMinGpa: "",
  maxIelts: "",
  maxToefl: "",
  gre: "all",
  scholarship: false,
  status: "all",
  maxDeadlineDate: "",
  sort: "deadline_asc",
};

export function buildDiscoverSearchParams(
  next: DiscoverFilterState,
  page = 1,
): string {
  const sp = new URLSearchParams();
  if (next.q.trim()) sp.set("q", next.q.trim());
  if (next.country !== "all") sp.set("country", next.country);
  if (next.city !== "all") sp.set("city", next.city);
  if (next.degree !== "all") sp.set("degree", next.degree);
  if (next.subject !== "all") sp.set("subject", next.subject);
  if (next.specialization.trim()) sp.set("specialization", next.specialization.trim());
  if (next.studyFormat !== "all") sp.set("studyFormat", next.studyFormat);
  if (next.minDurationMonths) sp.set("minDurationMonths", next.minDurationMonths);
  if (next.maxDurationMonths) sp.set("maxDurationMonths", next.maxDurationMonths);
  if (next.minTuitionUsd) sp.set("minTuitionUsd", next.minTuitionUsd);
  if (next.maxTuitionUsd) sp.set("maxTuitionUsd", next.maxTuitionUsd);
  if (next.intake !== "all") sp.set("intake", next.intake);
  if (next.maxMinGpa) sp.set("maxMinGpa", next.maxMinGpa);
  if (next.maxIelts) sp.set("maxIelts", next.maxIelts);
  if (next.maxToefl) sp.set("maxToefl", next.maxToefl);
  if (next.gre !== "all") sp.set("gre", next.gre);
  if (next.scholarship) sp.set("scholarship", "true");
  if (next.status !== "all") sp.set("status", next.status);
  if (next.maxDeadlineDate) sp.set("maxDeadlineDate", next.maxDeadlineDate);
  if (next.sort !== "deadline_asc") sp.set("sort", next.sort);
  if (page > 1) sp.set("page", String(page));
  return sp.toString();
}

export function renderProgramTuition(
  item: EnrichedProgram,
  displayCurrency: "ORIGINAL" | CurrencyCode,
  rates: Record<CurrencyCode, ExchangeRateSnapshot>,
): { primary: string; secondary: string } {
  const { tuitionAnnualAmount, currency } = item.program;
  if (tuitionAnnualAmount === null) {
    return { primary: "Variable / See source", secondary: item.program.feeCategory };
  }
  if (tuitionAnnualAmount === 0) {
    return { primary: `Free (${currency} 0)`, secondary: item.program.feeCategory };
  }
  if (displayCurrency === "ORIGINAL" || displayCurrency === currency) {
    return {
      primary: formatMoney(tuitionAnnualAmount, currency),
      secondary: item.program.feeCategory,
    };
  }
  const converted = convertCurrency(tuitionAnnualAmount, currency, displayCurrency, rates);
  return {
    primary: converted ? formatMoney(converted.amount, displayCurrency) : "N/A",
    secondary: `Native: ${formatMoney(tuitionAnnualAmount, currency)} (${rates[displayCurrency].rateDate})`,
  };
}
