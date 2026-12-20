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
    <section className="border-b border-[#DEE4ED] bg-[#FFFFFF]">
      <div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 lg:px-12 lg:py-20">
        <Reveal>
          <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#3555A8]">
                Side-by-Side Comparison Matrix
              </p>
              <h2 className="mt-2 font-serif text-3xl text-[#111827] sm:text-4xl">
                Compare universities without currency confusion
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-[#46546A]">
                Toggle reference currencies below — including USD, EUR, GBP, CHF, and INR. Exchange
                rates state explicit snapshot dates and never conflate differing grading scales.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="landing-currency-select" className="text-xs font-medium text-[#46546A]">
                Currency:
              </label>
              <select
                id="landing-currency-select"
                value={compareCurrency}
                onChange={(e) => setCompareCurrency(e.target.value as "ORIGINAL" | CurrencyCode)}
                className="h-9 rounded-md border border-[#C9D2E0] bg-[#F7F9FC] px-3 text-xs font-medium text-[#111827]"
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
              <thead className="border-b border-[#DEE4ED] bg-[#F7F9FC]">
                <tr>
                  <th className="w-48 px-5 py-4 text-xs font-semibold uppercase tracking-wider text-[#5D6B80]">
                    Metric
                  </th>
                  {comparisonSample.map((item) => (
                    <th key={item.id} className="px-5 py-4 align-top">
                      <Link
                        href={`/universities/${item.universitySlug}`}
                        className="text-base font-semibold text-[#111827] hover:text-[#244FD1]"
                      >
                        {item.universityShortName}
                      </Link>
                      <Link
                        href={`/programs/${item.slug}`}
                        className="mt-0.5 block text-xs font-normal text-[#46546A] hover:text-[#244FD1] hover:underline"
                      >
                        {item.name}
                      </Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DEE4ED]">
                <tr>
                  <td className="px-5 py-3.5 text-xs font-medium text-[#5D6B80]">Tuition Fee</td>
                  {comparisonSample.map((item) => (
                    <td
                      key={item.id}
                      className="px-5 py-3.5 font-semibold text-[#111827] tabular-nums"
                    >
                      {formatSampleTuition(item)}
                      <span className="block text-[11px] font-normal text-[#5D6B80]">
                        {item.feeCategory}
                      </span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-5 py-3.5 text-xs font-medium text-[#5D6B80]">Study Format</td>
                  {comparisonSample.map((item) => (
                    <td key={item.id} className="px-5 py-3.5 capitalize text-[#46546A]">
                      {item.studyFormat} · {item.durationMonths} months
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-5 py-3.5 text-xs font-medium text-[#5D6B80]">Language Floor</td>
                  {comparisonSample.map((item) => (
                    <td key={item.id} className="px-5 py-3.5 text-[#46546A] tabular-nums">
                      {item.ieltsMin ? `IELTS ${item.ieltsMin}` : "IELTS N/A"} ·{" "}
                      {item.toeflMin ? `TOEFL ${item.toeflMin}` : "TOEFL N/A"}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-5 py-3.5 text-xs font-medium text-[#5D6B80]">GRE Policy</td>
                  {comparisonSample.map((item) => (
                    <td key={item.id} className="px-5 py-3.5 capitalize text-[#46546A]">
                      {item.grePolicy.replaceAll("_", " ")}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-5 py-3.5 text-xs font-medium text-[#5D6B80]">
                    Published Deadline
                  </td>
                  {comparisonSample.map((item) => (
                    <td key={item.id} className="px-5 py-3.5 text-[#46546A] tabular-nums">
                      {item.applicationDeadline ?? "Check official window"}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DEE4ED] bg-[#F7F9FC] px-5 py-3 text-xs">
            <span className="text-[#5D6B80]">
              Reference rate date: {rates.USD.rateDate} ({rates.USD.sourceName}).
            </span>
            <div className="flex flex-wrap items-center gap-5">
              <Link
                href="/explore"
                className="inline-flex items-center gap-1.5 font-medium text-[#46546A] hover:text-[#244FD1] hover:underline"
              >
                <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
                Explore interactive map
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
              <Link
                href="/compare?programs=prog-eth-msc-cs,prog-cmu-ms-cs,prog-cambridge-mphil-acs"
                className="inline-flex items-center gap-1.5 font-semibold text-[#244FD1] hover:underline"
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
