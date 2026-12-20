"use client";

import React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { computeDeadlineState } from "@/lib/deadlines/calculator";
import type { EnrichedProgram } from "@/lib/db/repositories/catalogue";
import type { CurrencyCode, ExchangeRateSnapshot } from "@/types/domain";
import { renderProgramTuition } from "./discover-types";

export function DiscoverProgramTable({
  items,
  displayCurrency,
  rates,
  shortlistProgramIds,
  compareIds,
  busyShortlistId,
  onToggleShortlist,
  onToggleCompare,
}: {
  items: EnrichedProgram[];
  displayCurrency: "ORIGINAL" | CurrencyCode;
  rates: Record<CurrencyCode, ExchangeRateSnapshot>;
  shortlistProgramIds: Set<string>;
  compareIds: string[];
  busyShortlistId: string | null;
  onToggleShortlist: (programId: string) => void;
  onToggleCompare: (programId: string) => void;
}) {
  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-left text-xs sm:text-sm">
          <thead className="border-b border-[#E2DFD7] bg-[#EFEDE7]/70 text-[11px] font-semibold uppercase tracking-wider text-[#434B47]">
            <tr>
              <th className="px-4 py-3">Program &amp; University</th>
              <th className="px-4 py-3">Format</th>
              <th className="px-4 py-3">Annual Tuition</th>
              <th className="px-4 py-3">IELTS / GRE</th>
              <th className="px-4 py-3">Deadline</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2DFD7]">
            {items.map((item) => {
              const { program, university, country } = item;
              const deadline = computeDeadlineState(
                program.applicationDeadline,
                program.applicationStatus,
              );
              const tuition = renderProgramTuition(item, displayCurrency, rates);
              const isShortlisted = shortlistProgramIds.has(program.id);
              const isCompared = compareIds.includes(program.id);

              return (
                <tr key={program.id} className="hover:bg-[#F7F6F2]/75">
                  <td className="px-4 py-3">
                    <Link
                      href={`/programs/${program.slug}`}
                      className="font-semibold text-[#171B19] hover:text-[#183D32]"
                    >
                      {program.name}
                    </Link>
                    <p className="text-xs text-[#5B645F]">
                      <Link href={`/universities/${university.slug}`} className="hover:underline">
                        {university.shortName}
                      </Link>{" "}
                      · {university.city}, {country.name}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs capitalize text-[#434B47]">
                    {program.degreeLevel} · {program.studyFormat} ({program.durationMonths}m)
                  </td>
                  <td className="px-4 py-3 font-mono font-medium text-[#171B19] tabular-nums">
                    {tuition.primary}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#434B47]">
                    {program.ieltsMin ? `IELTS ${program.ieltsMin}` : "Check"}{" "}
                    <span className="text-[#5B645F] capitalize">
                      · {program.grePolicy.replaceAll("_", " ")}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs tabular-nums text-[#434B47]">
                    {deadline.urgency === "passed" ? "Cycle closed · verify next" : deadline.label}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant={isShortlisted ? "primary" : "secondary"}
                        loading={busyShortlistId === program.id}
                        onClick={() => onToggleShortlist(program.id)}
                      >
                        {isShortlisted ? "Shortlisted" : "Shortlist"}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className={isCompared ? "bg-[#E9F0ED] border-[#183D32] text-[#183D32]" : ""}
                        onClick={() => onToggleCompare(program.id)}
                      >
                        {isCompared ? "Added" : "Compare"}
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
