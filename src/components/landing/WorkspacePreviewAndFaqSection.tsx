import React from "react";
import Link from "next/link";
import {
  Award,
  Compass,
  FileCheck2,
  FolderLock,
  GitCompare,
  Globe2,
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
                  <span className="font-semibold">Your workspace</span>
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
                      Application tracking
                    </span>
                    <FileCheck2 className="h-4 w-4 text-[#242424]" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-semibold text-[#191919]">
                    Track applications
                  </p>
                  <p className="text-xs leading-relaxed text-[#494949]">
                    Manage deadlines, tasks and calendar exports as your applications progress.
                  </p>
                </Card>

                <Card className="space-y-3 p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#626262]">
                      Eligibility
                    </span>
                    <Target className="h-4 w-4 text-[#242424]" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-semibold text-[#191919]">Find your fit</p>
                  <p className="text-xs leading-relaxed text-[#494949]">
                    Compare your academic profile and budget with published entry requirements.
                  </p>
                </Card>

                <Card className="space-y-3 p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#626262]">
                      University search
                    </span>
                    <MapIcon className="h-4 w-4 text-[#242424]" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-semibold text-[#191919]">
                    Explore universities
                  </p>
                  <p className="text-xs leading-relaxed text-[#494949]">
                    Find universities by destination, course, cost and other requirements.
                  </p>
                </Card>

                <Card className="space-y-3 p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#626262]">
                      Document management
                    </span>
                    <FolderLock className="h-4 w-4 text-[#242424]" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-semibold text-[#191919]">
                    Application documents
                  </p>
                  <p className="text-xs leading-relaxed text-[#494949]">
                    Organize application files when private storage is configured.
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
                  title: "Set up your profile",
                  copy: "Store your original grading scale, target intake, budget cap, and scores once.",
                  icon: Compass,
                },
                {
                  num: "02",
                  title: "Explore programs",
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
                  title: "Check fit and funding",
                  copy: `Review explainable compatibility and ${scholarshipCount} official scholarships alongside INR budgets.`,
                  icon: Award,
                },
                {
                  num: "05",
                  title: "Track deadlines",
                  copy: "Keep track of application tasks and prepare for your next steps.",
                  icon: FileCheck2,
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
                Learn how Avenir handles official admissions data, eligibility and privacy.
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
              <h2 className="font-serif text-3xl leading-tight sm:text-5xl">
                Your next chapter starts here.
              </h2>
              <p className="text-sm leading-relaxed text-[#DCDCD8] sm:text-base">
                Search verified universities across {countryCount} destinations, save your
                shortlist, check requirements and track your applications.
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
