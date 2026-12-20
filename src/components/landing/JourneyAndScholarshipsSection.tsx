"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ExternalLink } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils/cn";
import type { LandingScholarshipRow } from "@/components/landing/landing-types";

export interface RoadmapPhasePreview {
  id: string;
  step: string;
  window: string;
  title: string;
  summary: string;
  deliverables: string[];
}

const ROADMAP_PHASES: RoadmapPhasePreview[] = [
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

export function JourneyAndScholarshipsSection({
  isAuthenticated,
  scholarships,
  totalScholarships,
}: {
  isAuthenticated: boolean;
  scholarships: LandingScholarshipRow[];
  totalScholarships: number;
}) {
  const [activePhaseId, setActivePhaseId] = useState<string>(ROADMAP_PHASES[0].id);
  const [scholarshipTab, setScholarshipTab] = useState<
    "all" | "fully_funded" | "partially_funded" | "tuition_only"
  >("all");

  const activePhase =
    ROADMAP_PHASES.find((phase) => phase.id === activePhaseId) ?? ROADMAP_PHASES[0];

  const visibleScholarships = useMemo(() => {
    return scholarships
      .filter((s) => scholarshipTab === "all" || s.fundingCoverage === scholarshipTab)
      .slice(0, 6);
  }, [scholarships, scholarshipTab]);

  return (
    <>
      {/* =====================================================================
          SECTION 5: Interactive Application Roadmap Scrubber
         ===================================================================== */}
      <section className="border-b border-[#E2DFD7] bg-[#FFFFFF]">
        <div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 lg:px-12 lg:py-20">
          <Reveal>
            <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#705A34]">
                  05 · Personalized Admissions Roadmap
                </p>
                <h2 className="mt-2 font-serif text-3xl text-[#171B19] sm:text-4xl">
                  Generated backwards from your verified intake deadlines
                </h2>
              </div>
              <Link
                href={isAuthenticated ? "/roadmap" : "/auth?mode=register"}
                className="text-sm font-medium text-[#183D32] hover:underline"
              >
                Generate your custom timeline &amp; calendar
              </Link>
            </div>
          </Reveal>

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-2 lg:col-span-5">
              {ROADMAP_PHASES.map((phase) => {
                const isSelected = phase.id === activePhase.id;
                return (
                  <button
                    key={phase.id}
                    type="button"
                    onClick={() => setActivePhaseId(phase.id)}
                    aria-pressed={isSelected}
                    className={cn(
                      "flex w-full items-center justify-between gap-3 rounded-lg border px-4 py-3.5 text-left transition-all",
                      isSelected
                        ? "border-[#183D32] bg-[#183D32] text-[#F7F6F2]"
                        : "border-[#E2DFD7] bg-[#F7F6F2] text-[#171B19] hover:border-[#CCC8BD]",
                    )}
                  >
                    <div>
                      <span
                        className={cn(
                          "font-mono text-[11px] uppercase tracking-wider",
                          isSelected ? "text-[#E3DAC5]" : "text-[#705A34]",
                        )}
                      >
                        Phase {phase.step} · {phase.window}
                      </span>
                      <p className="mt-0.5 text-sm font-semibold">{phase.title}</p>
                    </div>
                    <ArrowRight
                      className={cn(
                        "h-4 w-4 shrink-0",
                        isSelected ? "text-[#B6A17A]" : "text-[#5B645F]",
                      )}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>

            <Card className="flex flex-col justify-between bg-[#F7F6F2] p-6 sm:p-8 lg:col-span-7">
              <div>
                <div className="flex items-center justify-between gap-3 border-b border-[#E2DFD7] pb-4">
                  <span className="font-mono text-xs uppercase tracking-wider text-[#705A34]">
                    {activePhase.window}
                  </span>
                  <Badge tone="forest">Phase {activePhase.step}</Badge>
                </div>
                <h3 className="mt-5 font-serif text-2xl text-[#171B19] sm:text-3xl">
                  {activePhase.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#434B47] sm:text-base">
                  {activePhase.summary}
                </p>

                <ul className="mt-6 space-y-3">
                  {activePhase.deliverables.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 rounded-md border border-[#E2DFD7] bg-[#FFFFFF] p-3 text-sm text-[#171B19]"
                    >
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#183D32]"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 6: Curated Scholarships & Funding Ledger
         ===================================================================== */}
      <section className="border-b border-[#E2DFD7] bg-[#F7F6F2]">
        <div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 lg:px-12 lg:py-20">
          <Reveal>
            <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#705A34]">
                  06 · Funding &amp; Scholarships ({totalScholarships} Verified Awards)
                </p>
                <h2 className="mt-2 font-serif text-3xl text-[#171B19] sm:text-4xl">
                  Clear distinction between full fellowships and partial awards
                </h2>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: "all", label: "All coverage" },
                    { id: "fully_funded", label: "Fully funded" },
                    { id: "partially_funded", label: "Partially funded" },
                    { id: "tuition_only", label: "Tuition-only" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={scholarshipTab === tab.id}
                    onClick={() => setScholarshipTab(tab.id)}
                    className={cn(
                      "rounded-md border px-3 py-1.5 text-xs font-medium transition-colors",
                      scholarshipTab === tab.id
                        ? "border-[#183D32] bg-[#183D32] text-[#F7F6F2]"
                        : "border-[#E2DFD7] bg-[#FFFFFF] text-[#434B47] hover:border-[#CCC8BD]",
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </Reveal>

          <Card className="overflow-hidden">
            <div className="divide-y divide-[#E2DFD7]">
              {visibleScholarships.map((s) => (
                <div
                  key={s.id}
                  className="flex flex-col justify-between gap-4 px-5 py-4 transition-colors hover:bg-[#F7F6F2]/70 md:flex-row md:items-center"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        tone={
                          s.fundingCoverage === "fully_funded"
                            ? "verified"
                            : s.fundingCoverage === "partially_funded"
                              ? "gold"
                              : "neutral"
                        }
                      >
                        {s.fundingCoverage.replaceAll("_", " ")}
                      </Badge>
                      <span className="text-xs text-[#5B645F]">{s.provider}</span>
                    </div>
                    <p className="text-sm font-semibold text-[#171B19]">{s.name}</p>
                    <p className="line-clamp-1 text-xs text-[#434B47]">{s.amountSummary}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-4 text-xs">
                    <span className="font-mono text-[#5B645F] tabular-nums">
                      {s.deadline ?? "Check cycle"}
                    </span>
                    <a
                      href={s.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[#183D32] hover:underline"
                    >
                      Source
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between border-t border-[#E2DFD7] bg-[#FFFFFF] px-5 py-3 text-xs">
              <span className="text-[#5B645F]">
                Inspect all {totalScholarships} funding programs with country &amp; degree filters.
              </span>
              <Link
                href="/scholarships"
                className="inline-flex items-center gap-1 font-semibold text-[#183D32] hover:underline"
              >
                Explore scholarships directory
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </Card>
        </div>
      </section>
    </>
  );
}
