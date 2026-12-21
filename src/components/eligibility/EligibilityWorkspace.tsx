"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  HelpCircle,
  MinusCircle,
} from "lucide-react";
import { EligibilityBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { NativeSelect } from "@/components/ui/Input";
import { assessEligibility } from "@/lib/eligibility/engine";
import type { EnrichedProgram } from "@/lib/db/repositories/catalogue";
import type { UserProfile } from "@/types/domain";
import { cn } from "@/lib/utils/cn";

export function EligibilityWorkspace({
  profile,
  programs,
  shortlistProgramIds,
}: {
  profile: UserProfile;
  programs: EnrichedProgram[];
  shortlistProgramIds: string[];
}) {
  const [scope, setScope] = useState<"shortlist" | "all">(
    shortlistProgramIds.length > 0 ? "shortlist" : "all",
  );
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  const scopedAssessments = useMemo(() => {
    const base =
      scope === "shortlist"
        ? programs.filter((item) => shortlistProgramIds.includes(item.program.id))
        : programs;

    return base.map((item) => ({
      ...item,
      assessment: assessEligibility(profile, item.program),
    }));
  }, [programs, profile, scope, shortlistProgramIds]);

  const counts = useMemo(() => {
    let met = 0;
    let partial = 0;
    let notMet = 0;
    let insufficient = 0;
    for (const row of scopedAssessments) {
      if (row.assessment.status === "meets_minimum") met++;
      else if (row.assessment.status === "partially_satisfied") partial++;
      else if (row.assessment.status === "does_not_meet") notMet++;
      else insufficient++;
    }
    return { met, partial, notMet, insufficient };
  }, [scopedAssessments]);

  const evaluated = useMemo(
    () =>
      scopedAssessments.filter(
        (row) => statusFilter === "all" || row.assessment.status === statusFilter,
      ),
    [scopedAssessments, statusFilter],
  );

  function toggleRow(programId: string) {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(programId)) next.delete(programId);
      else next.add(programId);
      return next;
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#DDD8DF] pb-5">
        <div>
          <p className="text-xs font-semibold tracking-normal text-[#684657]">
            Explainable Rules Audit
          </p>
          <h2 className="mt-1 font-serif text-3xl text-[#1B1720]">
            Profile Eligibility Assessment
          </h2>
          <p className="mt-1 text-sm text-[#3E3843]">
            Rule-based evaluation against published official thresholds — never fabricated admission odds.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <NativeSelect
            aria-label="Program scope"
            value={scope}
            onChange={(e) => setScope(e.target.value as "shortlist" | "all")}
            className="h-9 w-48 text-xs"
          >
            <option value="shortlist">My shortlist ({shortlistProgramIds.length})</option>
            <option value="all">Full directory ({programs.length})</option>
          </NativeSelect>

          <NativeSelect
            aria-label="Filter by eligibility outcome"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 w-56 text-xs"
          >
            <option value="all">All assessment states</option>
            <option value="meets_minimum">Meets published minimum</option>
            <option value="partially_satisfied">Partially satisfied</option>
            <option value="does_not_meet">Below minimum threshold</option>
            <option value="insufficient_information">Insufficient information</option>
          </NativeSelect>

          <Link href="/profile">
            <Button variant="secondary" size="sm">
              Edit my credentials
            </Button>
          </Link>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4 border-[#C3DFD0]">
          <p className="text-xs text-[#56505A]">Meets published minimum</p>
          <p className="mt-1 text-[1.75rem] font-bold tracking-tight text-[#1D5C43] tabular-nums">
            {counts.met}
          </p>
        </Card>
        <Card className="p-4 border-[#E8D5B2]">
          <p className="text-xs text-[#56505A]">Partially satisfied</p>
          <p className="mt-1 text-[1.75rem] font-bold tracking-tight text-[#7E5514] tabular-nums">
            {counts.partial}
          </p>
        </Card>
        <Card className="p-4 border-[#EBCAC8]">
          <p className="text-xs text-[#56505A]">Below published minimum</p>
          <p className="mt-1 text-[1.75rem] font-bold tracking-tight text-[#9E342D] tabular-nums">
            {counts.notMet}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[#56505A]">Insufficient / holistic only</p>
          <p className="mt-1 text-[1.75rem] font-bold tracking-tight text-[#504958] tabular-nums">
            {counts.insufficient}
          </p>
        </Card>
      </div>

      {/* Recorded Profile Bar */}
      <Card className="p-4 bg-[#FFFFFF] flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap gap-6">
          <div>
            <span className="text-[#56505A]">GPA: </span>
            <strong className="font-mono text-[#1B1720]">
              {profile.gpaValue !== null ? `${profile.gpaValue} (${profile.gpaScale})` : "Not entered"}
            </strong>
          </div>
          <div>
            <span className="text-[#56505A]">IELTS: </span>
            <strong className="font-mono text-[#1B1720]">
              {profile.ieltsScore ?? "Not entered"}
            </strong>
          </div>
          <div>
            <span className="text-[#56505A]">TOEFL: </span>
            <strong className="font-mono text-[#1B1720]">
              {profile.toeflScore ?? "Not entered"}
            </strong>
          </div>
          <div>
            <span className="text-[#56505A]">GRE Quant: </span>
            <strong className="font-mono text-[#1B1720]">
              {profile.greQuant ?? "Not entered"}
            </strong>
          </div>
        </div>
        <Link href="/profile" className="font-medium text-[#8A263F] hover:underline">
          Update scores →
        </Link>
      </Card>

      {/* Expandable Audit Ledger */}
      <div className="space-y-3">
        {evaluated.slice(0, 60).map(({ program, university, country, assessment }, idx) => {
          const isExpanded =
            scope === "shortlist" ? true : expandedIds.has(program.id) || idx < 2;

          return (
            <Card key={program.id} className="overflow-hidden">
              <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#684657]">
                    {university.name} · {country.name} ·{" "}
                    <span className="capitalize">{program.studyFormat}</span>
                  </p>
                  <h3 className="text-base sm:text-lg font-semibold text-[#1B1720] mt-0.5">
                    <Link
                      href={`/programs/${program.slug}`}
                      className="hover:text-[#8A263F]"
                    >
                      {program.name}
                    </Link>
                  </h3>
                  {!isExpanded ? (
                    <p className="mt-1 text-xs text-[#3E3843] line-clamp-1">
                      {assessment.qualitativeGuidance}
                    </p>
                  ) : null}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <EligibilityBadge status={assessment.status} />
                  {scope === "all" ? (
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => toggleRow(program.id)}
                      className="rounded border border-[#DDD8DF] bg-[#F6F5F7] p-1.5 text-[#3E3843] hover:border-[#8A263F]"
                      aria-label={isExpanded ? `Collapse ${program.name}` : `Expand ${program.name}`}
                    >
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  ) : null}
                </div>
              </div>

              {isExpanded ? (
                <div className="border-t border-[#DDD8DF] bg-[#F6F5F7]/60 p-4 sm:p-5 space-y-4">
                  <p className="text-xs sm:text-sm text-[#3E3843] leading-relaxed">
                    {assessment.qualitativeGuidance}
                  </p>

                  {assessment.scaleNotice ? (
                    <div className="rounded border border-[#E8D5B2] bg-[#F7EFE0] px-3 py-2 text-xs text-[#7E5514]">
                      {assessment.scaleNotice}
                    </div>
                  ) : null}

                  <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
                    {assessment.criteria.map((c) => (
                      <div
                        key={c.criterion}
                        className={cn(
                          "rounded-md border border-[#DDD8DF] bg-[#FFFFFF] p-3.5 space-y-1.5",
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-[#1B1720]">{c.criterion}</span>
                          {c.status === "met" ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#1D5C43]" aria-hidden="true" />
                          ) : c.status === "not_met" ? (
                            <MinusCircle className="h-3.5 w-3.5 text-[#9E342D]" aria-hidden="true" />
                          ) : c.status === "partial" ? (
                            <Clock className="h-3.5 w-3.5 text-[#7E5514]" aria-hidden="true" />
                          ) : (
                            <HelpCircle className="h-3.5 w-3.5 text-[#56505A]" aria-hidden="true" />
                          )}
                        </div>
                        <p className="text-[11px] text-[#3E3843] leading-relaxed">
                          {c.explanation}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#DDD8DF] text-xs">
                    <div className="text-[#56505A]">
                      {assessment.missingProfileFields.length > 0 ? (
                        <span>
                          Missing in your profile:{" "}
                          <strong className="text-[#1B1720]">
                            {assessment.missingProfileFields.join(", ")}
                          </strong>
                        </span>
                      ) : assessment.missingProgramFields.length > 0 ? (
                        <span>
                          Unpublished by department:{" "}
                          <strong className="text-[#1B1720]">
                            {assessment.missingProgramFields.join(", ")}
                          </strong>
                        </span>
                      ) : (
                        <span>
                          Evaluated against verified official minimums ({program.lastVerifiedDate}).
                        </span>
                      )}
                    </div>

                    <a
                      href={program.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[#8A263F] hover:underline"
                    >
                      Verify official requirements
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              ) : null}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
