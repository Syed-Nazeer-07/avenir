"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  Bookmark,
  Check,
  CheckCircle2,
  CircleHelp,
  Info,
  SlidersHorizontal,
  XCircle,
} from "lucide-react";
import { Badge, VerificationBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { convertCurrency, formatMoney } from "@/lib/currency/converter";
import type { MatchedProgramEntry } from "@/lib/matching/engine";
import type {
  CurrencyCode,
  ExchangeRateSnapshot,
  MatchReasonItem,
  UserProfile,
} from "@/types/domain";

function reasonIcon(status: MatchReasonItem["status"]) {
  if (status === "satisfied") {
    return <CheckCircle2 className="h-3.5 w-3.5 text-[#1D5C43] shrink-0 mt-0.5" aria-hidden="true" />;
  }
  if (status === "partially_satisfied") {
    return <AlertTriangle className="h-3.5 w-3.5 text-[#7E5514] shrink-0 mt-0.5" aria-hidden="true" />;
  }
  if (status === "not_satisfied") {
    return <XCircle className="h-3.5 w-3.5 text-[#9E342D] shrink-0 mt-0.5" aria-hidden="true" />;
  }
  return <CircleHelp className="h-3.5 w-3.5 text-[#56505A] shrink-0 mt-0.5" aria-hidden="true" />;
}

export function MatchWorkbench({
  profile,
  matches,
  rates,
  shortlistProgramIds,
}: {
  profile: UserProfile;
  matches: MatchedProgramEntry[];
  rates: Record<CurrencyCode, ExchangeRateSnapshot>;
  shortlistProgramIds: string[];
}) {
  const [scope, setScope] = useState<"all" | "target_countries" | "within_budget">(
    profile.targetCountries.length > 0 ? "target_countries" : "all",
  );
  const [degreeFilter, setDegreeFilter] = useState<string>(profile.preferredDegree ?? "all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [displayCurrency, setDisplayCurrency] = useState<"ORIGINAL" | "USD" | "INR">("ORIGINAL");
  const [shortlistedIds, setShortlistedIds] = useState<Set<string>>(
    () => new Set(shortlistProgramIds),
  );
  const [savingId, setSavingId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(matches[0]?.program.id ?? null);

  const visibleMatches = useMemo(() => {
    return matches.filter((entry) => {
      if (
        scope === "target_countries" &&
        profile.targetCountries.length > 0 &&
        !profile.targetCountries.includes(entry.country.slug)
      ) {
        return false;
      }
      if (scope === "within_budget" && entry.match.financialCompatibility !== "within_budget") {
        return false;
      }
      if (degreeFilter !== "all" && entry.program.degreeLevel !== degreeFilter) {
        return false;
      }
      if (statusFilter !== "all" && entry.match.eligibilityStatus !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [matches, scope, profile.targetCountries, degreeFilter, statusFilter]);

  const counts = useMemo(
    () => ({
      strong: visibleMatches.filter((m) => m.match.compatibilityBand === "strong_alignment").length,
      withinBudget: visibleMatches.filter(
        (m) => m.match.financialCompatibility === "within_budget",
      ).length,
      meetsMin: visibleMatches.filter((m) => m.match.eligibilityStatus === "meets_minimum").length,
      partialOrInsufficient: visibleMatches.filter(
        (m) =>
          m.match.eligibilityStatus === "partially_satisfied" ||
          m.match.eligibilityStatus === "insufficient_information",
      ).length,
    }),
    [visibleMatches],
  );

  async function toggleShortlist(programId: string) {
    if (shortlistedIds.has(programId)) return;
    setSavingId(programId);
    try {
      const res = await fetch("/api/shortlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ programId, priority: "medium" }),
      });
      if (res.ok) {
        setShortlistedIds((prev) => new Set(prev).add(programId));
      }
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#DDD8DF] pb-5">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold tracking-normal text-[#684657]">
            Personalized Compatibility Engine
          </p>
          <h2 className="font-serif text-3xl text-[#1B1720]">Avenir Match</h2>
          <p className="text-sm text-[#47414C] max-w-2xl">
            Ranked profile, financial, and prerequisite alignment across {matches.length} source-linked
            programs. Compatibility scores reflect fit against published criteria — never
            admission probabilities or guarantees.
          </p>
        </div>

        <Link href="/profile" className="shrink-0">
          <Button variant="secondary" size="sm">
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            Refine academic profile
          </Button>
        </Link>
      </div>

      {/* Explicit Transparency Notice */}
      <Card className="p-4 border-[#D6CDD8] bg-[#FFFFFF] flex items-start gap-3 text-xs text-[#3E3843]">
        <Info className="h-4 w-4 text-[#8A263F] shrink-0 mt-0.5" aria-hidden="true" />
        <p>
          Evaluating <strong className="text-[#1B1720]">{profile.preferredDegree ?? "all"}</strong>{" "}
          tracks · GPA{" "}
          <strong className="font-mono text-[#1B1720]">
            {profile.gpaValue !== null ? `${profile.gpaValue} (${profile.gpaScale})` : "Not set"}
          </strong>{" "}
          · Budget{" "}
          <strong className="font-mono text-[#1B1720]">
            {profile.budgetAmountUsd !== null ? formatMoney(profile.budgetAmountUsd, "USD") : "Not set"}
          </strong>{" "}
          · Countries:{" "}
          <strong className="text-[#1B1720]">
            {profile.targetCountries.length > 0 ? profile.targetCountries.join(", ") : "All"}
          </strong>
          . Holistic programs without published numeric cutoffs remain marked as partially
          satisfied or insufficient information.
        </p>
      </Card>

      {/* Summary Metrics */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs text-[#56505A]">Strong profile & budget alignment</p>
          <p className="text-[1.75rem] font-bold tracking-tight text-[#8A263F] mt-1">{counts.strong}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[#56505A]">Meets all checked minimums</p>
          <p className="text-[1.75rem] font-bold tracking-tight text-[#1D5C43] mt-1">{counts.meetsMin}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[#56505A]">Tuition within recorded budget</p>
          <p className="text-[1.75rem] font-bold tracking-tight text-[#1B1720] mt-1">
            {counts.withinBudget}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[#56505A]">Holistic / partial verification</p>
          <p className="text-[1.75rem] font-bold tracking-tight text-[#7E5514] mt-1">
            {counts.partialOrInsufficient}
          </p>
        </Card>
      </div>

      {/* Scope & Filter Toolbar */}
      <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: "target_countries", label: "Preferred countries" },
            { id: "within_budget", label: "Within budget" },
            { id: "all", label: "All 210 programs" },
          ].map((btn) => (
            <button
              key={btn.id}
              type="button"
              aria-pressed={scope === btn.id}
              onClick={() => setScope(btn.id as typeof scope)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                scope === btn.id
                  ? "bg-[#8A263F] text-[#F6F5F7]"
                  : "border border-[#DDD8DF] bg-[#FFFFFF] text-[#3E3843] hover:bg-[#F6F5F7]"
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter degree level"
            value={degreeFilter}
            onChange={(e) => setDegreeFilter(e.target.value)}
            className="h-9 rounded-md border border-[#C6C0C9] bg-[#FFFFFF] px-3 text-xs text-[#1B1720]"
          >
            <option value="all">All degrees</option>
            <option value="bachelor">Bachelor&apos;s</option>
            <option value="master">Master&apos;s</option>
            <option value="phd">Doctoral (PhD)</option>
          </select>

          <select
            aria-label="Filter requirement status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-md border border-[#C6C0C9] bg-[#FFFFFF] px-3 text-xs text-[#1B1720]"
          >
            <option value="all">All requirement states</option>
            <option value="meets_minimum">Meets published minimum</option>
            <option value="partially_satisfied">Partially satisfied</option>
            <option value="does_not_meet">Below published minimum</option>
            <option value="insufficient_information">Insufficient info</option>
          </select>

          <select
            aria-label="Tuition display currency"
            value={displayCurrency}
            onChange={(e) => setDisplayCurrency(e.target.value as typeof displayCurrency)}
            className="h-9 rounded-md border border-[#C6C0C9] bg-[#FFFFFF] px-3 text-xs text-[#1B1720]"
          >
            <option value="ORIGINAL">Original currency</option>
            <option value="USD">Show USD</option>
            <option value="INR">Show INR (₹)</option>
          </select>
        </div>
      </Card>

      {/* Ranked Explainable Matches */}
      <div className="space-y-3">
        {visibleMatches.slice(0, 40).map((entry) => {
          const { program, university, country, match } = entry;
          const isOpen = expandedId === program.id;
          const isSaved = shortlistedIds.has(program.id);

          const tuitionText =
            program.tuitionAnnualAmount === null
              ? "Consult official fee table"
              : displayCurrency === "ORIGINAL"
                ? formatMoney(program.tuitionAnnualAmount, program.currency)
                : formatMoney(
                    convertCurrency(
                      program.tuitionAnnualAmount,
                      program.currency,
                      displayCurrency,
                      rates,
                    )?.amount ?? null,
                    displayCurrency,
                  );

          return (
            <Card key={program.id} className="overflow-hidden">
              <div className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#684657]">
                      {university.name} · {country.name}
                    </span>
                    <VerificationBadge status={program.verificationStatus} />
                    <Badge
                      tone={
                        match.financialCompatibility === "within_budget"
                          ? "verified"
                          : match.financialCompatibility === "above_budget"
                            ? "partial"
                            : "neutral"
                      }
                    >
                      {match.financialCompatibility.replace("_", " ")}
                    </Badge>
                  </div>

                  <h3 className="text-base sm:text-lg font-semibold text-[#1B1720]">
                    <Link
                      href={`/programs/${program.slug}`}
                      className="hover:text-[#8A263F] hover:underline"
                    >
                      {program.name}
                    </Link>
                  </h3>

                  <p className="text-xs text-[#47414C]">
                    {program.department} · {program.durationMonths} months ·{" "}
                    <span className="font-mono text-[#1B1720]">{tuitionText}</span>
                    {program.applicationDeadline
                      ? ` · Deadline ${program.applicationDeadline}`
                      : " · Rolling / Cohort"}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <div className="rounded-md border border-[#DDD8DF] bg-[#F6F5F7] px-3.5 py-2 text-right">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#56505A]">
                      Compatibility
                    </p>
                    <p className="font-mono text-xl font-semibold text-[#8A263F] tabular-nums">
                      {match.compatibilityScore}/100
                    </p>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    variant={isSaved ? "secondary" : "primary"}
                    loading={savingId === program.id}
                    disabled={isSaved}
                    onClick={() => toggleShortlist(program.id)}
                  >
                    {isSaved ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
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
                    variant="outline"
                    onClick={() => setExpandedId(isOpen ? null : program.id)}
                  >
                    {isOpen ? "Hide breakdown" : "Explain match"}
                  </Button>
                </div>
              </div>

              {isOpen ? (
                <div className="border-t border-[#DDD8DF] bg-[#F6F5F7]/60 px-5 py-4 space-y-3">
                  <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                    {match.reasons.map((r, idx) => (
                      <div
                        key={`${r.label}-${idx}`}
                        className="rounded-md border border-[#DDD8DF] bg-[#FFFFFF] p-3 space-y-1"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-semibold text-[#1B1720]">{r.label}</span>
                          {reasonIcon(r.status)}
                        </div>
                        <p className="text-[11px] uppercase tracking-wider font-medium text-[#56505A]">
                          {r.dimension} · {r.status.replaceAll("_", " ")}
                        </p>
                        <p className="text-xs text-[#47414C] leading-relaxed">{r.detail}</p>
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
                    <Link
                      href={`/programs/${program.slug}`}
                      className="font-medium text-[#8A263F] hover:underline"
                    >
                      Inspect full program dossier →
                    </Link>
                    <a
                      href={program.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#47414C] hover:text-[#8A263F]"
                    >
                      Official department source ({program.lastVerifiedDate})
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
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
