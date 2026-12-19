"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, GitCompare, Map as MapIcon } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { Card } from "@/components/ui/Card";
import type { CurrencyCode, ExchangeRateSnapshot } from "@/types/domain";
import type { EnrichedProgram } from "@/lib/db/repositories/catalogue";

export function InteractiveComparisonSection({
  comparisonSample,
  compareCurrency,
  onCurrencyChange,
  formatSampleTuition,
  rates,
}: {
  comparisonSample: EnrichedProgram[];
  compareCurrency: "ORIGINAL" | CurrencyCode;
  onCurrencyChange: (next: "ORIGINAL" | CurrencyCode) => void;
  formatSampleTuition: (item: EnrichedProgram) => string;
  rates: Record<CurrencyCode, ExchangeRateSnapshot>;
}) {
  return (
    <section className="border-b border-[#E2DFD7] bg-[#FFFFFF]">
      <div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 lg:px-12 lg:py-20">
        <Reveal>
          <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#705A34]">
                03 · Side-by-Side Comparison Matrix
              </p>
              <h2 className="mt-2 font-serif text-3xl text-[#171B19] sm:text-4xl">
                Compare universities without currency confusion
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-[#434B47]">
                Toggle reference currencies below — including USD, EUR, GBP, CHF, and INR. Exchange
                rates state explicit snapshot dates and never conflate differing grading scales.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="landing-currency-select" className="text-xs font-medium text-[#434B47]">
                Currency:
              </label>
              <select
                id="landing-currency-select"
                value={compareCurrency}
                onChange={(e) => onCurrencyChange(e.target.value as "ORIGINAL" | CurrencyCode)}
                className="h-9 rounded-md border border-[#CCC8BD] bg-[#F7F6F2] px-3 text-xs font-medium text-[#171B19]"
              >
                <option value="ORIGINAL">Original currency</option>
                <option value="USD">USD (Snapshot 2026-12-01)</option>
                <option value="INR">INR (Snapshot 2026-12-01)</option>
                <option value="GBP">GBP (Snapshot 2026-12-01)</option>
                <option value="EUR">EUR (Snapshot 2026-12-01)</option>
                <option value="CHF">CHF (Snapshot 2026-12-01)</option>
                <option value="CAD">CAD (Snapshot 2026-12-01)</option>
                <option value="AUD">AUD (Snapshot 2026-12-01)</option>
                <option value="SGD">SGD (Snapshot 2026-12-01)</option>
                <option value="SEK">SEK (Snapshot 2026-12-01)</option>
                <option value="JPY">JPY (Snapshot 2026-12-01)</option>
              </select>
            </div>
          </div>
        </Reveal>

        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] text-left text-sm">
              <thead className="border-b border-[#E2DFD7] bg-[#F7F6F2]">
                <tr>
                  <th className="w-48 px-5 py-4 text-xs font-semibold uppercase tracking-wider text-[#5B645F]">
                    Metric
                  </th>
                  {comparisonSample.map((item) => (
                    <th key={item.program.id} className="px-5 py-4 align-top">
                      <Link
                        href={`/universities/${item.university.slug}`}
                        className="text-base font-semibold text-[#171B19] hover:text-[#183D32]"
                      >
                        {item.university.shortName}
                      </Link>
                      <Link
                        href={`/programs/${item.program.slug}`}
                        className="mt-0.5 block text-xs font-normal text-[#434B47] hover:text-[#183D32] hover:underline"
                      >
                        {item.program.name}
                      </Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2DFD7]">
                <tr>
                  <td className="px-5 py-3.5 text-xs font-medium text-[#5B645F]">Tuition Fee</td>
                  {comparisonSample.map((item) => (
                    <td
                      key={item.program.id}
                      className="px-5 py-3.5 font-semibold text-[#171B19] tabular-nums"
                    >
                      {formatSampleTuition(item)}
                      <span className="block text-[11px] font-normal text-[#5B645F]">
                        {item.program.feeCategory}
                      </span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-5 py-3.5 text-xs font-medium text-[#5B645F]">Study Format</td>
                  {comparisonSample.map((item) => (
                    <td key={item.program.id} className="px-5 py-3.5 capitalize text-[#434B47]">
                      {item.program.studyFormat} · {item.program.durationMonths} months
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-5 py-3.5 text-xs font-medium text-[#5B645F]">Language Floor</td>
                  {comparisonSample.map((item) => (
                    <td key={item.program.id} className="px-5 py-3.5 text-[#434B47] tabular-nums">
                      {item.program.ieltsMin ? `IELTS ${item.program.ieltsMin}` : "IELTS N/A"} ·{" "}
                      {item.program.toeflMin ? `TOEFL ${item.program.toeflMin}` : "TOEFL N/A"}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-5 py-3.5 text-xs font-medium text-[#5B645F]">GRE Policy</td>
                  {comparisonSample.map((item) => (
                    <td key={item.program.id} className="px-5 py-3.5 capitalize text-[#434B47]">
                      {item.program.grePolicy.replaceAll("_", " ")}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-5 py-3.5 text-xs font-medium text-[#5B645F]">
                    Published Deadline
                  </td>
                  {comparisonSample.map((item) => (
                    <td key={item.program.id} className="px-5 py-3.5 text-[#434B47] tabular-nums">
                      {item.program.applicationDeadline ?? "Check official window"}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2DFD7] bg-[#F7F6F2] px-5 py-3 text-xs">
            <span className="text-[#5B645F]">
              Reference rate date: {rates.USD.rateDate} ({rates.USD.sourceName}).
            </span>
            <div className="flex flex-wrap items-center gap-5">
              <Link
                href="/explore"
                className="inline-flex items-center gap-1.5 font-medium text-[#434B47] hover:text-[#183D32] hover:underline"
              >
                <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
                Explore interactive map
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
              <Link
                href="/compare?programs=prog-eth-msc-cs,prog-cmu-ms-cs,prog-cambridge-mphil-acs"
                className="inline-flex items-center gap-1.5 font-semibold text-[#183D32] hover:underline"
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
