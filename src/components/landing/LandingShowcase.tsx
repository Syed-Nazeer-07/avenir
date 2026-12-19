"use client";

import { InteractiveComparisonSection } from "@/components/landing/InteractiveComparisonSection";
import { EligibilityAndCostSection } from "@/components/landing/EligibilityAndCostSection";
import { JourneyAndScholarshipsSection } from "@/components/landing/JourneyAndScholarshipsSection";
import { WorkspacePreviewAndFaqSection } from "@/components/landing/WorkspacePreviewAndFaqSection";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Search,
  ShieldCheck,
} from "lucide-react";
import { Badge, VerificationBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Reveal } from "@/components/ui/Reveal";
import { convertCurrency, formatMoney } from "@/lib/currency/converter";
import { computeDeadlineState } from "@/lib/deadlines/calculator";
import type { EnrichedProgram } from "@/lib/db/repositories/catalogue";
import type {
  CountryRecord,
  CurrencyCode,
  ExchangeRateSnapshot,
  ScholarshipRecord,
} from "@/types/domain";
import { cn } from "@/lib/utils/cn";

const FAQ_ITEMS = [
  {
    id: "faq-verification",
    question: "How does Avenir verify university tuition, deadlines, and admission criteria?",
    answer:
      "Every institution, program, and scholarship in Avenir records its official source organization, source URL, applicable academic year, fee category, and last verified date. When an institution uses holistic admissions without a numeric cutoff or bills variable per-credit fees, Avenir displays 'Not published' or 'Partial official data' rather than inventing numbers.",
  },
  {
    id: "faq-eligibility",
    question: "Does Avenir calculate percentage acceptance chances or guarantee admission?",
    answer:
      "No. Avenir explicitly avoids fabricated acceptance probabilities or labeling selective institutions as guaranteed safeties. Instead, the Eligibility audit evaluates your GPA, language scores, and standardized tests against published minimum requirements and clarifies missing information.",
  },
  {
    id: "faq-scales",
    question: "How are international grading scales like 10-point CGPA, UK Honours, or German grades handled?",
    answer:
      "Avenir stores your original grading scale alongside your score. Linear scales include orientation equivalence notes, while non-linear classifications such as UK Honours or German 1.0–5.0 systems link directly to official country-equivalency guidance.",
  },
  {
    id: "faq-privacy",
    question: "Are uploaded transcripts, statements of purpose, and test reports kept private?",
    answer:
      "Yes. Uploaded files are validated by file extension, MIME type, and file header signature, stored outside public web directories or inside private Supabase Storage buckets with Row-Level Security, and served solely via authenticated ownership checks.",
  },
  {
    id: "faq-cost",
    question: "Do I need a paid subscription or external AI key to use Avenir?",
    answer:
      "No. Discovery across 200 programs, side-by-side comparison, shortlisting, eligibility checking, application tracking, cost estimation, scholarships, and roadmap planning all run natively without paid external subscriptions.",
  },
];

const ROADMAP_PHASES = [
  {
    id: "phase-discovery",
    step: "01",
    window: "12–14 months before entry",
    title: "Discovery & shortlisting",
    summary:
      "Filter 12 destinations by curriculum focus, research vs. coursework format, and statutory tuition tiers before testing windows close.",
    deliverables: [
      "Audit language exemptions and prerequisite module requirements per program",
      "Shortlist 6–8 balanced targets across tuition bands and deadlines",
      "Verify whether GRE or APS/uni-assist VPD pre-certification applies",
    ],
  },
  {
    id: "phase-testing",
    step: "02",
    window: "8–11 months before entry",
    title: "Language & standardized exams",
    summary:
      "Schedule IELTS Academic, TOEFL iBT, or GRE General windows early enough to account for official institutional score reporting.",
    deliverables: [
      "Clear published minimum subscore thresholds (e.g., speaking/writing requirements for TA roles)",
      "Dispatch official test codes well ahead of December and January cutoffs",
      "Record verified scores inside your profile for real-time eligibility audits",
    ],
  },
  {
    id: "phase-dossier",
    step: "03",
    window: "4–7 months before entry",
    title: "Academic dossier & funding",
    summary:
      "Compile transcripts, academic CV, statements of purpose, and separate scholarship applications (Gates Cambridge, ESOP, DAAD, Fulbright).",
    deliverables: [
      "Note early November/December scholarship deadlines that precede regular admission",
      "Organize faculty references and module descriptions cleanly in your Document Vault",
      "Confirm certified translation requirements for non-English transcripts",
    ],
  },
  {
    id: "phase-submission",
    step: "04",
    window: "2–4 months before entry",
    title: "Application submission & interviews",
    summary:
      "Track portal credentials, application fees, and faculty interview stages across unified list and Kanban pipelines.",
    deliverables: [
      "Submit early-round cohorts ahead of priority scholarship windows",
      "Log official application fee payments and submission confirmations",
      "Prepare technical or portfolio interviews for research-intensive degrees",
    ],
  },
  {
    id: "phase-visa",
    step: "05",
    window: "1–3 months before entry",
    title: "Financial proof & visa authorization",
    summary:
      "Prepare confirmed financial maintenance proof (I-20, UKVI, blocked account, or GIC) and accommodation before departure.",
    deliverables: [
      "Reconcile confirmed tuition minus verified scholarship offsets in the Cost Estimator",
      "Gather official visa financial maintenance documents linked from Destination guides",
      "Review post-study work authorization rules (OPT, Graduate Route, PGWP)",
    ],
  },
];

export function LandingShowcase({
  isAuthenticated,
  countries,
  programs,
  scholarships,
  rates,
  universityCount,
  referenceDateIso,
}: {
  isAuthenticated: boolean;
  countries: CountryRecord[];
  programs: EnrichedProgram[];
  scholarships: ScholarshipRecord[];
  rates: Record<CurrencyCode, ExchangeRateSnapshot>;
  universityCount: number;
  referenceDateIso: string;
}) {
  const referenceDate = useMemo(
    () => new Date(`${referenceDateIso}T12:00:00Z`),
    [referenceDateIso],
  );
  const router = useRouter();
  const [heroQuery, setHeroQuery] = useState("");
  const [heroDegree, setHeroDegree] = useState("all");
  const [searchFocused, setSearchFocused] = useState(false);

  const [programFilterDegree, setProgramFilterDegree] = useState<
    "all" | "bachelor" | "master" | "phd"
  >("master");
  const [programFilterSubject, setProgramFilterSubject] = useState<string>("all");
  const [compareCurrency, setCompareCurrency] = useState<"ORIGINAL" | CurrencyCode>("USD");
  const [activePhaseId, setActivePhaseId] = useState<string>(ROADMAP_PHASES[0].id);
  const [scholarshipTab, setScholarshipTab] = useState<
    "all" | "fully_funded" | "partially_funded" | "tuition_only"
  >("all");

  // Count universities per country from programs map
  const uniCountByCountry = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const item of programs) {
      if (!map.has(item.country.slug)) {
        map.set(item.country.slug, new Set());
      }
      map.get(item.country.slug)!.add(item.university.id);
    }
    return map;
  }, [programs]);

  // Live typeahead suggestions across the 50 universities / 200 programs
  const typeaheadMatches = useMemo(() => {
    const q = heroQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    const seen = new Set<string>();
    const results: {
      key: string;
      title: string;
      subtitle: string;
      href: string;
      tag: string;
    }[] = [];

    for (const item of programs) {
      if (heroDegree !== "all" && item.program.degreeLevel !== heroDegree) continue;
      const matchesUni =
        item.university.name.toLowerCase().includes(q) ||
        item.university.shortName.toLowerCase().includes(q) ||
        item.university.city.toLowerCase().includes(q) ||
        item.country.name.toLowerCase().includes(q);
      const matchesProg =
        item.program.name.toLowerCase().includes(q) ||
        item.program.subject.toLowerCase().includes(q) ||
        item.program.specialization.toLowerCase().includes(q);

      if (matchesUni && !seen.has(`uni:${item.university.id}`)) {
        seen.add(`uni:${item.university.id}`);
        results.push({
          key: `uni:${item.university.id}`,
          title: item.university.name,
          subtitle: `${item.university.city}, ${item.country.name}`,
          href: `/universities/${item.university.slug}`,
          tag: "University",
        });
      }
      if (matchesProg && !seen.has(`prog:${item.program.id}`)) {
        seen.add(`prog:${item.program.id}`);
        results.push({
          key: `prog:${item.program.id}`,
          title: item.program.name,
          subtitle: `${item.university.shortName} · ${item.program.studyFormat}`,
          href: `/discover?q=${encodeURIComponent(item.program.name)}`,
          tag: item.program.degreeLevel.toUpperCase(),
        });
      }
      if (results.length >= 6) break;
    }
    return results.slice(0, 6);
  }, [heroQuery, heroDegree, programs]);

  const previewSubjects = useMemo(
    () => [
      "all",
      "Computer Science",
      "Artificial Intelligence",
      "Machine Learning",
      "Cybersecurity",
      "Software Engineering",
    ],
    [],
  );

  const previewPrograms = useMemo(() => {
    return programs
      .filter((item) => {
        if (programFilterDegree !== "all" && item.program.degreeLevel !== programFilterDegree) {
          return false;
        }
        if (programFilterSubject !== "all" && item.program.subject !== programFilterSubject) {
          return false;
        }
        return true;
      })
      .slice(0, 6);
  }, [programs, programFilterDegree, programFilterSubject]);

  const comparisonSample = useMemo(() => {
    const slugs = [
      "eth-msc-computer-science",
      "cmu-ms-computer-science",
      "cambridge-mphil-advanced-computer-science",
    ];
    return slugs
      .map((slug) => programs.find((item) => item.program.slug === slug))
      .filter((item): item is EnrichedProgram => Boolean(item));
  }, [programs]);

  const visibleScholarships = useMemo(() => {
    return scholarships
      .filter((s) => scholarshipTab === "all" || s.fundingCoverage === scholarshipTab)
      .slice(0, 6);
  }, [scholarships, scholarshipTab]);

  const activePhase =
    ROADMAP_PHASES.find((phase) => phase.id === activePhaseId) ?? ROADMAP_PHASES[0];

  function handleHeroSearch(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (heroQuery.trim()) params.set("q", heroQuery.trim());
    if (heroDegree !== "all") params.set("degree", heroDegree);
    const qs = params.toString();
    router.push(qs ? `/discover?${qs}` : "/discover");
  }

  function formatSampleTuition(item: EnrichedProgram): string {
    const { tuitionAnnualAmount, currency } = item.program;
    if (tuitionAnnualAmount === null) return "Variable / See source";
    if (compareCurrency === "ORIGINAL" || compareCurrency === currency) {
      return `${formatMoney(tuitionAnnualAmount, currency)}/yr`;
    }
    const conv = convertCurrency(tuitionAnnualAmount, currency, compareCurrency, rates);
    return conv ? `${formatMoney(conv.amount, compareCurrency)}/yr` : "Rate unavailable";
  }

  const featuredDestination = countries.find((c) => c.slug === "switzerland") ?? countries[0];
  const secondaryDestinations = countries
    .filter((c) => c.slug !== featuredDestination?.slug)
    .slice(0, 11);

  return (
    <div className="bg-[#F7F6F2] text-[#171B19]">
      {/* =====================================================================
          HERO: Asymmetric Editorial Composition + Live Directory Search
         ===================================================================== */}
      <section className="relative border-b border-[#E2DFD7] bg-[#F7F6F2]">
        <div className="mx-auto max-w-[1440px] px-5 pt-10 pb-14 sm:px-8 lg:px-12 lg:pt-16 lg:pb-20">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#705A34]">
                <span className="h-[1px] w-6 bg-[#B6A17A]" aria-hidden="true" />
                <span>Avenir · Global Higher Education Operating System</span>
              </div>

              <h1 className="font-serif text-[2.95rem] sm:text-6xl lg:text-[4.35rem] leading-[1.03] tracking-[-0.025em] text-[#171B19]">
                A world beyond borders.
              </h1>

              <p className="max-w-xl text-base sm:text-[17px] leading-[1.65] text-[#434B47]">
                Discover {universityCount} universities across {countries.length} study destinations,
                compare verified academic programs across official fee schedules, assess admission
                fit transparently, and run every application from shortlist to departure.
              </p>

              {/* Functional University & Program Search + Live Typeahead */}
              <div className="relative max-w-2xl">
                <form
                  onSubmit={handleHeroSearch}
                  role="search"
                  aria-label="University and program discovery"
                  className="rounded-lg border border-[#CCC8BD] bg-[#FFFFFF] p-2 shadow-[0_6px_20px_rgba(23,27,25,0.05)] focus-within:border-[#183D32]"
                >
                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1 flex items-center">
                      <Search
                        className="h-4 w-4 text-[#5B645F] absolute left-3 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        aria-label="Search universities, programs, or subjects"
                        placeholder="Search universities, ML, CS..."
                        value={heroQuery}
                        onFocus={() => setSearchFocused(true)}
                        onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                        onChange={(e) => setHeroQuery(e.target.value)}
                        className="h-10 w-full rounded-md bg-transparent pl-9 pr-3 text-sm text-[#171B19] placeholder:text-[#5B645F] focus:outline-none"
                      />
                    </div>
                    <select
                      aria-label="Preferred degree level"
                      value={heroDegree}
                      onChange={(e) => setHeroDegree(e.target.value)}
                      className="h-10 rounded-md border border-[#E2DFD7] bg-[#F7F6F2] px-3 text-sm text-[#171B19] focus:border-[#183D32]"
                    >
                      <option value="all">All degrees</option>
                      <option value="bachelor">Bachelor&apos;s</option>
                      <option value="master">Master&apos;s</option>
                      <option value="phd">Doctoral (PhD)</option>
                    </select>
                    <Button type="submit" size="md" className="sm:px-5 shrink-0">
                      Search directory
                    </Button>
                  </div>
                </form>

                {searchFocused && typeaheadMatches.length > 0 ? (
                  <div
                    role="listbox"
                    aria-label="Quick directory suggestions"
                    className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 rounded-lg border border-[#CCC8BD] bg-[#FFFFFF] p-1.5 shadow-[0_14px_32px_rgba(23,27,25,0.12)]"
                  >
                    {typeaheadMatches.map((match) => (
                      <Link
                        key={match.key}
                        href={match.href}
                        role="option"
                        aria-selected={false}
                        className="flex items-center justify-between gap-3 rounded-md px-3 py-2 text-left hover:bg-[#F7F6F2] transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#171B19] truncate">
                            {match.title}
                          </p>
                          <p className="text-xs text-[#5B645F] truncate">{match.subtitle}</p>
                        </div>
                        <Badge tone="neutral">{match.tag}</Badge>
                      </Link>
                    ))}
                  </div>
                ) : null}

                <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#5B645F]">
                  <span className="font-medium text-[#434B47]">Popular tracks:</span>
                  {[
                    { label: "Machine Learning", href: "/discover?subject=Machine+Learning" },
                    { label: "Cybersecurity", href: "/discover?subject=Cybersecurity" },
                    { label: "Zero-tuition Germany", href: "/discover?country=germany&maxTuitionUsd=1500" },
                    { label: "Switzerland", href: "/destinations/switzerland" },
                  ].map((chip) => (
                    <Link
                      key={chip.href}
                      href={chip.href}
                      className="underline decoration-[#CCC8BD] underline-offset-4 hover:text-[#183D32] hover:decoration-[#183D32] transition-colors"
                    >
                      {chip.label}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link href="/discover">
                  <Button size="lg">
                    Explore universities
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </Link>
                <Link href={isAuthenticated ? "/shortlist" : "/auth?mode=register"}>
                  <Button variant="secondary" size="lg">
                    Build my shortlist
                  </Button>
                </Link>
              </div>

              {/* Grounded architectural scope line */}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[#E2DFD7] pt-5 text-xs text-[#434B47]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#183D32]" aria-hidden="true" />
                  {countries.length} destinations · {universityCount} universities · {programs.length} programs
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#183D32]" aria-hidden="true" />
                  Official source URLs & verification dates stored per record
                </span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative aspect-[4/3] lg:aspect-[5/6] w-full overflow-hidden rounded-xl border border-[#E2DFD7] bg-[#EFEDE7] shadow-[0_14px_38px_rgba(23,27,25,0.08)]">
                <Image
                  src="/images/editorial/hero-campus.jpg"
                  alt="Neoclassical university campus architecture in Cambridge, Massachusetts"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  className="object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#171B19]/85 via-[#171B19]/40 to-transparent p-5 text-[#F7F6F2]">
                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.14em] text-[#E3DAC5]">
                        Verified Institutional Directory
                      </p>
                      <p className="mt-0.5 text-sm font-medium">
                        Cross-border tuition, eligibility rules & intake timelines
                      </p>
                    </div>
                    <Link
                      href="/universities/mit"
                      className="shrink-0 rounded border border-[#F7F6F2]/35 bg-[#171B19]/50 px-2.5 py-1 text-[11px] font-medium text-[#F7F6F2] hover:bg-[#183D32]"
                    >
                      Inspect profile
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 1: Asymmetric Study Destinations Atlas (12 Countries)
         ===================================================================== */}
      <section id="destinations" className="border-b border-[#E2DFD7] bg-[#FFFFFF]">
        <div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 lg:px-12 lg:py-20">
          <Reveal>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#705A34]">
                  01 · Global Study Destinations
                </p>
                <h2 className="mt-2 font-serif text-3xl sm:text-4xl text-[#171B19]">
                  Explore {countries.length} established academic systems
                </h2>
              </div>
              <Link
                href="/destinations"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#183D32] hover:underline"
              >
                Compare all country guides
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </Reveal>

          {featuredDestination ? (
            <div className="grid gap-6 lg:grid-cols-12">
              {/* Spotlight Asymmetric Destination */}
              <Reveal className="lg:col-span-5">
                <Link
                  href={`/destinations/${featuredDestination.slug}`}
                  className="group flex h-full flex-col overflow-hidden rounded-xl border border-[#E2DFD7] bg-[#F7F6F2] transition-all hover:border-[#183D32]"
                >
                  <div className="relative h-60 sm:h-72 w-full overflow-hidden bg-[#EFEDE7]">
                    <Image
                      src={featuredDestination.heroImage}
                      alt={featuredDestination.name}
                      fill
                      sizes="(max-width: 1024px) 100vw, 40vw"
                      className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                    <div className="absolute top-3 left-3 rounded border border-[#F7F6F2]/40 bg-[#171B19]/70 px-2.5 py-1 text-[11px] font-medium text-[#F7F6F2]">
                      Destination Spotlight · {featuredDestination.currency}
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-serif text-2xl text-[#171B19]">
                          {featuredDestination.name}
                        </h3>
                        <span className="font-mono text-xs text-[#5B645F] tabular-nums">
                          {uniCountByCountry.get(featuredDestination.slug)?.size ?? 0} universities
                        </span>
                      </div>
                      <p className="mt-2.5 text-sm text-[#434B47] leading-relaxed">
                        {featuredDestination.overview}
                      </p>
                      <p className="mt-3 text-xs text-[#5B645F] leading-relaxed">
                        {featuredDestination.postStudyWorkSummary}
                      </p>
                    </div>
                    <div className="mt-5 flex items-center justify-between border-t border-[#E2DFD7] pt-3.5 text-xs">
                      <span className="text-[#434B47] tabular-nums">
                        Est. living: {featuredDestination.currency}{" "}
                        {featuredDestination.estimatedLivingMinMonthly.toLocaleString("en-US")}–
                        {featuredDestination.estimatedLivingMaxMonthly.toLocaleString("en-US")}/mo
                      </span>
                      <span className="font-medium text-[#183D32] inline-flex items-center gap-1">
                        Read guide
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                </Link>
              </Reveal>

              {/* Compact Multi-Country Grid */}
              <div className="lg:col-span-7 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {secondaryDestinations.map((country, idx) => {
                  const uniCount = uniCountByCountry.get(country.slug)?.size ?? 0;
                  return (
                    <Reveal key={country.id} delay={Math.min(idx * 0.03, 0.2)}>
                      <Link
                        href={`/destinations/${country.slug}`}
                        className="group flex flex-col justify-between h-full rounded-lg border border-[#E2DFD7] bg-[#FFFFFF] overflow-hidden transition-all hover:border-[#183D32] hover:shadow-[0_4px_14px_rgba(23,27,25,0.05)]"
                      >
                        <div className="relative h-28 w-full overflow-hidden bg-[#EFEDE7]">
                          <Image
                            src={country.heroImage}
                            alt={country.name}
                            fill
                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 22vw"
                            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        </div>
                        <div className="p-3.5 flex-1 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <h3 className="text-sm font-semibold text-[#171B19] truncate">
                                {country.name}
                              </h3>
                              <span className="font-mono text-[11px] text-[#5B645F]">
                                {country.currency}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-[#434B47] line-clamp-2">
                              {country.overview}
                            </p>
                          </div>
                          <div className="mt-3 pt-2 border-t border-[#E2DFD7] flex items-center justify-between text-[11px] text-[#5B645F] tabular-nums">
                            <span>{uniCount} universities</span>
                            <span>
                              {country.estimatedLivingMinMonthly.toLocaleString("en-US")}–
                              {country.estimatedLivingMaxMonthly.toLocaleString("en-US")}/mo
                            </span>
                          </div>
                        </div>
                      </Link>
                    </Reveal>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* =====================================================================
          SECTION 2: Discover Academic Programs — Live Filterable Ledger
         ===================================================================== */}
      <section className="border-b border-[#E2DFD7] bg-[#F7F6F2]">
        <div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 lg:px-12 lg:py-20">
          <Reveal>
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-7">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#705A34]">
                  02 · Academic Catalogue ({programs.length} Programs)
                </p>
                <h2 className="mt-2 font-serif text-3xl sm:text-4xl text-[#171B19]">
                  Structured curriculum & requirement data
                </h2>
              </div>

              <div
                role="group"
                aria-label="Filter directory preview by degree level"
                className="inline-flex flex-wrap items-center gap-1 rounded-md border border-[#E2DFD7] bg-[#FFFFFF] p-1"
              >
                {[
                  { id: "master", label: "Master's" },
                  { id: "bachelor", label: "Bachelor's" },
                  { id: "phd", label: "Doctoral" },
                  { id: "all", label: "All" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={programFilterDegree === opt.id}
                    onClick={() =>
                      setProgramFilterDegree(opt.id as typeof programFilterDegree)
                    }
                    className={cn(
                      "rounded px-3 py-1.5 text-xs font-medium transition-colors",
                      programFilterDegree === opt.id
                        ? "bg-[#183D32] text-[#F7F6F2]"
                        : "text-[#434B47] hover:text-[#171B19]",
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-5 flex flex-wrap gap-1.5">
              {previewSubjects.map((subject) => (
                <button
                  key={subject}
                  type="button"
                  onClick={() => setProgramFilterSubject(subject)}
                  className={cn(
                    "rounded-md border px-3 py-1.5 text-xs font-medium transition-colors",
                    programFilterSubject === subject
                      ? "border-[#183D32] bg-[#183D32] text-[#F7F6F2]"
                      : "border-[#E2DFD7] bg-[#FFFFFF] text-[#434B47] hover:border-[#CCC8BD]",
                  )}
                >
                  {subject === "all" ? "All disciplines" : subject}
                </button>
              ))}
            </div>
          </Reveal>

          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead className="border-b border-[#E2DFD7] bg-[#EFEDE7]/70 text-[11px] font-semibold uppercase tracking-wider text-[#434B47]">
                  <tr>
                    <th className="px-4 py-3">University & Program</th>
                    <th className="px-4 py-3">Format</th>
                    <th className="px-4 py-3">Annual Tuition</th>
                    <th className="px-4 py-3">Next Deadline</th>
                    <th className="px-4 py-3">Verification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2DFD7]">
                  {previewPrograms.map(({ program, university, country }) => {
                    const deadline = computeDeadlineState(
                      program.applicationDeadline,
                      program.applicationStatus,
                      referenceDate,
                    );
                    return (
                      <tr
                        key={program.id}
                        className="hover:bg-[#F7F6F2]/70 transition-colors"
                      >
                        <td className="px-4 py-3.5">
                          <Link
                            href={`/universities/${university.slug}?program=${program.slug}`}
                            className="font-medium text-[#171B19] hover:text-[#183D32]"
                          >
                            {program.name}
                          </Link>
                          <p className="mt-0.5 text-xs text-[#5B645F]">
                            {university.name} · {university.city}, {country.name}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#434B47] capitalize">
                          {program.studyFormat} · {program.durationMonths} mo
                        </td>
                        <td className="px-4 py-3.5 font-medium text-[#171B19] tabular-nums">
                          {program.tuitionAnnualAmount === null
                            ? "Variable"
                            : formatMoney(program.tuitionAnnualAmount, program.currency)}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#434B47] tabular-nums">
                          {deadline.label}
                        </td>
                        <td className="px-4 py-3.5">
                          <VerificationBadge status={program.verificationStatus} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between border-t border-[#E2DFD7] bg-[#F7F6F2] px-4 py-3 text-xs">
              <span className="text-[#5B645F]">
                Showing {previewPrograms.length} curated rows from the {programs.length}-program verified database.
              </span>
              <Link
                href="/discover"
                className="inline-flex items-center gap-1 font-semibold text-[#183D32] hover:underline"
              >
                Open full filter workbench
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </Card>
        </div>
      </section>

      {/* =====================================================================
          SECTION 3: Interactive 3-University Comparison Matrix
         ===================================================================== */}
      <InteractiveComparisonSection
        comparisonSample={comparisonSample}
        compareCurrency={compareCurrency}
        onCurrencyChange={setCompareCurrency}
        formatSampleTuition={formatSampleTuition}
        rates={rates}
      />

      {/* =====================================================================
          SECTION 4: Split Admission Requirements & Cost Ledger
         ===================================================================== */}
      <EligibilityAndCostSection isAuthenticated={isAuthenticated} />

      {/* =====================================================================
          SECTIONS 5 & 6: Interactive Roadmap Scrubber & Curated Scholarships
         ===================================================================== */}
      <JourneyAndScholarshipsSection
        isAuthenticated={isAuthenticated}
        phases={ROADMAP_PHASES}
        activePhase={activePhase}
        onSelectPhase={setActivePhaseId}
        scholarships={visibleScholarships}
        totalScholarships={scholarships.length}
        scholarshipTab={scholarshipTab}
        onScholarshipTabChange={setScholarshipTab}
      />

      {/* =====================================================================
          SECTIONS 7–10: Workspace Preview, Methodology, FAQ & Final CTA
         ===================================================================== */}
      <WorkspacePreviewAndFaqSection
        isAuthenticated={isAuthenticated}
        countryCount={countries.length}
        programCount={programs.length}
        scholarshipCount={scholarships.length}
        faqItems={FAQ_ITEMS}
      />
    </div>
  );
}
