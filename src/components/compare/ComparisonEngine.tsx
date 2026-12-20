"use client";

import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  Bookmark,
  Plus,
  Trash2,
} from "lucide-react";
import { EligibilityBadge, VerificationBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, Skeleton } from "@/components/ui/Card";
import { NativeSelect } from "@/components/ui/Input";
import { convertCurrency, formatMoney } from "@/lib/currency/converter";
import { computeDeadlineState } from "@/lib/deadlines/calculator";
import { assessEligibility } from "@/lib/eligibility/engine";
import type { EnrichedProgram } from "@/lib/db/repositories/catalogue";
import type {
  CurrencyCode,
  ExchangeRateSnapshot,
  ScholarshipRecord,
  UserProfile,
} from "@/types/domain";

const ComparisonCostChart = dynamic(() => import("@/components/compare/ComparisonCostChart"), {
  ssr: false,
  loading: () => <Skeleton className="h-72 w-full rounded-md" />,
});

export function ComparisonEngine({
  allPrograms,
  initialSelectedIds,
  scholarships,
  rates,
  userProfile,
  shortlistProgramIds,
}: {
  allPrograms: EnrichedProgram[];
  initialSelectedIds: string[];
  scholarships: ScholarshipRecord[];
  rates: Record<CurrencyCode, ExchangeRateSnapshot>;
  userProfile: UserProfile | null;
  shortlistProgramIds: string[];
}) {
  const programMap = useMemo(
    () => new Map(allPrograms.map((item) => [item.program.id, item])),
    [allPrograms],
  );

  const defaultIds = useMemo(() => {
    const valid = initialSelectedIds.filter((id) => programMap.has(id)).slice(0, 4);
    if (valid.length >= 2) return valid;
    const fallback = [
      "prog-eth-msc-cs",
      "prog-oxford-msc-ac",
      "prog-delft-msc-cs",
    ].filter((id) => programMap.has(id));
    return [...new Set([...valid, ...fallback])].slice(0, 4);
  }, [initialSelectedIds, programMap]);

  const [selectedIds, setSelectedIds] = useState<string[]>(defaultIds);
  const [currency, setCurrency] = useState<"ORIGINAL" | CurrencyCode>("USD");
  const [highlightDiffs, setHighlightDiffs] = useState(true);
  const [addCandidateId, setAddCandidateId] = useState(
    allPrograms.find((p) => !defaultIds.includes(p.program.id))?.program.id ?? "",
  );

  const selectedItems = useMemo(
    () =>
      selectedIds
        .map((id) => programMap.get(id))
        .filter((x): x is EnrichedProgram => Boolean(x)),
    [selectedIds, programMap],
  );

  function syncUrl(ids: string[]) {
    const qs = ids.length > 0 ? `?programs=${ids.join(",")}` : "";
    window.history.replaceState(null, "", `/compare${qs}`);
  }

  function addProgram(id: string) {
    if (!id || selectedIds.includes(id) || selectedIds.length >= 4) return;
    const next = [...selectedIds, id];
    setSelectedIds(next);
    syncUrl(next);
  }

  function removeProgram(id: string) {
    const next = selectedIds.filter((x) => x !== id);
    setSelectedIds(next);
    syncUrl(next);
  }

  function swapProgram(index: number, newId: string) {
    if (!newId || selectedIds.includes(newId)) return;
    const next = [...selectedIds];
    next[index] = newId;
    setSelectedIds(next);
    syncUrl(next);
  }

  function loadFromShortlist() {
    const top = shortlistProgramIds.filter((id) => programMap.has(id)).slice(0, 4);
    if (top.length > 0) {
      setSelectedIds(top);
      syncUrl(top);
    }
  }

  function formatWithConversion(amount: number | null, sourceCurrency: CurrencyCode): string {
    if (amount === null) return "Not published";
    if (currency === "ORIGINAL") return formatMoney(amount, sourceCurrency);
    const conv = convertCurrency(amount, sourceCurrency, currency, rates);
    return conv ? formatMoney(conv.amount, currency) : "Not published";
  }

  const chartCurrency: CurrencyCode = currency === "ORIGINAL" ? "USD" : currency;
  const chartData = useMemo(() => {
    return selectedItems.map(({ program, university }) => {
      const tuitionConv = convertCurrency(
        program.tuitionAnnualAmount,
        program.currency,
        chartCurrency,
        rates,
      );
      const livingConv = convertCurrency(
        university.estimatedLivingAnnual,
        university.livingCurrency,
        chartCurrency,
        rates,
      );
      return {
        label: `${university.shortName} (${program.degreeLevel.toUpperCase()})`,
        Tuition: tuitionConv ? tuitionConv.amount : 0,
        "Est. Living": livingConv ? livingConv.amount : 0,
      };
    });
  }, [selectedItems, chartCurrency, rates]);

  function isRowDifferent(values: string[]): boolean {
    if (!highlightDiffs || values.length <= 1) return false;
    return new Set(values).size > 1;
  }

  const rateBanner =
    currency === "ORIGINAL"
      ? "Showing each institution's native billing currency. Switch currency above to compare in a single unit."
      : `Converted to ${currency} using ${rates[currency].sourceName} (Snapshot date: ${rates[currency].rateDate}). Official tuition invoices remain in institutional currency.`;

  const scholarshipMap = useMemo(
    () => new Map(scholarships.map((s) => [s.id, s])),
    [scholarships],
  );

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#DEE4ED] pb-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#3555A8]">
            Side-by-Side Comparison Engine
          </p>
          <h2 className="mt-1 font-serif text-3xl sm:text-4xl text-[#111827]">
            Compare 2 to 4 verified programs
          </h2>
          <p className="mt-1 text-sm text-[#4C5A70]">
            Evaluate fees, living estimates, entry criteria, deadlines, and official verification side by side.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {shortlistProgramIds.length >= 2 ? (
            <Button type="button" variant="secondary" size="sm" onClick={loadFromShortlist}>
              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
              Load from shortlist
            </Button>
          ) : null}

          <label className="inline-flex items-center gap-2 rounded-md border border-[#DEE4ED] bg-[#FFFFFF] px-3 h-9 text-xs font-medium text-[#111827]">
            <input
              type="checkbox"
              checked={highlightDiffs}
              onChange={(e) => setHighlightDiffs(e.target.checked)}
              className="h-3.5 w-3.5 accent-[#244FD1]"
            />
            Highlight differences
          </label>

          <NativeSelect
            aria-label="Comparison display currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value as "ORIGINAL" | CurrencyCode)}
            className="h-9 w-40 text-xs"
          >
            <option value="ORIGINAL">Original currencies</option>
            <option value="USD">Convert to USD</option>
            <option value="INR">Convert to INR (₹)</option>
            <option value="EUR">Convert to EUR</option>
            <option value="GBP">Convert to GBP</option>
            <option value="CAD">Convert to CAD</option>
            <option value="CHF">Convert to CHF</option>
            <option value="AUD">Convert to AUD</option>
            <option value="SGD">Convert to SGD</option>
            <option value="SEK">Convert to SEK</option>
            <option value="JPY">Convert to JPY</option>
          </NativeSelect>
        </div>
      </div>

      {/* Add Program Slot */}
      {selectedItems.length < 4 ? (
        <Card className="p-4 flex flex-wrap items-center gap-3">
          <span className="text-xs font-medium text-[#4C5A70]">
            Add program to comparison ({selectedItems.length}/4):
          </span>
          <NativeSelect
            aria-label="Select program to add"
            value={addCandidateId}
            onChange={(e) => setAddCandidateId(e.target.value)}
            className="h-9 w-full sm:max-w-md min-w-0 text-xs"
          >
            {allPrograms
              .filter((p) => !selectedIds.includes(p.program.id))
              .map(({ program, university }) => (
                <option key={program.id} value={program.id}>
                  {university.shortName} — {program.name} ({program.degreeLevel.toUpperCase()})
                </option>
              ))}
          </NativeSelect>
          <Button type="button" size="sm" onClick={() => addProgram(addCandidateId)}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add column
          </Button>
        </Card>
      ) : null}

      {/* Currency & Non-Comparability Notices */}
      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-md border border-[#CCD8FF] bg-[#EDF2FF] px-4 py-2.5 text-xs text-[#244FD1]">
          <strong>Exchange Rate Disclosure:</strong> {rateBanner}
        </div>
        <div className="rounded-md border border-[#E8D5B2] bg-[#F7EFE0] px-4 py-2.5 text-xs text-[#7E5514] flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            <strong>Methodology Note:</strong> GPA cutoffs across US 4.0, UK Honours, and German/Swiss
            systems are not directly equivalent. Ranking references come from differing methodologies.
          </span>
        </div>
      </div>

      {/* Side-by-Side Comparison Matrix */}
      {selectedItems.length === 0 ? (
        <Card className="p-8 text-center text-sm text-[#4C5A70]">
          Select at least two programs above to compare side by side.
        </Card>
      ) : (
        <div className="space-y-2">
          <p className="md:hidden text-xs font-medium text-[#5D6B80]">
            Swipe horizontally to compare all columns →
          </p>
          <div className="overflow-x-auto rounded-lg border border-[#DEE4ED] bg-[#FFFFFF]">
          <table className="w-full min-w-[780px] border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#DEE4ED] bg-[#F7F9FC]">
                <th className="p-4 text-xs font-semibold uppercase tracking-wider text-[#5D6B80] w-52 align-top">
                  Comparison Attribute
                </th>
                {selectedItems.map(({ program, university, country }, idx) => (
                  <th key={program.id} className="p-4 align-top min-w-[210px] border-l border-[#DEE4ED]">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#3555A8]">
                          {university.shortName} · {country.name}
                        </p>
                        <Link
                          href={`/programs/${program.slug}`}
                          className="mt-0.5 block text-sm font-semibold text-[#111827] hover:text-[#244FD1]"
                        >
                          {program.name}
                        </Link>
                      </div>
                      {selectedItems.length > 2 ? (
                        <button
                          type="button"
                          aria-label={`Remove ${program.name} from comparison`}
                          onClick={() => removeProgram(program.id)}
                          className="rounded p-1 text-[#5D6B80] hover:bg-[#EFF3F8] hover:text-[#9E342D]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      ) : null}
                    </div>
                    <div className="mt-2.5">
                      <select
                        aria-label={`Change program in column ${idx + 1}`}
                        value={program.id}
                        onChange={(e) => swapProgram(idx, e.target.value)}
                        className="h-8 w-full rounded border border-[#DEE4ED] bg-[#FFFFFF] px-2 text-[11px] text-[#4C5A70]"
                      >
                        {allPrograms.map((opt) => (
                          <option
                            key={opt.program.id}
                            value={opt.program.id}
                            disabled={
                              opt.program.id !== program.id &&
                              selectedIds.includes(opt.program.id)
                            }
                          >
                            {opt.university.shortName}: {opt.program.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-[#DEE4ED]">
              {/* Verification Status */}
              <tr>
                <td className="p-3.5 font-medium text-[#4C5A70]">Verification status</td>
                {selectedItems.map(({ program }) => (
                  <td key={program.id} className="p-3.5 border-l border-[#DEE4ED]">
                    <VerificationBadge status={program.verificationStatus} />
                  </td>
                ))}
              </tr>

              {/* Degree & Duration */}
              {(() => {
                const vals = selectedItems.map(
                  ({ program }) => `${program.degreeLevel} (${program.durationMonths}m) · ${program.studyFormat}`,
                );
                const diff = isRowDifferent(vals);
                return (
                  <tr className={diff ? "bg-[#F7F9FC]/75" : ""}>
                    <td className="p-3.5 font-medium text-[#46546A]">Degree, format & duration</td>
                    {selectedItems.map(({ program }) => (
                      <td key={program.id} className="p-3.5 border-l border-[#DEE4ED] capitalize">
                        {program.degreeLevel} · {program.studyFormat} · {program.durationMonths} months
                      </td>
                    ))}
                  </tr>
                );
              })()}

              {/* Location */}
              <tr>
                <td className="p-3.5 font-medium text-[#4C5A70]">Location</td>
                {selectedItems.map(({ university, country }) => (
                  <td key={university.id} className="p-3.5 border-l border-[#DEE4ED]">
                    {university.city}, {country.name}
                  </td>
                ))}
              </tr>

              {/* Annual Tuition */}
              {(() => {
                const vals = selectedItems.map(({ program }) =>
                  formatWithConversion(program.tuitionAnnualAmount, program.currency),
                );
                const diff = isRowDifferent(vals);
                return (
                  <tr className={diff ? "bg-[#F7F9FC]/75" : ""}>
                    <td className="p-3.5 font-medium text-[#4C5A70]">Annual tuition</td>
                    {selectedItems.map(({ program }, i) => (
                      <td key={program.id} className="p-3.5 border-l border-[#DEE4ED]">
                        <span className="font-mono font-semibold text-[#111827] tabular-nums">
                          {vals[i]}
                        </span>
                        <p className="mt-0.5 text-[11px] text-[#5D6B80]">{program.feeCategory}</p>
                      </td>
                    ))}
                  </tr>
                );
              })()}

              {/* Estimated Living */}
              <tr>
                <td className="p-3.5 font-medium text-[#4C5A70]">Estimated living (annual)</td>
                {selectedItems.map(({ program, university }) => (
                  <td key={program.id} className="p-3.5 border-l border-[#DEE4ED]">
                    <span className="font-mono text-[#111827] tabular-nums">
                      {formatWithConversion(university.estimatedLivingAnnual, university.livingCurrency)}
                    </span>
                    <p className="mt-0.5 text-[11px] text-[#5D6B80]">Estimate</p>
                  </td>
                ))}
              </tr>

              {/* Estimated Total Annual */}
              <tr className="bg-[#EDF2FF]/40">
                <td className="p-3.5 font-semibold text-[#244FD1]">Est. total annual outlay</td>
                {selectedItems.map(({ program, university }) => {
                  if (program.tuitionAnnualAmount === null || university.estimatedLivingAnnual === null) {
                    return (
                      <td key={program.id} className="p-3.5 border-l border-[#DEE4ED] text-xs text-[#5D6B80]">
                        Incomplete — verify missing figure
                      </td>
                    );
                  }
                  const targetCurr = currency === "ORIGINAL" ? program.currency : currency;
                  const t = convertCurrency(
                    program.tuitionAnnualAmount,
                    program.currency,
                    targetCurr,
                    rates,
                  );
                  const l = convertCurrency(
                    university.estimatedLivingAnnual,
                    university.livingCurrency,
                    targetCurr,
                    rates,
                  );
                  return (
                    <td key={program.id} className="p-3.5 border-l border-[#DEE4ED]">
                      <span className="font-mono font-semibold text-[#244FD1] tabular-nums">
                        {formatMoney((t?.amount ?? 0) + (l?.amount ?? 0), targetCurr)}
                      </span>
                      <p className="text-[11px] text-[#4C5A70]">Tuition + living estimate</p>
                    </td>
                  );
                })}
              </tr>

              {/* Deadlines */}
              {(() => {
                const vals = selectedItems.map(({ program }) =>
                  computeDeadlineState(program.applicationDeadline, program.applicationStatus).formattedDate,
                );
                const diff = isRowDifferent(vals);
                return (
                  <tr className={diff ? "bg-[#F7F9FC]/75" : ""}>
                    <td className="p-3.5 font-medium text-[#4C5A70]">Application deadline</td>
                    {selectedItems.map(({ program }, i) => (
                      <td key={program.id} className="p-3.5 border-l border-[#DEE4ED]">
                        <span className="font-mono text-[#111827]">{vals[i]}</span>
                        <p className="mt-0.5 text-[11px] text-[#5D6B80]">{program.intakeTerms.join(", ")}</p>
                      </td>
                    ))}
                  </tr>
                );
              })()}

              {/* Academic & Eligibility */}
              <tr>
                <td className="p-3.5 font-medium text-[#4C5A70]">Entry GPA / threshold</td>
                {selectedItems.map(({ program }) => (
                  <td key={program.id} className="p-3.5 border-l border-[#DEE4ED] text-xs">
                    <span className="font-mono font-medium text-[#111827]">
                      {program.minGpa4Scale !== null
                        ? `~${program.minGpa4Scale.toFixed(2)} / 4.0`
                        : "Not published (Holistic)"}
                    </span>
                    <p className="mt-1 text-[11px] text-[#4C5A70]">
                      {program.academicRequirementSummary}
                    </p>
                  </td>
                ))}
              </tr>

              {userProfile ? (
                <tr>
                  <td className="p-3.5 font-medium text-[#4C5A70]">Your eligibility status</td>
                  {selectedItems.map(({ program }) => {
                    const assess = assessEligibility(userProfile, program);
                    return (
                      <td key={program.id} className="p-3.5 border-l border-[#DEE4ED]">
                        <EligibilityBadge status={assess.status} />
                      </td>
                    );
                  })}
                </tr>
              ) : null}

              {/* Language */}
              <tr>
                <td className="p-3.5 font-medium text-[#4C5A70]">Language cutoffs</td>
                {selectedItems.map(({ program }) => (
                  <td key={program.id} className="p-3.5 border-l border-[#DEE4ED] text-xs">
                    <span className="font-mono text-[#111827]">
                      {program.ieltsMin ? `IELTS ${program.ieltsMin}` : "IELTS N/P"}
                      {" · "}
                      {program.toeflMin ? `TOEFL ${program.toeflMin}` : "TOEFL N/P"}
                    </span>
                    <p className="mt-1 text-[11px] text-[#5D6B80]">{program.languagePolicyNotes}</p>
                  </td>
                ))}
              </tr>

              {/* Standardized tests */}
              {(() => {
                const vals = selectedItems.map(({ program }) => program.grePolicy);
                const diff = isRowDifferent(vals);
                return (
                  <tr className={diff ? "bg-[#F7F9FC]/75" : ""}>
                    <td className="p-3.5 font-medium text-[#4C5A70]">GRE / GMAT</td>
                    {selectedItems.map(({ program }) => (
                      <td key={program.id} className="p-3.5 border-l border-[#DEE4ED] text-xs">
                        <span className="font-medium capitalize text-[#111827]">
                          {program.grePolicy.replace("_", " ")}
                        </span>
                        <p className="mt-1 text-[11px] text-[#5D6B80]">{program.greNotes}</p>
                      </td>
                    ))}
                  </tr>
                );
              })()}

              {/* Scholarships */}
              <tr>
                <td className="p-3.5 font-medium text-[#4C5A70]">Funding opportunities</td>
                {selectedItems.map(({ program }) => {
                  const list = program.scholarshipIds
                    .map((id) => scholarshipMap.get(id))
                    .filter((s): s is ScholarshipRecord => Boolean(s));
                  return (
                    <td key={program.id} className="p-3.5 border-l border-[#DEE4ED] text-xs">
                      {list.length === 0 ? (
                        <span className="text-[#5D6B80]">Check departmental fellowships</span>
                      ) : (
                        <ul className="space-y-1">
                          {list.map((s) => (
                            <li key={s.id} className="text-[#244FD1] font-medium">
                              {s.name}
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>
                  );
                })}
              </tr>

              {/* Official Ranking Reference */}
              <tr>
                <td className="p-3.5 font-medium text-[#4C5A70]">Ranking reference</td>
                {selectedItems.map(({ university }) => (
                  <td key={university.id} className="p-3.5 border-l border-[#DEE4ED] text-xs text-[#4C5A70]">
                    {university.rankingSummary ?? "Not published"}
                  </td>
                ))}
              </tr>

              {/* Official Verification */}
              <tr>
                <td className="p-3.5 font-medium text-[#4C5A70]">Official source</td>
                {selectedItems.map(({ program }) => (
                  <td key={program.id} className="p-3.5 border-l border-[#DEE4ED] text-xs">
                    <a
                      href={program.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[#244FD1] hover:underline"
                    >
                      {program.sourceOrganization}
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </a>
                    <p className="mt-0.5 font-mono text-[10px] text-[#5D6B80]">
                      Verified {program.lastVerifiedDate}
                    </p>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
          </div>
        </div>
      )}

      {/* Recharts Cost Comparison Chart */}
      {selectedItems.length >= 2 ? (
        <Card className="p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-[#111827]">
                Annual Tuition vs. Estimated Living Outlay ({chartCurrency})
              </h3>
              <p className="text-xs text-[#4C5A70]">
                Visualizes first-year tuition alongside estimated annual living costs in {chartCurrency}.
              </p>
            </div>
            <span className="font-mono text-[11px] text-[#5D6B80]">
              FX date: {rates[chartCurrency].rateDate}
            </span>
          </div>

          <ComparisonCostChart data={chartData} currency={chartCurrency} />
        </Card>
      ) : null}
    </div>
  );
}
