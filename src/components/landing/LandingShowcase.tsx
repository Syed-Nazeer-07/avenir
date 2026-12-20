import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, CheckCircle2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { HeroSearchBar } from "@/components/landing/HeroSearchBar";
import { CatalogPreviewSection } from "@/components/landing/CatalogPreviewSection";
import { InteractiveComparisonSection } from "@/components/landing/InteractiveComparisonSection";
import { EligibilityAndCostSection } from "@/components/landing/EligibilityAndCostSection";
import { JourneyAndScholarshipsSection } from "@/components/landing/JourneyAndScholarshipsSection";
import { WorkspacePreviewAndFaqSection } from "@/components/landing/WorkspacePreviewAndFaqSection";
import type {
  LandingCountryCard,
  LandingProgramRow,
  LandingScholarshipRow,
  LandingTypeaheadEntry,
} from "@/components/landing/landing-types";
import type { CurrencyCode, ExchangeRateSnapshot } from "@/types/domain";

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
      "No. Discovery across 210 verified programs, side-by-side comparison, shortlisting, eligibility checking, application tracking, cost estimation, scholarships, and roadmap planning all run natively without paid external subscriptions.",
  },
];

const POPULAR_TRACKS = [
  { label: "Machine Learning", href: "/discover?subject=Machine+Learning" },
  { label: "Cybersecurity", href: "/discover?subject=Cybersecurity" },
  { label: "Zero-tuition Germany", href: "/discover?country=germany&maxTuitionUsd=1500" },
  { label: "Switzerland", href: "/destinations/switzerland" },
];

export function LandingShowcase({
  isAuthenticated,
  countries,
  typeaheadItems,
  previewCatalog,
  comparisonSample,
  scholarships,
  rates,
  universityCount,
  programCount,
  scholarshipCount,
  referenceDateIso,
}: {
  isAuthenticated: boolean;
  countries: LandingCountryCard[];
  typeaheadItems: LandingTypeaheadEntry[];
  previewCatalog: LandingProgramRow[];
  comparisonSample: LandingProgramRow[];
  scholarships: LandingScholarshipRow[];
  rates: Record<CurrencyCode, ExchangeRateSnapshot>;
  universityCount: number;
  programCount: number;
  scholarshipCount: number;
  referenceDateIso: string;
}) {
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
                <HeroSearchBar typeaheadItems={typeaheadItems} />

                <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#5B645F]">
                  <span className="font-medium text-[#434B47]">Popular tracks:</span>
                  {POPULAR_TRACKS.map((chip) => (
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
                  {countries.length} destinations · {universityCount} universities · {programCount} programs
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#183D32]" aria-hidden="true" />
                  Official source URLs &amp; verification dates stored per record
                </span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative aspect-[4/3] lg:aspect-[5/6] w-full overflow-hidden rounded-xl border border-[#E2DFD7] bg-[#EFEDE7] shadow-[0_14px_38px_rgba(23,27,25,0.08)]">
                <Image
                  src="/images/editorial/hero-campus.jpg"
                  alt="Sandstone Romanesque arches at Stanford University Main Quad in California"
                  fill
                  priority
                  fetchPriority="high"
                  quality={82}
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
                        Cross-border tuition, eligibility rules &amp; intake timelines
                      </p>
                    </div>
                    <Link
                      href="/universities/stanford"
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
                          {featuredDestination.universityCount} universities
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

              <div className="lg:col-span-7 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {secondaryDestinations.map((country, idx) => (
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
                          <span>{country.universityCount} universities</span>
                          <span>
                            {country.estimatedLivingMinMonthly.toLocaleString("en-US")}–
                            {country.estimatedLivingMaxMonthly.toLocaleString("en-US")}/mo
                          </span>
                        </div>
                      </div>
                    </Link>
                  </Reveal>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* =====================================================================
          SECTION 2: Discover Academic Programs — Live Filterable Ledger
         ===================================================================== */}
      <CatalogPreviewSection
        previewCatalog={previewCatalog}
        programCount={programCount}
        referenceDateIso={referenceDateIso}
      />

      {/* =====================================================================
          SECTION 3: Interactive 3-University Comparison Matrix
         ===================================================================== */}
      <InteractiveComparisonSection
        comparisonSample={comparisonSample}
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
        scholarships={scholarships}
        totalScholarships={scholarshipCount}
      />

      {/* =====================================================================
          SECTIONS 7–10: Workspace Preview, Methodology, FAQ & Final CTA
         ===================================================================== */}
      <WorkspacePreviewAndFaqSection
        isAuthenticated={isAuthenticated}
        countryCount={countries.length}
        programCount={programCount}
        scholarshipCount={scholarshipCount}
        faqItems={FAQ_ITEMS}
      />
    </div>
  );
}
