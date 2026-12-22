"use client";

import React from "react";
import { CampusImage } from "@/components/ui/CampusImage";
import Link from "next/link";
import { ArrowRight, Bookmark, BookmarkCheck, GitCompare } from "lucide-react";
import { Badge, VerificationBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { computeDeadlineState } from "@/lib/deadlines/calculator";
import type { CurrencyCode, ExchangeRateSnapshot } from "@/types/domain";
import { renderProgramTuition, type DiscoverProgram } from "./discover-types";

export function DiscoverProgramCard({
  item,
  priorityImage,
  showCampusPhoto,
  displayCurrency,
  rates,
  isShortlisted,
  isCompared,
  busyShortlist,
  onToggleShortlist,
  onToggleCompare,
}: {
  item: DiscoverProgram;
  priorityImage: boolean;
  showCampusPhoto: boolean;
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
    <Card interactive className="flex flex-col overflow-hidden" data-testid="discover-program-card">
      <div className="flex flex-1 flex-col justify-between gap-4 p-4 sm:p-5">
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <Link
                href={`/universities/${university.slug}`} prefetch={false}
                className="block text-xs font-semibold leading-relaxed text-ink-secondary hover:underline"
              >
                {university.name} · {country.name}
              </Link>
              <Link
                href={`/programs/${program.slug}`} prefetch={false}
                className="mt-1.5 block text-[17px] font-bold leading-snug tracking-tight text-ink hover:underline"
              >
                {program.name}
              </Link>
            </div>
            {showCampusPhoto ? (
              <Link
                href={`/universities/${university.slug}`}
                prefetch={false}
                className="relative h-16 w-20 shrink-0 overflow-hidden rounded-md border border-hairline"
                aria-label={`View ${university.name} campus profile`}
                data-campus-photo={university.heroImage}
              >
                <CampusImage
                  src={university.heroImage}
                  alt={`${university.name} campus`}
                  fill
                  priority={priorityImage}
                  sizes="80px"
                  className="object-cover"
                />
              </Link>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <VerificationBadge status={program.verificationStatus} />
            <span className="text-[11px] font-medium capitalize text-ink-muted">
              {program.studyFormat} · {program.durationMonths} months
            </span>
          </div>
          <p className="text-[13px] text-[#3E3843] line-clamp-1">
            {program.subject} · {program.specialization}
          </p>

          <div className="grid grid-cols-2 gap-3 border-y border-[#DDD8DF] py-3 text-xs">
            <div>
              <span className="block text-xs text-[#47414C]">Annual tuition</span>
              <span className="font-semibold text-[#1B1720] tabular-nums">{tuition.primary}</span>
              <span className="block text-[11px] text-[#47414C] truncate">
                {tuition.secondary}
              </span>
            </div>
            <div>
              <span className="block text-xs text-[#47414C]">Next deadline</span>
              <span
                className={`font-semibold tabular-nums ${
                  deadline.urgency === "urgent"
                    ? "text-[#9E342D]"
                    : deadline.urgency === "upcoming"
                      ? "text-[#7E5514]"
                      : deadline.urgency === "passed"
                        ? "text-[#56505A]"
                        : "text-[#1B1720]"
                }`}
              >
                {deadline.urgency === "passed" ? "Cycle closed · verify next" : deadline.label}
              </span>
              <span className="block text-[11px] text-[#47414C] truncate">
                {program.intakeTerms[0] ?? "See portal"}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#3E3843]">
            <Badge tone="neutral" className="capitalize">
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
              className={isCompared ? "border-[#8A263F] text-[#8A263F] bg-[#F5E6EB]" : ""}
              onClick={() => onToggleCompare(program.id)}
            >
              <GitCompare className="h-3.5 w-3.5" aria-hidden="true" />
              {isCompared ? "Added" : "Compare"}
            </Button>
          </div>

          <Link
            href={`/programs/${program.slug}`} prefetch={false}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#8A263F] hover:underline"
          >
            Program details
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </Card>
  );
}
