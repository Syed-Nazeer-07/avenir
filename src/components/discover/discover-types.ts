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
  item: DiscoverProgram,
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

/** Public, compact search index. Never serialize full source records or user data. */
export interface DiscoverProgram {
  program: Pick<EnrichedProgram["program"], "id" | "slug" | "name" | "countrySlug" | "subject" | "specialization" | "department" | "degreeLevel" | "studyFormat" | "durationMonths" | "intakeTerms" | "applicationStatus" | "applicationDeadline" | "tuitionAnnualAmount" | "currency" | "feeCategory" | "minGpa4Scale" | "ieltsMin" | "toeflMin" | "grePolicy" | "scholarshipIds" | "verificationStatus">;
  university: Pick<EnrichedProgram["university"], "slug" | "name" | "shortName" | "city" | "heroImage">;
  country: Pick<EnrichedProgram["country"], "name">;
}

export function toDiscoverProgram({ program, university, country }: EnrichedProgram): DiscoverProgram {
  return {
    program: { id: program.id, slug: program.slug, name: program.name, countrySlug: program.countrySlug, subject: program.subject, specialization: program.specialization, department: program.department, degreeLevel: program.degreeLevel, studyFormat: program.studyFormat, durationMonths: program.durationMonths, intakeTerms: program.intakeTerms, applicationStatus: program.applicationStatus, applicationDeadline: program.applicationDeadline, tuitionAnnualAmount: program.tuitionAnnualAmount, currency: program.currency, feeCategory: program.feeCategory, minGpa4Scale: program.minGpa4Scale, ieltsMin: program.ieltsMin, toeflMin: program.toeflMin, grePolicy: program.grePolicy, scholarshipIds: program.scholarshipIds, verificationStatus: program.verificationStatus },
    university: { slug: university.slug, name: university.name, shortName: university.shortName, city: university.city, heroImage: university.heroImage },
    country: { name: country.name },
  };
}

export function filterDiscoverPrograms(
  catalogue: DiscoverProgram[],
  filters: DiscoverFilterState,
  rates: Record<CurrencyCode, ExchangeRateSnapshot>,
  referenceDateIso: string,
): DiscoverProgram[] {
  const num = (value: string) => value.trim() && Number.isFinite(Number(value)) ? Number(value) : undefined;
  const equal = (filter: string, value: string) => !filter || filter === "all" || filter === value;
  const includes = (value: string, pattern: string) => value.toLowerCase().includes(pattern.trim().toLowerCase());
  const minDuration = num(filters.minDurationMonths);
  const maxDuration = num(filters.maxDurationMonths);
  const minTuition = num(filters.minTuitionUsd);
  const maxTuition = num(filters.maxTuitionUsd);
  const gpa = num(filters.maxMinGpa);
  const ielts = num(filters.maxIelts);
  const toefl = num(filters.maxToefl);
  const usd = (item: DiscoverProgram) => {
    const { tuitionAnnualAmount, currency } = item.program;
    const rate = rates[currency]?.rateFromUsd ?? 0;
    return tuitionAnnualAmount !== null && rate > 0 ? tuitionAnnualAmount / rate : null;
  };
  const filtered = catalogue.filter((item) => {
    const { program: p, university: u, country: c } = item;
    if (!equal(filters.country, p.countrySlug) || !equal(filters.degree, p.degreeLevel) ||
        !equal(filters.subject, p.subject) || !equal(filters.studyFormat, p.studyFormat) ||
        !equal(filters.status, p.applicationStatus) || !equal(filters.gre, p.grePolicy)) return false;
    if (filters.city !== "all" && !includes(u.city, filters.city)) return false;
    if (!includes(p.specialization, filters.specialization)) return false;
    if (filters.intake !== "all" && filters.intake.trim() && !p.intakeTerms.some((t) => includes(t, filters.intake))) return false;
    if (filters.scholarship && p.scholarshipIds.length === 0) return false;
    if (minDuration !== undefined && minDuration > 0 && p.durationMonths < minDuration) return false;
    if (maxDuration !== undefined && maxDuration > 0 && p.durationMonths > maxDuration) return false;
    if (gpa !== undefined && p.minGpa4Scale !== null && p.minGpa4Scale > gpa) return false;
    if (ielts !== undefined && p.ieltsMin !== null && p.ieltsMin > ielts) return false;
    if (toefl !== undefined && toefl > 0 && p.toeflMin !== null && p.toeflMin > toefl) return false;
    if (filters.maxDeadlineDate && (!p.applicationDeadline || p.applicationDeadline > filters.maxDeadlineDate)) return false;
    const tuition = usd(item);
    if (minTuition !== undefined && minTuition > 0 && (tuition === null || tuition < minTuition)) return false;
    if (maxTuition !== undefined && maxTuition >= 0 && (tuition === null || tuition > maxTuition)) return false;
    if (filters.q.trim() && ![p.name, p.subject, p.specialization, p.department, p.studyFormat, u.name, u.shortName, u.city, c.name].some((v) => includes(v, filters.q))) return false;
    return true;
  });
  const tie = (a: DiscoverProgram, b: DiscoverProgram) =>
    a.university.name.localeCompare(b.university.name) || a.program.name.localeCompare(b.program.name);
  const deadlineBucket = (date: string | null) => date ? (date >= referenceDateIso ? 0 : 2) : 1;
  return filtered.sort((a, b) => {
    if (filters.sort === "name_asc") return tie(a, b);
    if (filters.sort === "duration_asc") return a.program.durationMonths - b.program.durationMonths || tie(a, b);
    if (filters.sort === "tuition_asc" || filters.sort === "tuition_desc") {
      const av = usd(a), bv = usd(b);
      if (av === null || bv === null) return av === bv ? tie(a, b) : av === null ? 1 : -1;
      return (filters.sort === "tuition_asc" ? av - bv : bv - av) || tie(a, b);
    }
    const ad = a.program.applicationDeadline, bd = b.program.applicationDeadline;
    return deadlineBucket(ad) - deadlineBucket(bd) || (ad ?? "").localeCompare(bd ?? "") || tie(a, b);
  });
}

/** Only show a campus image on its first matching program in the current page.
 * Courses remain independently sorted and filterable; a campus photo is not a course photo.
 */
export function firstCampusPhotoProgramIds(items: readonly DiscoverProgram[]): Set<string> {
  const seen = new Set<string>();
  const ids = new Set<string>();
  for (const { university, program } of items) {
    const source = university.heroImage?.trim();
    if (!source || seen.has(source)) continue;
    seen.add(source);
    ids.add(program.id);
  }
  return ids;
}
