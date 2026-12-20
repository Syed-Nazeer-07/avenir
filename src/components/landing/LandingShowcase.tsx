import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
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
  return (
    <div className="bg-[#F7F7F5] text-[#191919]">
      <section className="border-b border-[#E2E2DF] bg-white">
        <div className="mx-auto max-w-[1440px] px-5 pt-10 pb-8 sm:px-8 lg:px-12 lg:pt-16 lg:pb-10">
          <div className="grid gap-9 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-14">
            <div className="space-y-6">
              <h1 className="max-w-[780px] text-[3.35rem] font-semibold leading-[1.01] tracking-[-0.065em] text-[#191919] sm:text-[4.75rem] lg:text-[5.3rem]">
                A world beyond borders.
              </h1>
              <p className="max-w-lg text-[17px] leading-relaxed text-[#494949] sm:text-lg">
                Find universities that fit your ambitions. Compare tuition, admissions and funding, then plan your applications from one place.
              </p>
              <div className="max-w-xl">
                <HeroSearchBar typeaheadItems={typeaheadItems} />
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#626262]">
                  <span>Popular:</span>
                  {POPULAR_TRACKS.map((track) => (
                    <Link key={track.href} href={track.href} prefetch={false} className="underline decoration-[#CDCDCA] underline-offset-4 hover:text-[#191919]">
                      {track.label}
                    </Link>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link href="/discover">
                  <Button size="lg">Explore universities <ArrowRight className="h-4 w-4" aria-hidden="true" /></Button>
                </Link>
                <Link href={isAuthenticated ? "/shortlist" : "/auth?mode=register"}>
                  <Button variant="outline" size="lg">Build my shortlist</Button>
                </Link>
              </div>
            </div>
            <div>
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#F0F0EE]">
                <Image src="/images/editorial/hero-campus.jpg" alt="Sandstone arches at Stanford University Main Quad" fill priority fetchPriority="high" quality={82} sizes="(max-width: 1024px) 100vw, (max-width: 1440px) 46vw, 620px" className="object-cover" />
              </div>
              <Link href="/universities/stanford" className="mt-3 flex items-center justify-between gap-3 text-xs text-[#626262] hover:text-[#191919]">
                <span>Stanford University, California</span><span className="inline-flex items-center gap-1 font-medium">View university <ArrowUpRight className="h-3.5 w-3.5" /></span>
              </Link>
            </div>
          </div>
          <div className="mt-10 grid grid-cols-2 gap-5 border-t border-[#E2E2DF] pt-6 sm:grid-cols-4 lg:mt-14">
            {[
              [countries.length, "Study destinations"],
              [universityCount, "Universities"],
              [programCount, "Academic programs"],
              [scholarshipCount, "Scholarships"],
            ].map(([value, label]) => (
              <div key={label} className="flex flex-col gap-1">
                <span className="text-3xl font-semibold tracking-[-0.05em] tabular-nums sm:text-4xl">{value}</span>
                <span className="text-sm text-[#626262]">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="destinations" className="border-b border-[#E2E2DF] bg-[#F7F7F5]">
        <div className="mx-auto max-w-[1440px] px-5 py-12 sm:px-8 lg:px-12 lg:py-16">
          <div className="mb-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-3xl font-semibold tracking-[-0.045em] sm:text-4xl">Where would you like to study?</h2>
              <p className="mt-2 text-sm text-[#626262]">Explore universities, living costs and admission pathways in {countries.length} countries.</p>
            </div>
            <Link href="/destinations" className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium hover:underline">
              All destinations <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {countries.map((country) => (
              <Link key={country.id} href={`/destinations/${country.slug}`} prefetch={false} className="group flex h-full flex-col overflow-hidden rounded-xl border border-[#E2E2DF] bg-white transition-colors hover:border-[#9B9B95]">
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#F0F0EE]">
                  <Image src={country.heroImage} alt={country.name} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw" className="object-cover" />
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-semibold tracking-tight">{country.name}</h3>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-[#626262] group-hover:text-[#191919]" aria-hidden="true" />
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[#626262]">{country.overview}</p>
                  <div className="mt-auto pt-4 text-xs text-[#494949]">
                    <div className="flex flex-wrap justify-between gap-1 border-t border-[#E2E2DF] pt-3">
                      <span>{country.universityCount} universities</span><span className="tabular-nums">{country.currency} {country.estimatedLivingMinMonthly.toLocaleString("en-US")}–{country.estimatedLivingMaxMonthly.toLocaleString("en-US")}/mo</span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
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
