"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Bookmark, BookmarkCheck, GitCompare } from "lucide-react";
import { Badge, VerificationBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { computeDeadlineState } from "@/lib/deadlines/calculator";
import type { EnrichedProgram } from "@/lib/db/repositories/catalogue";
import type { CurrencyCode, ExchangeRateSnapshot } from "@/types/domain";
import { renderProgramTuition } from "./discover-types";

export function DiscoverProgramCard({
  item,
  priorityImage,
  displayCurrency,
  rates,
  isShortlisted,
  isCompared,
  busyShortlist,
  onToggleShortlist,
  onToggleCompare,
}: {
  item: EnrichedProgram;
  priorityImage: boolean;
  displayCurrency: "ORIGINAL" | CurrencyCode;
  rates: Record<CurrencyCode, ExchangeRateSnapshot>;
  isShortlisted: boolean;
  isCompared: boolean;
  busyShortlist: boolean;
  onToggleShortlist: (programId: string) => void;
  onToggleCompare: (programId: string) => void;
}) {
  const { program, university, country } = item;
  const deadline = computeDeadlineState(program.applicationDeadline, program.applicationStatus);
  const tuition = renderProgramTuition(item, displayCurrency, rates);

  return (
    <Card interactive className="overflow-hidden flex flex-col">
      <div className="relative h-36 w-full bg-[#EFF3F8]">
        <Image
          src={university.heroImage}
          alt={university.name}
          fill
          priority={priorityImage}
          sizes="(max-width: 767px) 100vw, (max-width: 1023px) 50vw, 400px"
          className="object-cover"
        />
        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          <VerificationBadge status={program.verificationStatus} />
        </div>
        <div className="absolute bottom-2.5 right-2.5 rounded bg-[#111827]/75 px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider text-[#F7F9FC]">
          {program.studyFormat} · {program.durationMonths}m
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5 space-y-4">
        <div className="space-y-2">
          <div>
            <Link
              href={`/universities/${university.slug}`}
              className="text-[11px] font-semibold uppercase tracking-wider text-[#3555A8] hover:underline"
            >
              {university.name} · {country.name}
            </Link>
            <Link
              href={`/programs/${program.slug}`}
              className="mt-0.5 block text-base font-semibold leading-snug text-[#111827] hover:text-[#244FD1]"
            >
              {program.name}
            </Link>
          </div>

          <p className="text-xs text-[#46546A] line-clamp-1">
            {program.subject} · {program.specialization}
          </p>

          <div className="grid grid-cols-2 gap-3 border-y border-[#DEE4ED] py-3 text-xs">
            <div>
              <span className="block text-[11px] text-[#5D6B80]">Annual tuition</span>
              <span className="font-semibold text-[#111827] tabular-nums">{tuition.primary}</span>
              <span className="block text-[10px] text-[#5D6B80] truncate">
                {tuition.secondary}
              </span>
            </div>
            <div>
              <span className="block text-[11px] text-[#5D6B80]">Next deadline</span>
              <span
                className={`font-semibold tabular-nums ${
                  deadline.urgency === "urgent"
                    ? "text-[#9E342D]"
                    : deadline.urgency === "upcoming"
                      ? "text-[#7E5514]"
                      : deadline.urgency === "passed"
                        ? "text-[#5D6B80]"
                        : "text-[#111827]"
                }`}
              >
                {deadline.urgency === "passed" ? "Cycle closed · verify next" : deadline.label}
              </span>
              <span className="block text-[10px] text-[#5D6B80] truncate">
                {program.intakeTerms[0] ?? "See portal"}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#46546A]">
            <Badge tone="neutral" className="uppercase font-mono">
              {program.degreeLevel}
            </Badge>
            <Badge tone="neutral">
              {program.ieltsMin ? `IELTS ${program.ieltsMin}` : "Check IELTS"}
            </Badge>
            <Badge tone="neutral">
              {program.grePolicy === "not_required"
                ? "No GRE"
                : program.grePolicy === "required"
                  ? "GRE req."
                  : program.grePolicy === "optional"
                    ? "GRE opt."
                    : "GRE varies"}
            </Badge>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              variant={isShortlisted ? "primary" : "secondary"}
              loading={busyShortlist}
              onClick={() => onToggleShortlist(program.id)}
            >
              {isShortlisted ? (
                <>
                  <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Shortlisted
                </>
              ) : (
                <>
                  <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                  Shortlist
                </>
              )}
            </Button>

            <Button
              type="button"
              size="sm"
              variant={isCompared ? "outline" : "ghost"}
              className={isCompared ? "border-[#244FD1] text-[#244FD1] bg-[#EDF2FF]" : ""}
              onClick={() => onToggleCompare(program.id)}
            >
              <GitCompare className="h-3.5 w-3.5" aria-hidden="true" />
              {isCompared ? "Added" : "Compare"}
            </Button>
          </div>

          <Link
            href={`/programs/${program.slug}`}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#244FD1] hover:underline"
          >
            Program details
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </Card>
  );
}
