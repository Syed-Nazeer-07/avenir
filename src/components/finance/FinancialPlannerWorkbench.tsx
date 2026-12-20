"use client";

import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { Save, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, Skeleton } from "@/components/ui/Card";
import { Input, NativeSelect, Textarea } from "@/components/ui/Input";
import { convertCurrency, formatMoney } from "@/lib/currency/converter";
import { calculateFinancialSummary } from "@/lib/finance/estimator";
import type { EnrichedProgram } from "@/lib/db/repositories/catalogue";
import type { CurrencyCode, ExchangeRateSnapshot, FinancialPlan } from "@/types/domain";

const FinancialCostChart = dynamic(() => import("@/components/finance/FinancialCostChart"), {
  ssr: false,
  loading: () => <Skeleton className="h-56 w-full rounded-md" />,
});

const SUPPORTED_CURRENCIES: CurrencyCode[] = [
  "USD",
  "INR",
  "EUR",
  "GBP",
  "CAD",
  "CHF",
  "AUD",
  "SGD",
  "SEK",
  "JPY",
];

export function FinancialPlannerWorkbench({
  initialPlans,
  programs,
  rates,
  budgetAmountUsd,
  initialProgramId,
}: {
  initialPlans: FinancialPlan[];
  programs: EnrichedProgram[];
  rates: Record<CurrencyCode, ExchangeRateSnapshot>;
  budgetAmountUsd: number | null;
  initialProgramId?: string;
}) {
  const programMap = useMemo(
    () => new Map(programs.map((p) => [p.program.id, p])),
    [programs],
  );

  const startingProgram =
    (initialProgramId ? programMap.get(initialProgramId) : undefined) ??
    (initialPlans[0]?.programId ? programMap.get(initialPlans[0].programId) : undefined) ??
    programs[0];

  const [plans, setPlans] = useState<FinancialPlan[]>(initialPlans);
  const [editingId, setEditingId] = useState<string | undefined>(
    initialProgramId ? undefined : initialPlans[0]?.id,
  );
  const [programId, setProgramId] = useState<string>(
    initialProgramId || initialPlans[0]?.programId || startingProgram?.program.id || "",
  );
  const [title, setTitle] = useState(
    initialProgramId && startingProgram
      ? `${startingProgram.university.shortName} ${startingProgram.program.name} — Budget`
      : initialPlans[0]?.title ?? "Year 1 Study-Abroad Budget",
  );
  const [currency, setCurrency] = useState<CurrencyCode>(
    initialProgramId && startingProgram
      ? startingProgram.program.currency
      : initialPlans[0]?.currency ?? startingProgram?.program.currency ?? "USD",
  );
  const [displayCurrency, setDisplayCurrency] = useState<"ORIGINAL" | CurrencyCode>("ORIGINAL");
  const [costHorizon, setCostHorizon] = useState<"annual" | "total_program">("total_program");
  const [tuitionConfirmed, setTuitionConfirmed] = useState<number>(
    initialProgramId && startingProgram
      ? startingProgram.program.tuitionAnnualAmount ?? 0
      : initialPlans[0]?.tuitionConfirmed ?? startingProgram?.program.tuitionAnnualAmount ?? 0,
  );
  const [tuitionIsConfirmed, setTuitionIsConfirmed] = useState<boolean>(
    initialProgramId && startingProgram
      ? startingProgram.program.tuitionAnnualAmount !== null
      : initialPlans[0]?.tuitionIsConfirmed ?? true,
  );
  const [programDurationMonths, setProgramDurationMonths] = useState<number>(
    initialProgramId && startingProgram
      ? startingProgram.program.durationMonths
      : initialPlans[0]?.programDurationMonths ?? startingProgram?.program.durationMonths ?? 24,
  );
  const [accommodationEst, setAccommodationEst] = useState<number>(
    initialPlans[0]?.accommodationEst ?? 12000,
  );
  const [foodEst, setFoodEst] = useState<number>(initialPlans[0]?.foodEst ?? 4800);
  const [transportEst, setTransportEst] = useState<number>(initialPlans[0]?.transportEst ?? 1100);
  const [insuranceEst, setInsuranceEst] = useState<number>(initialPlans[0]?.insuranceEst ?? 1400);
  const [visaEst, setVisaEst] = useState<number>(initialPlans[0]?.visaEst ?? 450);
  const [travelEst, setTravelEst] = useState<number>(initialPlans[0]?.travelEst ?? 1400);
  const [otherEst, setOtherEst] = useState<number>(initialPlans[0]?.otherEst ?? 1200);
  const [scholarshipOffset, setScholarshipOffset] = useState<number>(
    initialPlans[0]?.scholarshipOffset ?? 0,
  );
  const [notes, setNotes] = useState<string>(initialPlans[0]?.notes ?? "");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  function loadProgramDefaults(nextProgId: string) {
    setProgramId(nextProgId);
    const enriched = programMap.get(nextProgId);
    if (!enriched) return;
    setEditingId(undefined);
    setTitle(`${enriched.university.shortName} ${enriched.program.name} — Budget`);
    setCurrency(enriched.program.currency);
    setProgramDurationMonths(enriched.program.durationMonths);
    setTuitionConfirmed(enriched.program.tuitionAnnualAmount ?? 0);
    setTuitionIsConfirmed(enriched.program.tuitionAnnualAmount !== null);
    const living = enriched.university.estimatedLivingAnnual ?? 18000;
    setAccommodationEst(Math.round(living * 0.52));
    setFoodEst(Math.round(living * 0.24));
    setTransportEst(Math.round(living * 0.08));
    setInsuranceEst(Math.round(living * 0.08));
    setVisaEst(450);
    setTravelEst(1400);
    setOtherEst(Math.round(living * 0.08));
    setScholarshipOffset(0);
    setNotes(
      `Tuition reflects ${enriched.program.feeCategory}. Recurring living & tuition span ${enriched.program.durationMonths} months; visa and initial travel are one-time estimates.`,
    );
  }

  function loadSavedPlan(plan: FinancialPlan) {
    setEditingId(plan.id);
    setProgramId(plan.programId ?? "");
    setTitle(plan.title);
    setCurrency(plan.currency);
    setProgramDurationMonths(plan.programDurationMonths || 12);
    setTuitionConfirmed(plan.tuitionConfirmed);
    setTuitionIsConfirmed(plan.tuitionIsConfirmed);
    setAccommodationEst(plan.accommodationEst);
    setFoodEst(plan.foodEst);
    setTransportEst(plan.transportEst);
    setInsuranceEst(plan.insuranceEst);
    setVisaEst(plan.visaEst);
    setTravelEst(plan.travelEst);
    setOtherEst(plan.otherEst);
    setScholarshipOffset(plan.scholarshipOffset);
    setNotes(plan.notes);
    setFeedback(null);
  }

  const summary = useMemo(
    () =>
      calculateFinancialSummary(
        {
          currency,
          tuitionConfirmed,
          tuitionIsConfirmed,
          programDurationMonths,
          accommodationEst,
          foodEst,
          transportEst,
          insuranceEst,
          visaEst,
          travelEst,
          otherEst,
          scholarshipOffset,
        },
        budgetAmountUsd,
        rates,
      ),
    [
      currency,
      tuitionConfirmed,
      tuitionIsConfirmed,
      programDurationMonths,
      accommodationEst,
      foodEst,
      transportEst,
      insuranceEst,
      visaEst,
      travelEst,
      otherEst,
      scholarshipOffset,
      budgetAmountUsd,
      rates,
    ],
  );

  const outputCurrency: CurrencyCode =
    displayCurrency === "ORIGINAL" ? currency : displayCurrency;

  function formatInOutput(amountNative: number): string {
    if (outputCurrency === currency) {
      return formatMoney(amountNative, currency);
    }
    const conv = convertCurrency(amountNative, currency, outputCurrency, rates);
    return conv ? formatMoney(conv.amount, outputCurrency) : formatMoney(amountNative, currency);
  }

  const chartData = summary.lineItems
    .filter((item) => item.category !== "offset")
    .map((item) => {
      const val = costHorizon === "total_program" ? item.totalProgramAmount : item.amount;
      const converted =
        outputCurrency === currency
          ? val
          : (convertCurrency(val, currency, outputCurrency, rates)?.amount ?? val);
      return {
        name: item.label.replace(" (Published / Confirmed)", "").replace(" (Estimated)", ""),
        Amount: converted,
      };
    });

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/financial-plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingId,
          programId: programId || null,
          title,
          currency,
          tuitionConfirmed,
          tuitionIsConfirmed,
          programDurationMonths,
          accommodationEst,
          foodEst,
          transportEst,
          insuranceEst,
          visaEst,
          travelEst,
          otherEst,
          scholarshipOffset,
          notes,
        }),
      });
      const data = await res.json();
      if (res.ok && data.item) {
        setEditingId(data.item.id);
        setPlans((prev) => {
          const exists = prev.some((p) => p.id === data.item.id);
          return exists
            ? prev.map((p) => (p.id === data.item.id ? data.item : p))
            : [data.item, ...prev];
        });
        setFeedback("Budget scenario saved.");
      } else {
        setFeedback(data.error ?? "Unable to save financial plan.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(planId: string) {
    const res = await fetch(`/api/financial-plans/${planId}`, { method: "DELETE" });
    if (res.ok) {
      setPlans((prev) => prev.filter((p) => p.id !== planId));
      if (editingId === planId) setEditingId(undefined);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#E2E2DF] pb-5">
        <div>
          <h2 className="font-serif text-3xl text-[#191919]">Study-Abroad Cost Estimator</h2>
          <p className="text-sm text-[#505050]">
            Separate confirmed university tuition from living, visa, travel, and insurance estimates across the full degree duration.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <NativeSelect
            aria-label="Initialize from verified program"
            value={programId}
            onChange={(e) => loadProgramDefaults(e.target.value)}
            className="h-9 max-w-xs text-xs"
          >
            {programs.map(({ program, university }) => (
              <option key={program.id} value={program.id}>
                {university.shortName} — {program.name}
              </option>
            ))}
          </NativeSelect>

          <NativeSelect
            aria-label="Cost display currency"
            value={displayCurrency}
            onChange={(e) => setDisplayCurrency(e.target.value as "ORIGINAL" | CurrencyCode)}
            className="h-9 w-40 text-xs"
          >
            <option value="ORIGINAL">Original ({currency})</option>
            <option value="USD">Convert to USD</option>
            <option value="INR">Convert to INR (₹)</option>
            <option value="EUR">Convert to EUR</option>
            <option value="GBP">Convert to GBP</option>
            <option value="CAD">Convert to CAD</option>
            <option value="CHF">Convert to CHF</option>
            <option value="AUD">Convert to AUD</option>
            <option value="SGD">Convert to SGD</option>
          </NativeSelect>
        </div>
      </div>

      {/* Saved Scenarios Strip */}
      {plans.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[#626262]">Saved scenarios:</span>
          {plans.map((p) => (
            <div
              key={p.id}
              className={`inline-flex items-center gap-1 rounded-full border pl-3 pr-1.5 py-1 text-xs ${
                editingId === p.id
                  ? "border-[#242424] bg-[#EBEBE8] text-[#242424]"
                  : "border-[#E2E2DF] bg-[#FFFFFF] text-[#505050]"
              }`}
            >
              <button
                type="button"
                onClick={() => loadSavedPlan(p)}
                className="font-medium hover:underline"
              >
                {p.title}
              </button>
              <button
                type="button"
                aria-label={`Delete plan ${p.title}`}
                onClick={() => handleDelete(p.id)}
                className="p-0.5 text-[#626262] hover:text-[#9E342D]"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Editable Ledger */}
        <form onSubmit={handleSave} className="lg:col-span-7 space-y-5">
          <Card className="p-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-4">
              <div className="sm:col-span-2">
                <Input
                  label="Scenario title"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <NativeSelect
                label="Institutional currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              >
                {SUPPORTED_CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </NativeSelect>
              <Input
                label="Duration (months)"
                type="number"
                min={6}
                max={84}
                value={programDurationMonths}
                onChange={(e) => setProgramDurationMonths(Math.max(6, Number(e.target.value) || 12))}
              />
            </div>

            <div className="rounded-md border border-[#E2E2DF] bg-[#F7F7F5] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#191919]">Annual Tuition</span>
                <label className="inline-flex items-center gap-2 text-xs text-[#505050]">
                  <input
                    type="checkbox"
                    checked={tuitionIsConfirmed}
                    onChange={(e) => setTuitionIsConfirmed(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[#242424]"
                  />
                  Mark tuition as confirmed official rate
                </label>
              </div>
              <Input
                type="number"
                value={tuitionConfirmed}
                onChange={(e) => setTuitionConfirmed(Number(e.target.value) || 0)}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Annual Accommodation (Est.)"
                type="number"
                value={accommodationEst}
                onChange={(e) => setAccommodationEst(Number(e.target.value) || 0)}
              />
              <Input
                label="Annual Food & Groceries (Est.)"
                type="number"
                value={foodEst}
                onChange={(e) => setFoodEst(Number(e.target.value) || 0)}
              />
              <Input
                label="Annual Local Transportation (Est.)"
                type="number"
                value={transportEst}
                onChange={(e) => setTransportEst(Number(e.target.value) || 0)}
              />
              <Input
                label="Annual Health Insurance (Est.)"
                type="number"
                value={insuranceEst}
                onChange={(e) => setInsuranceEst(Number(e.target.value) || 0)}
              />
              <Input
                label="Visa & Immigration Fees (Upfront Est.)"
                type="number"
                value={visaEst}
                onChange={(e) => setVisaEst(Number(e.target.value) || 0)}
              />
              <Input
                label="International Travel (Upfront Est.)"
                type="number"
                value={travelEst}
                onChange={(e) => setTravelEst(Number(e.target.value) || 0)}
              />
              <Input
                label="Annual Books & Contingency (Est.)"
                type="number"
                value={otherEst}
                onChange={(e) => setOtherEst(Number(e.target.value) || 0)}
              />
              <Input
                label="Annual Scholarship / Waiver Offset"
                type="number"
                value={scholarshipOffset}
                onChange={(e) => setScholarshipOffset(Number(e.target.value) || 0)}
              />
            </div>

            <Textarea
              label="Assumptions & Notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              {feedback ? (
                <span className="text-xs font-medium text-[#1D5C43]">{feedback}</span>
              ) : (
                <span className="text-xs text-[#626262]">
                  Estimates are indicative planning assumptions, never guaranteed charges.
                </span>
              )}
              <Button type="submit" loading={saving}>
                <Save className="h-4 w-4" aria-hidden="true" />
                Save budget scenario
              </Button>
            </div>
          </Card>
        </form>

        {/* Summary & Chart */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 lg:self-start space-y-5">
          <Card className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E2DF] pb-3">
              <div
                role="group"
                aria-label="Cost calculation horizon"
                className="inline-flex rounded-md border border-[#CDCDCA] bg-[#F7F7F5] p-0.5 text-xs"
              >
                <button
                  type="button"
                  aria-pressed={costHorizon === "annual"}
                  onClick={() => setCostHorizon("annual")}
                  className={`rounded px-2.5 py-1 font-medium transition-colors ${
                    costHorizon === "annual"
                      ? "bg-[#242424] text-[#F7F7F5]"
                      : "text-[#303030] hover:text-[#191919]"
                  }`}
                >
                  Year 1 Annual
                </button>
                <button
                  type="button"
                  aria-pressed={costHorizon === "total_program"}
                  onClick={() => setCostHorizon("total_program")}
                  className={`rounded px-2.5 py-1 font-medium transition-colors ${
                    costHorizon === "total_program"
                      ? "bg-[#242424] text-[#F7F7F5]"
                      : "text-[#505050]"
                  }`}
                >
                  Full {summary.programDurationMonths}m Program
                </button>
              </div>

              <Badge tone={tuitionIsConfirmed ? "verified" : "partial"}>
                {tuitionIsConfirmed ? "Confirmed tuition + estimates" : "All lines estimated"}
              </Badge>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-[#505050]">
                  Confirmed costs ({costHorizon === "total_program" ? `${summary.durationYears} yrs` : "Year 1"})
                </span>
                <span className="font-mono font-medium text-[#1D5C43] tabular-nums">
                  {formatInOutput(
                    costHorizon === "total_program"
                      ? summary.totalProgramConfirmed
                      : summary.confirmedTotal,
                  )}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#505050]">Estimated living, visa &amp; fees</span>
                <span className="font-mono font-medium text-[#191919] tabular-nums">
                  {formatInOutput(
                    costHorizon === "total_program"
                      ? summary.totalProgramEstimated
                      : summary.estimatedTotal,
                  )}
                </span>
              </div>
              {scholarshipOffset > 0 ? (
                <div className="flex justify-between text-[#1D5C43]">
                  <span>Scholarship offset</span>
                  <span className="font-mono tabular-nums">
                    −{formatInOutput(
                      costHorizon === "total_program"
                        ? Math.round(scholarshipOffset * summary.durationYears)
                        : scholarshipOffset,
                    )}
                  </span>
                </div>
              ) : null}

              <div className="flex justify-between border-t border-[#E2E2DF] pt-3">
                <span className="font-semibold text-[#191919]">
                  {costHorizon === "total_program"
                    ? `Net ${summary.programDurationMonths}-month total`
                    : "Net Year 1 total"}
                </span>
                <span className="font-mono text-xl font-semibold text-[#242424] tabular-nums">
                  {formatInOutput(
                    costHorizon === "total_program"
                      ? summary.totalProgramNet
                      : summary.netAfterScholarship,
                  )}
                </span>
              </div>

              <div className="flex flex-wrap justify-between gap-2 text-xs text-[#626262]">
                <span>FX snapshot ({rates[outputCurrency].rateDate})</span>
                <span className="font-mono">
                  USD{" "}
                  {formatMoney(
                    costHorizon === "total_program"
                      ? summary.totalProgramUsdEquivalentNet
                      : summary.usdEquivalentNet,
                    "USD",
                  )}{" "}
                  · INR{" "}
                  {formatMoney(
                    convertCurrency(
                      costHorizon === "total_program"
                        ? summary.totalProgramNet
                        : summary.netAfterScholarship,
                      currency,
                      "INR",
                      rates,
                    )?.amount ?? null,
                    "INR",
                  )}
                </span>
              </div>

              {summary.budgetDeltaUsd !== null ? (
                <div
                  className={`rounded-md border px-3 py-2 text-xs ${
                    summary.budgetDeltaUsd >= 0
                      ? "border-[#C3DFD0] bg-[#E8F2ED] text-[#1D5C43]"
                      : "border-[#EBCAC8] bg-[#F8E9E8] text-[#9E342D]"
                  }`}
                >
                  {summary.budgetDeltaUsd >= 0
                    ? `Year 1 estimate fits within your recorded annual budget (${formatMoney(budgetAmountUsd, "USD")}) by ~${formatMoney(summary.budgetDeltaUsd, "USD")}.`
                    : `Year 1 estimate exceeds your recorded annual budget (${formatMoney(budgetAmountUsd, "USD")}) by ~${formatMoney(Math.abs(summary.budgetDeltaUsd), "USD")}.`}
                </div>
              ) : null}
            </div>
          </Card>

          <Card className="p-5 space-y-3">
            <h3 className="text-sm font-semibold text-[#191919]">
              Expense Breakdown ({outputCurrency} ·{" "}
              {costHorizon === "total_program" ? `${summary.programDurationMonths}m` : "Annual"})
            </h3>
            <FinancialCostChart data={chartData} currency={outputCurrency} />
          </Card>
        </div>
      </div>

      {/* Alternative Budget Scenarios Comparison Table */}
      {plans.length >= 2 ? (
        <Card className="p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-[#191919]">
                Compare Alternative Budget Scenarios
              </h3>
              <p className="text-xs text-[#505050]">
                Side-by-side comparison across your saved budgets converted using dated reference rates ({rates[outputCurrency].rateDate}).
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#E2E2DF] bg-[#F7F7F5] text-[11px] uppercase tracking-wider text-[#626262]">
                  <th className="py-2.5 px-3">Scenario</th>
                  <th className="py-2.5 px-3">Duration</th>
                  <th className="py-2.5 px-3">Native Net (Yr 1)</th>
                  <th className="py-2.5 px-3">Total Program Net (USD)</th>
                  <th className="py-2.5 px-3">Total Program Net (INR)</th>
                  <th className="py-2.5 px-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E2DF]">
                {plans.map((p) => {
                  const s = calculateFinancialSummary(p, budgetAmountUsd, rates);
                  const totalInr = convertCurrency(s.totalProgramNet, p.currency, "INR", rates)?.amount ?? null;
                  return (
                    <tr key={p.id}>
                      <td className="py-2.5 px-3 font-semibold text-[#191919]">{p.title}</td>
                      <td className="py-2.5 px-3 font-mono text-[#505050]">
                        {s.programDurationMonths}m
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[#191919]">
                        {formatMoney(s.netAfterScholarship, p.currency)}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[#242424] font-semibold">
                        {formatMoney(s.totalProgramUsdEquivalentNet, "USD")}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[#191919]">
                        {formatMoney(totalInr, "INR")}
                      </td>
                      <td className="py-2.5 px-3">
                        <button
                          type="button"
                          onClick={() => loadSavedPlan(p)}
                          className="font-medium text-[#242424] hover:underline"
                        >
                          Load
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}
    </div>
  );
}
