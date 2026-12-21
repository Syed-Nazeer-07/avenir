"use client";

import React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { computeDeadlineState } from "@/lib/deadlines/calculator";
import type { CurrencyCode, ExchangeRateSnapshot } from "@/types/domain";
import { renderProgramTuition, type DiscoverProgram } from "./discover-types";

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
  items: DiscoverProgram[];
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
          <thead className="border-b border-[#DDD8DF] bg-[#F0EDF1]/70 text-xs font-medium text-[#3E3843]">
            <tr>
              <th className="px-4 py-3">Program &amp; University</th>
              <th className="px-4 py-3">Format</th>
              <th className="px-4 py-3">Annual Tuition</th>
              <th className="px-4 py-3">IELTS / GRE</th>
              <th className="px-4 py-3">Deadline</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DDD8DF]">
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
                <tr key={program.id} className="hover:bg-[#F6F5F7]/75">
                  <td className="px-4 py-3">
                    <Link
                      href={`/programs/${program.slug}`} prefetch={false}
                      className="font-semibold text-[#1B1720] hover:text-[#8A263F]"
                    >
                      {program.name}
                    </Link>
                    <p className="text-xs text-[#56505A]">
                      <Link href={`/universities/${university.slug}`} prefetch={false} className="hover:underline">
                        {university.shortName}
                      </Link>{" "}
                      · {university.city}, {country.name}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs capitalize text-[#3E3843]">
                    {program.degreeLevel} · {program.studyFormat} ({program.durationMonths}m)
                  </td>
                  <td className="px-4 py-3 font-mono font-medium text-[#1B1720] tabular-nums">
                    {tuition.primary}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#3E3843]">
                    {program.ieltsMin ? `IELTS ${program.ieltsMin}` : "Check"}{" "}
                    <span className="text-[#56505A] capitalize">
                      · {program.grePolicy.replaceAll("_", " ")}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs tabular-nums text-[#3E3843]">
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
                        className={isCompared ? "bg-[#F5E6EB] border-[#8A263F] text-[#8A263F]" : ""}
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
