"use client";

import React, { useMemo, useState } from "react";
import { ArrowUpRight, ChevronDown, ChevronUp, Search } from "lucide-react";
import { Badge, VerificationBadge } from "@/components/ui/Badge";
import { Card, EmptyState } from "@/components/ui/Card";
import { NativeSelect } from "@/components/ui/Input";
import type { CountryRecord, ScholarshipRecord } from "@/types/domain";
import { cn } from "@/lib/utils/cn";

export function ScholarshipsCatalog({
  scholarships,
  countries,
}: {
  scholarships: ScholarshipRecord[];
  countries: CountryRecord[];
}) {
  const [q, setQ] = useState("");
  const [country, setCountry] = useState("all");
  const [coverage, setCoverage] = useState("all");
  const [degree, setDegree] = useState("all");
  const [expandedId, setExpandedId] = useState<string | null>(scholarships[0]?.id ?? null);

  const countryNameMap = useMemo(
    () => new Map(countries.map((c) => [c.slug, c.name])),
    [countries],
  );

  const counts = useMemo(() => {
    let fully = 0;
    let partial = 0;
    let tuitionOnly = 0;
    for (const s of scholarships) {
      if (s.fundingCoverage === "fully_funded") fully++;
      else if (s.fundingCoverage === "partially_funded") partial++;
      else tuitionOnly++;
    }
    return { fully, partial, tuitionOnly };
  }, [scholarships]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return scholarships.filter((s) => {
      if (country !== "all" && s.countrySlug !== country) return false;
      if (coverage !== "all" && s.fundingCoverage !== coverage) return false;
      if (degree !== "all" && !s.degreeLevels.includes(degree as "bachelor" | "master" | "phd")) {
        return false;
      }
      if (query) {
        const text = `${s.name} ${s.provider} ${s.amountSummary} ${s.eligibilitySummary}`.toLowerCase();
        if (!text.includes(query)) return false;
      }
      return true;
    });
  }, [scholarships, q, country, coverage, degree]);

  return (
    <div className="space-y-6">
      {/* Header + Compact Funding Breakdown */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-hairline pb-5">
        <div>
          <p className="text-xs font-semibold tracking-normal text-ink-secondary">
            Verified Funding Ledger · {scholarships.length} Awards
          </p>
          <h2 className="mt-1 font-serif text-3xl sm:text-4xl text-ink">
            Scholarships & fellowships
          </h2>
          <p className="mt-1 text-sm text-ink-secondary">
            Distinguish fully funded awards, partial stipends, and tuition waivers across {countries.length} destinations.
          </p>
        </div>

        <div className="flex flex-wrap gap-3 text-xs">
          <div className="rounded-md border border-[#C3DFD0] bg-[#E8F2ED] px-3 py-2 text-[#1D5C43]">
            <span className="font-mono font-semibold tabular-nums">{counts.fully}</span> Fully funded
          </div>
          <div className="rounded-md border border-[#D6DBDF] bg-[#F2F4F5] px-3 py-2 text-ink-secondary">
            <span className="font-mono font-semibold tabular-nums">{counts.partial}</span> Partially funded
          </div>
          <div className="rounded-md border border-hairline bg-white px-3 py-2 text-ink-secondary">
            <span className="font-mono font-semibold tabular-nums">{counts.tuitionOnly}</span> Tuition-only
          </div>
        </div>
      </div>

      <Card className="p-4 grid gap-3 md:grid-cols-12">
        <div className="md:col-span-5 relative flex items-center">
          <Search
            className="h-4 w-4 text-ink-muted absolute left-3 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search scholarships"
            placeholder="Search scholarship name, provider, stipend..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="h-10 w-full rounded-md border border-hairline-strong bg-white pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted"
          />
        </div>
        <div className="md:col-span-3">
          <NativeSelect
            aria-label="Filter by country"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
          >
            <option value="all">All countries</option>
            {countries.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="md:col-span-2">
          <NativeSelect
            aria-label="Filter by funding coverage"
            value={coverage}
            onChange={(e) => setCoverage(e.target.value)}
          >
            <option value="all">All coverage</option>
            <option value="fully_funded">Fully funded</option>
            <option value="partially_funded">Partially funded</option>
            <option value="tuition_only">Tuition-only</option>
          </NativeSelect>
        </div>
        <div className="md:col-span-2">
          <NativeSelect
            aria-label="Filter by degree level"
            value={degree}
            onChange={(e) => setDegree(e.target.value)}
          >
            <option value="all">All degrees</option>
            <option value="bachelor">Bachelor&apos;s</option>
            <option value="master">Master&apos;s</option>
            <option value="phd">Doctoral</option>
          </NativeSelect>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          title="No scholarships match your filter"
          description="Broaden your funding coverage or degree selection to explore other verified awards."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-xs sm:text-sm">
              <thead className="border-b border-hairline bg-subtle/75 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                <tr>
                  <th className="px-4 py-3">Award & Provider</th>
                  <th className="px-4 py-3">Destination</th>
                  <th className="px-4 py-3">Coverage</th>
                  <th className="px-4 py-3">Deadline</th>
                  <th className="px-4 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {filtered.map((sch) => {
                  const isOpen = expandedId === sch.id;
                  return (
                    <React.Fragment key={sch.id}>
                      <tr
                        className={cn(
                          "transition-colors",
                          isOpen ? "bg-workspace" : "hover:bg-workspace/60",
                        )}
                      >
                        <td className="px-4 py-3.5 max-w-md">
                          <p className="font-semibold text-ink">{sch.name}</p>
                          <p className="text-xs text-ink-secondary mt-0.5">{sch.provider}</p>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-ink-secondary">
                          {countryNameMap.get(sch.countrySlug) ?? sch.countrySlug}
                          <span className="block text-[11px] text-ink-muted uppercase">
                            {sch.degreeLevels.join(" · ")}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <Badge
                            tone={
                              sch.fundingCoverage === "fully_funded"
                                ? "verified"
                                : sch.fundingCoverage === "partially_funded"
                                  ? "gold"
                                  : "neutral"
                            }
                          >
                            {sch.fundingCoverage.replaceAll("_", " ")}
                          </Badge>
                        </td>
                        <td className="px-4 py-3.5 text-xs font-mono text-ink tabular-nums">
                          {sch.deadline ?? "Check cycle"}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <button
                            type="button"
                            aria-expanded={isOpen}
                            onClick={() => setExpandedId(isOpen ? null : sch.id)}
                            className="inline-flex items-center gap-1 rounded border border-hairline bg-white px-2.5 py-1 text-xs font-medium text-accent hover:border-accent"
                          >
                            {isOpen ? "Hide" : "Inspect"}
                            {isOpen ? (
                              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                          </button>
                        </td>
                      </tr>

                      {isOpen ? (
                        <tr className="bg-workspace/75">
                          <td colSpan={5} className="px-5 py-4 border-t border-hairline/70">
                            <div className="grid gap-4 md:grid-cols-3 text-xs leading-relaxed">
                              <div className="space-y-1">
                                <p className="font-semibold text-ink">Financial Coverage</p>
                                <p className="text-ink-secondary">{sch.amountSummary}</p>
                              </div>
                              <div className="space-y-1">
                                <p className="font-semibold text-ink">Eligibility Scope</p>
                                <p className="text-ink-secondary">{sch.eligibilitySummary}</p>
                              </div>
                              <div className="space-y-1">
                                <p className="font-semibold text-ink">Application Process</p>
                                <p className="text-ink-secondary">{sch.applicationInstructions}</p>
                              </div>
                            </div>
                            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-3 text-xs">
                              <div className="flex flex-wrap items-center gap-3 text-ink-muted">
                                <VerificationBadge status={sch.verificationStatus} />
                                <span>{sch.deadlineNotes}</span>
                                <span className="font-mono">Verified {sch.lastVerifiedDate}</span>
                              </div>
                              <a
                                href={sch.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-medium text-accent hover:underline"
                              >
                                Official award portal
                                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                              </a>
                            </div>
                          </td>
                        </tr>
                      ) : null}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
