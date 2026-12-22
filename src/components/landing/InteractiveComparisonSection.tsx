"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, GitCompare, Map as MapIcon } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { Card } from "@/components/ui/Card";
import type { LandingProgramRow } from "@/components/landing/landing-types";
import { convertCurrency, formatMoney } from "@/lib/currency/converter";
import type { CurrencyCode, ExchangeRateSnapshot } from "@/types/domain";

export function InteractiveComparisonSection({
  comparisonSample,
  rates,
}: {
  comparisonSample: LandingProgramRow[];
  rates: Record<CurrencyCode, ExchangeRateSnapshot>;
}) {
  const [compareCurrency, setCompareCurrency] = useState<"ORIGINAL" | CurrencyCode>("USD");

  function formatSampleTuition(item: LandingProgramRow): string {
    const { tuitionAnnualAmount, currency } = item;
    if (tuitionAnnualAmount === null) return "Variable / See source";
    if (compareCurrency === "ORIGINAL" || compareCurrency === currency) {
      return `${formatMoney(tuitionAnnualAmount, currency)}/yr`;
    }
    const conv = convertCurrency(tuitionAnnualAmount, currency, compareCurrency, rates);
    return conv ? `${formatMoney(conv.amount, compareCurrency)}/yr` : "Rate unavailable";
  }
  return (
    <section className="border-b border-hairline bg-white">
      <div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 lg:px-12 lg:py-20">
        <Reveal>
          <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <h2 className="mt-2 font-serif text-3xl text-ink sm:text-4xl">
                Compare programs side by side
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-ink-secondary">
                Toggle reference currencies below — including USD, EUR, GBP, CHF, and INR. Exchange
                rates state explicit snapshot dates and never conflate differing grading scales.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="landing-currency-select" className="text-xs font-medium text-ink-secondary">
                Currency:
              </label>
              <select
                id="landing-currency-select"
                value={compareCurrency}
                onChange={(e) => setCompareCurrency(e.target.value as "ORIGINAL" | CurrencyCode)}
                className="h-9 rounded-md border border-hairline-strong bg-workspace px-3 text-xs font-medium text-ink"
              >
                <option value="ORIGINAL">Original currency</option>
                <option value="USD">USD (Snapshot {rates.USD.rateDate})</option>
                <option value="INR">INR (Snapshot {rates.INR.rateDate})</option>
                <option value="GBP">GBP (Snapshot {rates.GBP.rateDate})</option>
                <option value="EUR">EUR (Snapshot {rates.EUR.rateDate})</option>
                <option value="CHF">CHF (Snapshot {rates.CHF.rateDate})</option>
                <option value="CAD">CAD (Snapshot {rates.CAD.rateDate})</option>
                <option value="AUD">AUD (Snapshot {rates.AUD.rateDate})</option>
                <option value="SGD">SGD (Snapshot {rates.SGD.rateDate})</option>
                <option value="SEK">SEK (Snapshot {rates.SEK.rateDate})</option>
                <option value="JPY">JPY (Snapshot {rates.JPY.rateDate})</option>
              </select>
            </div>
          </div>
        </Reveal>

        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] text-left text-sm">
              <thead className="border-b border-hairline bg-workspace">
                <tr>
                  <th className="w-48 px-5 py-4 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Metric
                  </th>
                  {comparisonSample.map((item) => (
                    <th key={item.id} className="px-5 py-4 align-top">
                      <Link
                        href={`/universities/${item.universitySlug}`}
                        className="text-base font-semibold text-ink hover:text-brand"
                      >
                        {item.universityShortName}
                      </Link>
                      <Link
                        href={`/programs/${item.slug}`}
                        className="mt-0.5 block text-xs font-normal text-ink-secondary hover:text-brand hover:underline"
                      >
                        {item.name}
                      </Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                <tr>
                  <td className="px-5 py-3.5 text-xs font-medium text-ink-muted">Tuition Fee</td>
                  {comparisonSample.map((item) => (
                    <td
                      key={item.id}
                      className="px-5 py-3.5 font-semibold text-ink tabular-nums"
                    >
                      {formatSampleTuition(item)}
                      <span className="block text-[11px] font-normal text-ink-muted">
                        {item.feeCategory}
                      </span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-5 py-3.5 text-xs font-medium text-ink-muted">Study Format</td>
                  {comparisonSample.map((item) => (
                    <td key={item.id} className="px-5 py-3.5 capitalize text-ink-secondary">
                      {item.studyFormat} · {item.durationMonths} months
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-5 py-3.5 text-xs font-medium text-ink-muted">Language Floor</td>
                  {comparisonSample.map((item) => (
                    <td key={item.id} className="px-5 py-3.5 text-ink-secondary tabular-nums">
                      {item.ieltsMin ? `IELTS ${item.ieltsMin}` : "IELTS N/A"} ·{" "}
                      {item.toeflMin ? `TOEFL ${item.toeflMin}` : "TOEFL N/A"}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-5 py-3.5 text-xs font-medium text-ink-muted">GRE Policy</td>
                  {comparisonSample.map((item) => (
                    <td key={item.id} className="px-5 py-3.5 capitalize text-ink-secondary">
                      {item.grePolicy.replaceAll("_", " ")}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-5 py-3.5 text-xs font-medium text-ink-muted">
                    Published Deadline
                  </td>
                  {comparisonSample.map((item) => (
                    <td key={item.id} className="px-5 py-3.5 text-ink-secondary tabular-nums">
                      {item.applicationDeadline ?? "Check official window"}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline bg-workspace px-5 py-3 text-xs">
            <span className="text-ink-muted">
              Reference rate date: {rates.USD.rateDate} ({rates.USD.sourceName}).
            </span>
            <div className="flex flex-wrap items-center gap-5">
              <Link
                href="/explore"
                className="inline-flex items-center gap-1.5 font-medium text-ink-secondary hover:text-brand hover:underline"
              >
                <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
                Explore interactive map
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
              <Link
                href="/compare?programs=prog-eth-msc-cs,prog-cmu-ms-cs,prog-cambridge-mphil-acs"
                className="inline-flex items-center gap-1.5 font-semibold text-brand hover:underline"
              >
                <GitCompare className="h-3.5 w-3.5" aria-hidden="true" />
                Open interactive 4-program comparison
              </Link>
            </div>
          </div>
        </Card>
      </div>
    </section>
  );
}
