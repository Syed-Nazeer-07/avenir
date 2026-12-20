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
  Target,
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
      <section className="border-b border-[#E2E2DF] bg-[#FFFFFF]">
        <div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 lg:px-12 lg:py-20">
          <Reveal>
            <div className="mb-10 max-w-2xl">
              <h2 className="mt-2 font-serif text-3xl text-[#191919] sm:text-4xl">
                Manage every application in one place
              </h2>
            </div>

            <div className="rounded-xl border border-[#CDCDCA] bg-[#F7F7F5] p-3 shadow-[0_12px_36px_rgba(24,24,24,0.06)] sm:p-5">
              <div className="mb-4 flex items-center justify-between border-b border-[#E2E2DF] px-1 pb-3">
                <div className="flex items-center gap-2 text-xs text-[#626262]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#CDCDCA]" aria-hidden="true" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#CDCDCA]" aria-hidden="true" />
                  <span className="ml-1 font-mono">avenir.workspace / pipeline</span>
                </div>
                <div className="flex items-center gap-4 text-xs">
                  <Link href="/explore" className="font-medium text-[#494949] hover:text-[#242424] hover:underline">
                    Explore Map
                  </Link>
                  <Link
                    href={isAuthenticated ? "/match" : "/auth?mode=register"}
                    className="font-medium text-[#494949] hover:text-[#242424] hover:underline"
                  >
                    Avenir Match
                  </Link>
                  <Link href="/dashboard" className="font-semibold text-[#242424] hover:underline">
                    Enter workspace →
                  </Link>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card className="space-y-3 p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#626262]">
                      10-Stage Kanban &amp; Calendar
                    </span>
                    <FileCheck2 className="h-4 w-4 text-[#242424]" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-semibold text-[#191919]">
                    Applications &amp; Journey Roadmap
                  </p>
                  <p className="text-xs leading-relaxed text-[#494949]">
                    Move applications across 10 stages with custom deadlines, monthly calendar
                    views, .ics exports, and configurable email reminders.
                  </p>
                </Card>

                <Card className="space-y-3 p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#626262]">
                      Explainable Compatibility
                    </span>
                    <Target className="h-4 w-4 text-[#242424]" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-semibold text-[#191919]">Avenir Match Engine</p>
                  <p className="text-xs leading-relaxed text-[#494949]">
                    Ranks programs using GPA, IELTS/TOEFL, GRE policy, tuition ceiling, and target
                    intake — without invented acceptance odds.
                  </p>
                </Card>

                <Card className="space-y-3 p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#626262]">
                      Geographic Discovery
                    </span>
                    <MapIcon className="h-4 w-4 text-[#242424]" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-semibold text-[#191919]">
                    Avenir Explore &amp; Filters
                  </p>
                  <p className="text-xs leading-relaxed text-[#494949]">
                    Explore campus coordinates on an interactive map, SVG atlas fallback, or
                    multi-facet filter workbench with saved URL queries.
                  </p>
                </Card>

                <Card className="space-y-3 p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#626262]">
                      Private Storage &amp; RLS
                    </span>
                    <FolderLock className="h-4 w-4 text-[#242424]" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-semibold text-[#191919]">
                    Encrypted Student Document Vault
                  </p>
                  <p className="text-xs leading-relaxed text-[#494949]">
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
      <section id="journey" className="border-b border-[#E2E2DF] bg-[#F7F7F5]">
        <div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 lg:px-12 lg:py-20">
          <Reveal>
            <h2 className="mb-10 mt-2 font-serif text-3xl text-[#191919] sm:text-4xl">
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
                    className="flex flex-col justify-between rounded-lg border border-[#E2E2DF] bg-[#FFFFFF] p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-semibold text-[#515151]">
                          {step.num}
                        </span>
                        <Icon className="h-4 w-4 text-[#242424]" aria-hidden="true" />
                      </div>
                      <h3 className="mt-4 text-sm font-semibold text-[#191919]">{step.title}</h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#494949]">{step.copy}</p>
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
      <section id="faq" className="border-b border-[#E2E2DF] bg-[#FFFFFF]">
        <div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 lg:px-12 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-4">
              <h2 className="font-serif text-3xl text-[#191919]">
                Frequently asked questions
              </h2>
              <p className="text-sm leading-relaxed text-[#494949]">
                Admissions decisions carry high stakes. We prioritize verifiable primary sources
                and honest missing-data boundaries over synthetic marketing metrics.
              </p>
              <div className="pt-2">
                <Link
                  href="/discover"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#242424] hover:underline"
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
      <section className="bg-[#242424] text-[#F7F7F5]">
        <div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 lg:px-12 lg:py-20">
          <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E4E4E0]">
                Avenir · Start Free
              </p>
              <h2 className="font-serif text-3xl leading-tight sm:text-5xl">
                Your next chapter starts here.
              </h2>
              <p className="text-sm leading-relaxed text-[#DCDCD8] sm:text-base">
                Search verified universities across {countryCount} destinations, save your
                shortlist, audit minimum requirements, and organize your private application vault.
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-3">
              <Link href="/discover">
                <Button
                  size="lg"
                  className="border-[#F7F7F5] bg-[#F7F7F5] text-[#191919] hover:border-[#F0F0EE] hover:bg-[#F0F0EE]"
                >
                  Explore universities
                </Button>
              </Link>
              <Link href={isAuthenticated ? "/dashboard" : "/auth?mode=register"}>
                <Button
                  variant="outline"
                  size="lg"
                  className="border-[#D0D0CC] text-[#F7F7F5] hover:border-[#F7F7F5] hover:bg-[#393939]"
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
