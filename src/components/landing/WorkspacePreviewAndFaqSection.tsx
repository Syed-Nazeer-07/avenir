"use client";

import React from "react";
import Link from "next/link";
import {
  Award,
  Compass,
  FileCheck2,
  FolderLock,
  GitCompare,
  Globe2,
  Lock,
  Map as MapIcon,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { FaqAccordion } from "@/components/ui/Accordion";

export function WorkspacePreviewAndFaqSection({
  isAuthenticated,
  countryCount,
  programCount,
  scholarshipCount,
  faqItems,
}: {
  isAuthenticated: boolean;
  countryCount: number;
  programCount: number;
  scholarshipCount: number;
  faqItems: { id: string; question: string; answer: string }[];
}) {
  return (
    <>
      {/* =====================================================================
          SECTION 7: Workspace Preview (Real Application Capabilities)
         ===================================================================== */}
      <section className="border-b border-[#E2DFD7] bg-[#FFFFFF]">
        <div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 lg:px-12 lg:py-20">
          <Reveal>
            <div className="mb-10 max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#705A34]">
                07 · Authenticated Workspace
              </p>
              <h2 className="mt-2 font-serif text-3xl text-[#171B19] sm:text-4xl">
                Software built for execution, not consultancy brochures
              </h2>
            </div>

            <div className="rounded-xl border border-[#CCC8BD] bg-[#F7F6F2] p-3 shadow-[0_12px_36px_rgba(23,27,25,0.06)] sm:p-5">
              <div className="mb-4 flex items-center justify-between border-b border-[#E2DFD7] px-1 pb-3">
                <div className="flex items-center gap-2 text-xs text-[#5B645F]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#CCC8BD]" aria-hidden="true" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#CCC8BD]" aria-hidden="true" />
                  <span className="ml-1 font-mono">avenir.workspace / pipeline</span>
                </div>
                <div className="flex items-center gap-4 text-xs">
                  <Link href="/explore" className="font-medium text-[#434B47] hover:text-[#183D32] hover:underline">
                    Explore Map
                  </Link>
                  <Link
                    href={isAuthenticated ? "/match" : "/auth?mode=register"}
                    className="font-medium text-[#434B47] hover:text-[#183D32] hover:underline"
                  >
                    Avenir Match
                  </Link>
                  <Link href="/dashboard" className="font-semibold text-[#183D32] hover:underline">
                    Enter workspace →
                  </Link>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card className="space-y-3 p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#5B645F]">
                      10-Stage Kanban &amp; Calendar
                    </span>
                    <FileCheck2 className="h-4 w-4 text-[#183D32]" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-semibold text-[#171B19]">
                    Applications &amp; Journey Roadmap
                  </p>
                  <p className="text-xs leading-relaxed text-[#434B47]">
                    Move applications across 10 stages with custom deadlines, monthly calendar
                    views, .ics exports, and configurable email reminders.
                  </p>
                </Card>

                <Card className="space-y-3 p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#5B645F]">
                      Explainable Compatibility
                    </span>
                    <Sparkles className="h-4 w-4 text-[#183D32]" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-semibold text-[#171B19]">Avenir Match Engine</p>
                  <p className="text-xs leading-relaxed text-[#434B47]">
                    Ranks programs using GPA, IELTS/TOEFL, GRE policy, tuition ceiling, and target
                    intake — without invented acceptance odds.
                  </p>
                </Card>

                <Card className="space-y-3 p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#5B645F]">
                      Geographic Discovery
                    </span>
                    <MapIcon className="h-4 w-4 text-[#183D32]" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-semibold text-[#171B19]">
                    Avenir Explore &amp; Filters
                  </p>
                  <p className="text-xs leading-relaxed text-[#434B47]">
                    Explore campus coordinates on an interactive map, SVG atlas fallback, or
                    multi-facet filter workbench with saved URL queries.
                  </p>
                </Card>

                <Card className="space-y-3 p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#5B645F]">
                      Private Storage &amp; RLS
                    </span>
                    <FolderLock className="h-4 w-4 text-[#183D32]" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-semibold text-[#171B19]">
                    Encrypted Student Document Vault
                  </p>
                  <p className="text-xs leading-relaxed text-[#434B47]">
                    Transcripts, SOPs, and score reports undergo magic-byte inspection and strict
                    PostgreSQL Row-Level Security authorization.
                  </p>
                </Card>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* =====================================================================
          SECTION 8: Numbered Student Journey (#journey)
         ===================================================================== */}
      <section id="journey" className="border-b border-[#E2DFD7] bg-[#F7F6F2]">
        <div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 lg:px-12 lg:py-20">
          <Reveal>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#705A34]">
              08 · Methodology
            </p>
            <h2 className="mb-10 mt-2 font-serif text-3xl text-[#171B19] sm:text-4xl">
              From initial research to arrival day
            </h2>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
              {[
                {
                  num: "01",
                  title: "Calibrate academic profile",
                  copy: "Store your original grading scale, target intake, budget cap, and scores once.",
                  icon: Compass,
                },
                {
                  num: "02",
                  title: "Discover verified options",
                  copy: `Filter ${programCount} programs across study formats, interactive map views, and language policies.`,
                  icon: Globe2,
                },
                {
                  num: "03",
                  title: "Compare side by side",
                  copy: "Evaluate up to 4 programs in 10 reference currencies with methodology notes.",
                  icon: GitCompare,
                },
                {
                  num: "04",
                  title: "Audit fit & funding",
                  copy: `Review explainable compatibility and ${scholarshipCount} official scholarships alongside INR budgets.`,
                  icon: Award,
                },
                {
                  num: "05",
                  title: "Execute deadlines cleanly",
                  copy: "Organize documents privately and clear milestones toward visa & departure.",
                  icon: Lock,
                },
              ].map((step) => {
                const Icon = step.icon;
                return (
                  <div
                    key={step.num}
                    className="flex flex-col justify-between rounded-lg border border-[#E2DFD7] bg-[#FFFFFF] p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-semibold text-[#705A34]">
                          {step.num}
                        </span>
                        <Icon className="h-4 w-4 text-[#183D32]" aria-hidden="true" />
                      </div>
                      <h3 className="mt-4 text-sm font-semibold text-[#171B19]">{step.title}</h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#434B47]">{step.copy}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </Reveal>
        </div>
      </section>

      {/* =====================================================================
          SECTION 9: Frequently Asked Questions
         ===================================================================== */}
      <section id="faq" className="border-b border-[#E2DFD7] bg-[#FFFFFF]">
        <div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 lg:px-12 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#705A34]">
                09 · Questions &amp; Data Ethics
              </p>
              <h2 className="font-serif text-3xl text-[#171B19]">
                How Avenir approaches accuracy &amp; privacy
              </h2>
              <p className="text-sm leading-relaxed text-[#434B47]">
                Admissions decisions carry high stakes. We prioritize verifiable primary sources
                and honest missing-data boundaries over synthetic marketing metrics.
              </p>
              <div className="pt-2">
                <Link
                  href="/discover"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#183D32] hover:underline"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                  Inspect verified catalogue
                </Link>
              </div>
            </div>
            <div className="lg:col-span-8">
              <FaqAccordion items={faqItems} />
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 10: Architectural Closing Call to Action
         ===================================================================== */}
      <section className="bg-[#183D32] text-[#F7F6F2]">
        <div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 lg:px-12 lg:py-20">
          <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E3DAC5]">
                Avenir · Start Free
              </p>
              <h2 className="font-serif text-3xl leading-tight sm:text-5xl">
                Plan international admissions with clear evidence.
              </h2>
              <p className="text-sm leading-relaxed text-[#D9E3DF] sm:text-base">
                Search verified universities across {countryCount} destinations, save your
                shortlist, audit minimum requirements, and organize your private application vault.
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-3">
              <Link href="/discover">
                <Button
                  size="lg"
                  className="border-[#F7F6F2] bg-[#F7F6F2] text-[#171B19] hover:border-[#EFEDE7] hover:bg-[#EFEDE7]"
                >
                  Explore universities
                </Button>
              </Link>
              <Link href={isAuthenticated ? "/dashboard" : "/auth?mode=register"}>
                <Button
                  variant="outline"
                  size="lg"
                  className="border-[#B6A17A] text-[#F7F6F2] hover:border-[#F7F6F2] hover:bg-[#112D25]"
                >
                  {isAuthenticated ? "Open workspace" : "Create account"}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
