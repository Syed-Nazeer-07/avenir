"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { VerificationBadge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Reveal } from "@/components/ui/Reveal";
import type { LandingProgramRow } from "@/components/landing/landing-types";
import { formatMoney } from "@/lib/currency/converter";
import { computeDeadlineState } from "@/lib/deadlines/calculator";
import { cn } from "@/lib/utils/cn";

const PREVIEW_SUBJECTS = [
  "all",
  "Computer Science",
  "Artificial Intelligence",
  "Machine Learning",
  "Cybersecurity",
  "Software Engineering",
] as const;

export function CatalogPreviewSection({
  previewCatalog,
  programCount,
  referenceDateIso,
}: {
  previewCatalog: LandingProgramRow[];
  programCount: number;
  referenceDateIso: string;
}) {
  const [programFilterDegree, setProgramFilterDegree] = useState<
    "all" | "bachelor" | "master" | "phd"
  >("master");
  const [programFilterSubject, setProgramFilterSubject] = useState<string>("all");

  const referenceDate = useMemo(
    () => new Date(`${referenceDateIso}T12:00:00Z`),
    [referenceDateIso],
  );

  const previewPrograms = useMemo(() => {
    return previewCatalog
      .filter((item) => {
        if (programFilterDegree !== "all" && item.degreeLevel !== programFilterDegree) {
          return false;
        }
        if (programFilterSubject !== "all" && item.subject !== programFilterSubject) {
          return false;
        }
        return true;
      })
      .slice(0, 6);
  }, [previewCatalog, programFilterDegree, programFilterSubject]);

  return (
    <section className="border-b border-[#E2DFD7] bg-[#F7F6F2]">
      <div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 lg:px-12 lg:py-20">
        <Reveal>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-7">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#705A34]">
                02 · Academic Catalogue ({programCount} Programs)
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl text-[#171B19]">
                Structured curriculum &amp; requirement data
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
            {PREVIEW_SUBJECTS.map((subject) => (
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
                  <th className="px-4 py-3">University &amp; Program</th>
                  <th className="px-4 py-3">Format</th>
                  <th className="px-4 py-3">Annual Tuition</th>
                  <th className="px-4 py-3">Next Deadline</th>
                  <th className="px-4 py-3">Verification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2DFD7]">
                {previewPrograms.map((program) => {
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
                          href={`/programs/${program.slug}`}
                          className="font-medium text-[#171B19] hover:text-[#183D32]"
                        >
                          {program.name}
                        </Link>
                        <p className="mt-0.5 text-xs text-[#5B645F]">
                          <Link
                            href={`/universities/${program.universitySlug}`}
                            className="hover:underline"
                          >
                            {program.universityName}
                          </Link>{" "}
                          · {program.city}, {program.countryName}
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
                        {deadline.urgency === "passed"
                          ? "Cycle closed · verify next cycle"
                          : deadline.label}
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
              Showing {previewPrograms.length} curated rows from the {programCount}-program verified database.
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
  );
}
