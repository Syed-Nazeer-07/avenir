"use client";

import React, { useCallback, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { CampusImage } from "@/components/ui/CampusImage";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Check,
  GitCompare,
  LayoutGrid,
  Map as MapIcon,
  MapPin,
  Search,
  Table2,
} from "lucide-react";
import { GeographicFallbackView } from "@/components/explore/GeographicFallbackView";
import type { ExploreMapPoint } from "@/components/explore/InteractiveUniversityMap";
import { Badge, VerificationBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input, NativeSelect } from "@/components/ui/Input";
import { convertCurrency, formatMoney } from "@/lib/currency/converter";
import type {
  CountryRecord,
  CurrencyCode,
  ExchangeRateSnapshot,
  UniversityRecord,
  ProgramRecord,
} from "@/types/domain";

type ExploreProgram = { program: Pick<ProgramRecord,
  "id" | "slug" | "universityId" | "name" | "degreeLevel" | "subject" | "specialization" | "tuitionAnnualAmount" | "currency"> };

const InteractiveUniversityMap = dynamic(
  () => import("@/components/explore/InteractiveUniversityMap"),
  {
    ssr: false,
    loading: () => <div className="h-[460px] w-full rounded-xl border border-hairline bg-white" aria-hidden="true" />,
  },
);

export function ExploreWorkbench({
  isAuthenticated,
  countries,
  universities,
  programs,
  subjects,
  rates,
  initialShortlistIds,
}: {
  isAuthenticated: boolean;
  countries: CountryRecord[];
  universities: UniversityRecord[];
  programs: ExploreProgram[];
  subjects: string[];
  rates: Record<CurrencyCode, ExchangeRateSnapshot>;
  initialShortlistIds: string[];
}) {
  const [viewMode, setViewMode] = useState<"map" | "grid" | "table">("map");
  const [mapEngine, setMapEngine] = useState<"leaflet" | "fallback">("leaflet");
  const [tileNotice, setTileNotice] = useState(false);

  const handleTileWarning = useCallback(() => {
    setTileNotice(true);
  }, []);

  const handleAutoFallback = useCallback(() => {
    setTileNotice(true);
    setMapEngine("fallback");
  }, []);

  const [query, setQuery] = useState("");
  const [countryFilter, setCountryFilter] = useState("all");
  const [degreeFilter, setDegreeFilter] = useState("all");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [maxBudgetUsd, setMaxBudgetUsd] = useState("");

  const [selectedUniId, setSelectedUniId] = useState<string>(
    universities[0]?.id ?? "",
  );
  const [shortlistIds, setShortlistIds] = useState<Set<string>>(
    () => new Set(initialShortlistIds),
  );
  const [savingProgId, setSavingProgId] = useState<string | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const countryMap = useMemo(
    () => new Map(countries.map((c) => [c.slug, c])),
    [countries],
  );

  const universityMap = useMemo(() => new Map(universities.map(u => [u.id, u])), [universities]);

  const filteredUniversityBundles = useMemo(() => {
    const qLower = query.trim().toLowerCase();
    const maxBudget = maxBudgetUsd.trim() ? Number(maxBudgetUsd) : null;

    const byUni = new Map<string, ExploreProgram[]>();
    for (const item of programs) {
      const university = universityMap.get(item.program.universityId);
      if (!university) continue;
      const country = countryMap.get(university.countrySlug);
      if (!country || (countryFilter !== "all" && country.slug !== countryFilter)) continue;
      if (degreeFilter !== "all" && item.program.degreeLevel !== degreeFilter) continue;
      if (subjectFilter !== "all" && item.program.subject !== subjectFilter) continue;

      if (maxBudget !== null && !Number.isNaN(maxBudget) && maxBudget >= 0) {
        if (item.program.tuitionAnnualAmount === null) continue;
        const usd = convertCurrency(
          item.program.tuitionAnnualAmount,
          item.program.currency,
          "USD",
          rates,
        );
        if (!usd || usd.amount > maxBudget) continue;
      }

      if (qLower) {
        const hay = `${university.name} ${university.shortName} ${university.city} ${country.name} ${item.program.name} ${item.program.specialization}`.toLowerCase();
        if (!hay.includes(qLower)) continue;
      }

      const arr = byUni.get(university.id) ?? [];
      arr.push(item);
      byUni.set(university.id, arr);
    }

    return universities
      .filter((u) => byUni.has(u.id))
      .map((u) => {
        const uniProgs = byUni.get(u.id) ?? [];
        const tuitionAmounts = uniProgs
          .map((p) => {
            if (p.program.tuitionAnnualAmount === null) return null;
            return {
              raw: p.program.tuitionAnnualAmount,
              currency: p.program.currency,
              usd:
                convertCurrency(
                  p.program.tuitionAnnualAmount,
                  p.program.currency,
                  "USD",
                  rates,
                )?.amount ?? Number.MAX_SAFE_INTEGER,
            };
          })
          .filter((x): x is NonNullable<typeof x> => x !== null)
          .sort((a, b) => a.usd - b.usd);

        const lowest = tuitionAmounts[0];
        return {
          university: u,
          country: countryMap.get(u.countrySlug)!,
          matchingPrograms: uniProgs,
          lowestTuitionLabel: lowest
            ? formatMoney(lowest.raw, lowest.currency)
            : "Varies / partial",
        };
      });
  }, [
    programs,
    universities,
    countryMap,
    universityMap,
    countryFilter,
    degreeFilter,
    subjectFilter,
    maxBudgetUsd,
    query,
    rates,
  ]);

  const mapPoints: ExploreMapPoint[] = useMemo(
    () =>
      filteredUniversityBundles.map((b) => ({
        university: b.university,
        countryName: b.country.name,
        matchingProgramsCount: b.matchingPrograms.length,
        lowestTuitionLabel: b.lowestTuitionLabel,
      })),
    [filteredUniversityBundles],
  );

  const selectedBundle =
    filteredUniversityBundles.find((b) => b.university.id === selectedUniId) ??
    filteredUniversityBundles[0] ??
    null;

  const router = useRouter();

  async function saveProgramToShortlist(programId: string) {
    if (!isAuthenticated) {
      router.push("/auth?next=/explore");
      return;
    }
    setSavingProgId(programId);
    try {
      const res = await fetch("/api/shortlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ programId, priority: "medium" }),
      });
      if (res.ok) {
        setShortlistIds((prev) => new Set(prev).add(programId));
      }
    } finally {
      setSavingProgId(null);
    }
  }

  function toggleCompare(programId: string) {
    setCompareIds((prev) => {
      if (prev.includes(programId)) return prev.filter((id) => id !== programId);
      if (prev.length >= 4) return prev;
      return [...prev, programId];
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#DDD8DF] pb-5">
        <div className="space-y-1.5">
          <h2 className="font-serif text-3xl sm:text-4xl text-[#1B1720]">Explore universities</h2>
          <p className="text-sm text-[#47414C] max-w-2xl">
            Select a university or a numbered group of nearby campuses. Scroll over the map to zoom.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label="Explore view mode"
            className="inline-flex rounded-md border border-[#C6C0C9] bg-[#FFFFFF] p-0.5"
          >
            {[
              { id: "map", label: "Map", icon: MapIcon },
              { id: "grid", label: "Grid", icon: LayoutGrid },
              { id: "table", label: "Table", icon: Table2 },
            ].map((mode) => {
              const Icon = mode.icon;
              return (
                <button
                  key={mode.id}
                  type="button"
                  aria-pressed={viewMode === mode.id}
                  onClick={() => setViewMode(mode.id as typeof viewMode)}
                  className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                    viewMode === mode.id
                      ? "bg-[#8A263F] text-[#F6F5F7]"
                      : "text-[#47414C] hover:text-[#1B1720]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {mode.label}
                </button>
              );
            })}
          </div>

          {compareIds.length >= 2 ? (
            <Link href={`/compare?programs=${compareIds.join(",")}`}>
              <Button size="sm">
                <GitCompare className="h-3.5 w-3.5" aria-hidden="true" />
                Compare ({compareIds.length})
              </Button>
            </Link>
          ) : null}
        </div>
      </div>

      {/* Filter Bar */}
      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-12 items-end">
          <div className="md:col-span-4 relative flex items-center">
            <Search
              className="h-4 w-4 text-[#56505A] absolute left-3 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Filter universities or cities on explore map"
              placeholder="City, campus, specialization..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-10 w-full rounded-md border border-[#C6C0C9] bg-[#FFFFFF] pl-9 pr-3 text-sm text-[#1B1720] placeholder:text-[#56505A] focus:border-[#8A263F]"
            />
          </div>

          <div className="md:col-span-2">
            <NativeSelect
              label="Country"
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
            >
              <option value="all">All {countries.length} countries</option>
              {countries.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </NativeSelect>
          </div>

          <div className="md:col-span-2">
            <NativeSelect
              label="Degree"
              value={degreeFilter}
              onChange={(e) => setDegreeFilter(e.target.value)}
            >
              <option value="all">All degrees</option>
              <option value="bachelor">Bachelor&apos;s</option>
              <option value="master">Master&apos;s</option>
              <option value="phd">Doctoral (PhD)</option>
            </NativeSelect>
          </div>

          <div className="md:col-span-2">
            <NativeSelect
              label="Discipline"
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
            >
              <option value="all">All disciplines</option>
              {subjects.map((subj) => (
                <option key={subj} value={subj}>
                  {subj}
                </option>
              ))}
            </NativeSelect>
          </div>

          <div className="md:col-span-2">
            <Input
              label="Max Budget (USD)"
              type="number"
              min={0}
              placeholder="e.g. 40000"
              value={maxBudgetUsd}
              onChange={(e) => setMaxBudgetUsd(e.target.value)}
            />
          </div>
        </div>
      </Card>

      {/* View Switcher Content */}
      {viewMode === "map" ? (
        <div className="grid gap-6 xl:grid-cols-12 items-start">
          <div className="xl:col-span-8 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[#47414C]">
                Showing{" "}
                <strong className="font-mono text-[#1B1720]">
                  {filteredUniversityBundles.length}
                </strong>{" "}
                universities with matching programs
              </span>

              <div className="flex items-center gap-2">
                {tileNotice ? (
                  <span className="text-[#7E5514]">
                    External OpenStreetMap tiles unavailable — showing built-in WGS84 vector atlas:
                  </span>
                ) : null}
                <button
                  type="button"
                  onClick={() => {
                    if (mapEngine === "fallback") setTileNotice(false);
                    setMapEngine((prev) => (prev === "leaflet" ? "fallback" : "leaflet"));
                  }}
                  className="text-xs font-medium text-[#8A263F] underline underline-offset-2"
                >
                  {mapEngine === "leaflet"
                    ? "Switch to zero-tile vector map"
                    : "Retry OpenStreetMap tiles"}
                </button>
              </div>
            </div>

            {mapEngine === "leaflet" ? (
              <InteractiveUniversityMap
                points={mapPoints}
                selectedUniversityId={selectedBundle?.university.id ?? null}
                onSelectUniversity={setSelectedUniId}
                onTileWarning={handleTileWarning}
                onAutoFallback={handleAutoFallback}
              />
            ) : (
              <GeographicFallbackView
                points={mapPoints}
                selectedUniversityId={selectedBundle?.university.id ?? null}
                onSelectUniversity={setSelectedUniId}
              />
            )}

            {/* Quick Country Strip under Map */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {filteredUniversityBundles.map((bundle) => {
                const active = bundle.university.id === selectedBundle?.university.id;
                return (
                  <button
                    key={bundle.university.id}
                    type="button"
                    onClick={() => setSelectedUniId(bundle.university.id)}
                    aria-pressed={active}
                    className={`min-h-9 rounded-md px-3 py-2 text-xs font-medium transition-colors ${
                      active
                        ? "bg-[#8A263F] text-[#F6F5F7]"
                        : "border border-[#DDD8DF] bg-[#FFFFFF] text-[#3E3843] hover:border-[#8A263F]"
                    }`}
                  >
                    {bundle.university.shortName}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Inspector Card */}
          <div className="xl:col-span-4">
            {selectedBundle ? (
              <Card className="overflow-hidden">
                <div className="relative aspect-[16/9] w-full bg-[#F0EDF1]">
                  <CampusImage
                    src={selectedBundle.university.heroImage}
                    alt={selectedBundle.university.name}
                    fill
                    className="object-cover"
                    sizes="(max-width: 1280px) 100vw, 33vw"
                  />
                  <div className="absolute top-3 left-3">
                    <VerificationBadge
                      status={selectedBundle.university.verificationStatus}
                    />
                  </div>
                </div>

                <div className="p-5 space-y-4">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#684657] font-medium">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                        {selectedBundle.university.city}, {selectedBundle.country.name}
                      </span>
                      <span className="font-mono text-[10.5px] text-[#56505A]">
                        {selectedBundle.university.latitude.toFixed(2)},{" "}
                        {selectedBundle.university.longitude.toFixed(2)}
                      </span>
                    </div>

                    <h3 className="font-serif text-2xl text-[#1B1720]">
                      <Link
                        href={`/universities/${selectedBundle.university.slug}`}
                        className="hover:text-[#8A263F] hover:underline"
                      >
                        {selectedBundle.university.name}
                      </Link>
                    </h3>
                    <p className="text-xs leading-relaxed text-[#47414C]">
                      {selectedBundle.university.overview}
                    </p>
                  </div>

                  <div className="border-t border-[#DDD8DF] pt-3 space-y-2.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#56505A]">
                      Matching programs ({selectedBundle.matchingPrograms.length})
                    </p>
                    <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                      {selectedBundle.matchingPrograms.map(({ program }) => {
                        const isSaved = shortlistIds.has(program.id);
                        const inCompare = compareIds.includes(program.id);
                        return (
                          <div
                            key={program.id}
                            className="rounded-md border border-[#DDD8DF] bg-[#F6F5F7] p-2.5 space-y-1.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <Link
                                href={`/programs/${program.slug}`}
                                className="text-xs font-semibold text-[#1B1720] hover:text-[#8A263F] hover:underline"
                              >
                                {program.name}
                              </Link>
                              <span className="font-mono text-[11px] text-[#1B1720] shrink-0">
                                {formatMoney(program.tuitionAnnualAmount, program.currency)}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <Badge tone="neutral">{program.degreeLevel}</Badge>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => toggleCompare(program.id)}
                                  className={`font-medium ${
                                    inCompare ? "text-[#8A263F] underline" : "text-[#56505A]"
                                  }`}
                                >
                                  {inCompare ? "Compared" : "+ Compare"}
                                </button>
                                <button
                                  type="button"
                                  disabled={isSaved || savingProgId === program.id}
                                  onClick={() => saveProgramToShortlist(program.id)}
                                  className="font-medium text-[#8A263F] hover:underline disabled:opacity-60"
                                >
                                  {isSaved ? "Shortlisted" : "Shortlist"}
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-[#DDD8DF] pt-3 text-xs">
                    <Link
                      href={`/universities/${selectedBundle.university.slug}`}
                      className="font-medium text-[#8A263F] hover:underline inline-flex items-center gap-1"
                    >
                      University profile
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    <Link
                      href={`/destinations/${selectedBundle.country.slug}`}
                      className="text-[#47414C] hover:text-[#8A263F]"
                    >
                      {selectedBundle.country.name} guide
                    </Link>
                  </div>
                </div>
              </Card>
            ) : (
              <Card className="p-6 text-xs text-[#47414C]">
                No universities match the current filters. Adjust your criteria above.
              </Card>
            )}
          </div>
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredUniversityBundles.map((bundle) => {
            const topProg = bundle.matchingPrograms[0];
            const isSaved = topProg ? shortlistIds.has(topProg.program.id) : false;
            return (
              <Card key={bundle.university.id} className="overflow-hidden flex flex-col">
                <div className="relative aspect-[16/9] w-full bg-[#F0EDF1]">
                  <CampusImage
                    src={bundle.university.heroImage}
                    alt={bundle.university.name}
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 100vw, 33vw"
                  />
                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    <VerificationBadge status={bundle.university.verificationStatus} />
                  </div>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#684657]">
                      {bundle.university.city} · {bundle.country.name}
                    </p>
                    <h3 className="font-serif text-2xl text-[#1B1720]">
                      <Link
                        href={`/universities/${bundle.university.slug}`}
                        className="hover:text-[#8A263F] hover:underline"
                      >
                        {bundle.university.name}
                      </Link>
                    </h3>
                    <p className="text-xs text-[#47414C] line-clamp-2">
                      {bundle.university.overview}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-[#DDD8DF] pt-3 text-xs">
                    <div>
                      <p className="text-[#56505A]">
                        {bundle.matchingPrograms.length} matching tracks
                      </p>
                      <p className="font-mono font-semibold text-[#1B1720]">
                        From {bundle.lowestTuitionLabel}
                      </p>
                    </div>
                    {topProg ? (
                      <Button
                        type="button"
                        size="sm"
                        variant={isSaved ? "secondary" : "outline"}
                        disabled={isSaved}
                        onClick={() => saveProgramToShortlist(topProg.program.id)}
                      >
                        {isSaved ? (
                          <>
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            Saved
                          </>
                        ) : (
                          <>
                            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                            Shortlist
                          </>
                        )}
                      </Button>
                    ) : null}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#DDD8DF] bg-[#F6F5F7] text-[11px] uppercase tracking-wider text-[#56505A]">
                  <th className="py-3 px-4">University</th>
                  <th className="py-3 px-4">City / Country</th>
                  <th className="py-3 px-4">Coordinates</th>
                  <th className="py-3 px-4">Matching Tracks</th>
                  <th className="py-3 px-4">Lowest Fee</th>
                  <th className="py-3 px-4">Official Portal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8DF]">
                {filteredUniversityBundles.map((bundle) => (
                  <tr key={bundle.university.id} className="hover:bg-[#F6F5F7]/70">
                    <td className="py-3 px-4 font-semibold text-[#1B1720]">
                      <Link
                        href={`/universities/${bundle.university.slug}`}
                        className="hover:text-[#8A263F] hover:underline"
                      >
                        {bundle.university.name}
                      </Link>
                    </td>
                    <td className="py-3 px-4 text-[#47414C]">
                      {bundle.university.city}, {bundle.country.name}
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-[#56505A]">
                      {bundle.university.latitude.toFixed(2)},{" "}
                      {bundle.university.longitude.toFixed(2)}
                    </td>
                    <td className="py-3 px-4 font-mono text-[#1B1720]">
                      {bundle.matchingPrograms.length}
                    </td>
                    <td className="py-3 px-4 font-mono text-[#1B1720]">
                      {bundle.lowestTuitionLabel}
                    </td>
                    <td className="py-3 px-4">
                      <a
                        href={bundle.university.officialWebsiteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#8A263F] hover:underline"
                      >
                        Website
                        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
