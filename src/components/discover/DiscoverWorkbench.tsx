"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  GitCompare,
  LayoutGrid,
  List,
  Save,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import { DiscoverCompareBar } from "@/components/discover/DiscoverCompareBar";
import { DiscoverFilterSidebar } from "@/components/discover/DiscoverFilterSidebar";
import { DiscoverProgramCard } from "@/components/discover/DiscoverProgramCard";
import { DiscoverProgramTable } from "@/components/discover/DiscoverProgramTable";
import {
  buildDiscoverSearchParams,
  DEFAULT_DISCOVER_FILTERS,
  type DiscoverFilterState,
} from "@/components/discover/discover-types";
import { Button } from "@/components/ui/Button";
import { Card, EmptyState } from "@/components/ui/Card";
import { NativeSelect } from "@/components/ui/Input";
import type { EnrichedProgram } from "@/lib/db/repositories/catalogue";
import { cn } from "@/lib/utils/cn";
import type {
  CountryRecord,
  CurrencyCode,
  ExchangeRateSnapshot,
  SavedFilter,
  ShortlistItem,
} from "@/types/domain";

const PAGE_SIZE = 24;

export function DiscoverWorkbench({
  isAuthenticated,
  initialPrograms,
  initialTotal = initialPrograms.length,
  totalCatalogueCount = initialTotal,
  initialPage = 1,
  initialTotalPages = 1,
  countries,
  subjects,
  cities,
  rates,
  initialFilters,
  initialShortlists,
  initialSavedFilters,
}: {
  isAuthenticated: boolean;
  initialPrograms: EnrichedProgram[];
  initialTotal?: number;
  totalCatalogueCount?: number;
  initialPage?: number;
  initialTotalPages?: number;
  countries: CountryRecord[];
  subjects: string[];
  cities: string[];
  rates: Record<CurrencyCode, ExchangeRateSnapshot>;
  initialFilters: Partial<DiscoverFilterState>;
  initialShortlists: ShortlistItem[];
  initialSavedFilters: SavedFilter[];
}) {
  const router = useRouter();
  const [filters, setFilters] = useState<DiscoverFilterState>({
    ...DEFAULT_DISCOVER_FILTERS,
    ...initialFilters,
  });

  const [items, setItems] = useState<EnrichedProgram[]>(initialPrograms);
  const [totalMatches, setTotalMatches] = useState<number>(initialTotal);
  const [page, setPage] = useState<number>(initialPage);
  const [totalPages, setTotalPages] = useState<number>(initialTotalPages);
  const [loadingResults, setLoadingResults] = useState(false);

  const [displayCurrency, setDisplayCurrency] = useState<"ORIGINAL" | CurrencyCode>("ORIGINAL");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [shortlists, setShortlists] = useState<ShortlistItem[]>(initialShortlists);
  const [savedFilters, setSavedFilters] = useState<SavedFilter[]>(initialSavedFilters);
  const [filterName, setFilterName] = useState("");
  const [savingFilter, setSavingFilter] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [copiedLink, setCopiedLink] = useState(false);
  const [busyShortlistId, setBusyShortlistId] = useState<string | null>(null);

  const isFirstRender = useRef(true);

  const shortlistByProgramId = useMemo(
    () => new Map(shortlists.map((item) => [item.programId, item])),
    [shortlists],
  );
  const shortlistIdSet = useMemo(
    () => new Set(shortlists.map((item) => item.programId)),
    [shortlists],
  );

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.q.trim()) count++;
    if (filters.country !== "all") count++;
    if (filters.city !== "all") count++;
    if (filters.degree !== "all") count++;
    if (filters.subject !== "all") count++;
    if (filters.specialization.trim()) count++;
    if (filters.studyFormat !== "all") count++;
    if (filters.minDurationMonths) count++;
    if (filters.maxDurationMonths) count++;
    if (filters.minTuitionUsd) count++;
    if (filters.maxTuitionUsd) count++;
    if (filters.intake !== "all") count++;
    if (filters.maxMinGpa) count++;
    if (filters.maxIelts) count++;
    if (filters.maxToefl) count++;
    if (filters.gre !== "all") count++;
    if (filters.scholarship) count++;
    if (filters.status !== "all") count++;
    if (filters.maxDeadlineDate) count++;
    return count;
  }, [filters]);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const qs = buildDiscoverSearchParams(filters, page);
    const browserUrl = qs ? `/discover?${qs}` : "/discover";
    window.history.replaceState(null, "", browserUrl);

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoadingResults(true);
      try {
        const apiQs = new URLSearchParams(qs);
        apiQs.set("pageSize", String(PAGE_SIZE));
        const res = await fetch(`/api/programs?${apiQs.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          items: EnrichedProgram[];
          total: number;
          page: number;
          totalPages: number;
        };
        setItems(data.items);
        setTotalMatches(data.total);
        setTotalPages(data.totalPages);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          // keep previous visible results on transient error
        }
      } finally {
        setLoadingResults(false);
      }
    }, 120);

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [filters, page]);

  function updateFilter<K extends keyof DiscoverFilterState>(
    key: K,
    value: DiscoverFilterState[K],
  ) {
    setPage(1);
    setFilters((prev) => ({ ...prev, [key]: value }));
  }

  function resetFilters() {
    setPage(1);
    setFilters(DEFAULT_DISCOVER_FILTERS);
  }

  async function toggleShortlist(programId: string) {
    if (!isAuthenticated) {
      router.push(
        `/auth?next=${encodeURIComponent(window.location.pathname + window.location.search)}`,
      );
      return;
    }
    setBusyShortlistId(programId);
    try {
      const existing = shortlistByProgramId.get(programId);
      if (existing) {
        const res = await fetch(`/api/shortlist/${existing.id}`, { method: "DELETE" });
        if (res.ok) {
          setShortlists((prev) => prev.filter((item) => item.id !== existing.id));
        }
      } else {
        const res = await fetch("/api/shortlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ programId, priority: "medium" }),
        });
        const data = await res.json();
        if (res.ok && data.item) {
          setShortlists((prev) => [data.item, ...prev]);
        }
      }
    } finally {
      setBusyShortlistId(null);
    }
  }

  function toggleCompare(programId: string) {
    setCompareIds((prev) => {
      if (prev.includes(programId)) return prev.filter((id) => id !== programId);
      if (prev.length >= 4) return [...prev.slice(1), programId];
      return [...prev, programId];
    });
  }

  async function handleCopyShareLink() {
    const qs = buildDiscoverSearchParams(filters, page);
    const shareUrl = `${window.location.origin}/discover${qs ? `?${qs}` : ""}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  }

  async function handleSaveFilter(e: React.FormEvent) {
    e.preventDefault();
    if (!isAuthenticated || !filterName.trim()) return;
    setSavingFilter(true);
    try {
      const res = await fetch("/api/saved-filters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: filterName.trim(), queryJson: JSON.stringify(filters) }),
      });
      const data = await res.json();
      if (res.ok && data.item) {
        setSavedFilters((prev) => [data.item, ...prev]);
        setFilterName("");
      }
    } finally {
      setSavingFilter(false);
    }
  }

  async function handleDeleteSavedFilter(id: string) {
    const res = await fetch(`/api/saved-filters/${id}`, { method: "DELETE" });
    if (res.ok) {
      setSavedFilters((prev) => prev.filter((f) => f.id !== id));
    }
  }

  function applySavedFilter(saved: SavedFilter) {
    try {
      const parsed = JSON.parse(saved.queryJson) as Partial<DiscoverFilterState>;
      setPage(1);
      setFilters((prev) => ({ ...prev, ...parsed }));
    } catch {
      // Ignore invalid JSON
    }
  }

  const sidebarProps = {
    filters,
    countries,
    cities,
    subjects,
    activeFilterCount,
    onUpdateFilter: updateFilter,
    onReset: resetFilters,
  };

  const safePage = Math.min(page, Math.max(1, totalPages));

  return (
    <div className="space-y-6 pb-20">
      {/* Header & View Toggle */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#DEE4ED] pb-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#3555A8]">
            Verified Catalogue Workbench
          </p>
          <h2 className="mt-1 font-serif text-3xl sm:text-4xl text-[#111827]">
            Discover universities &amp; programs
          </h2>
          <p className="mt-1 text-sm text-[#46546A]">
            {totalMatches} of {totalCatalogueCount} programs matching across {countries.length}{" "}
            study destinations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-[#DEE4ED] bg-[#FFFFFF] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("cards")}
              aria-label="Card grid view"
              aria-pressed={viewMode === "cards"}
              className={cn(
                "inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-medium transition-colors",
                viewMode === "cards"
                  ? "bg-[#244FD1] text-[#F7F9FC]"
                  : "text-[#46546A] hover:text-[#111827]",
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              Cards
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              aria-label="Dense table view"
              aria-pressed={viewMode === "table"}
              className={cn(
                "inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-medium transition-colors",
                viewMode === "table"
                  ? "bg-[#244FD1] text-[#F7F9FC]"
                  : "text-[#46546A] hover:text-[#111827]",
              )}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              Table
            </button>
          </div>

          <Button type="button" variant="secondary" size="sm" onClick={handleCopyShareLink}>
            {copiedLink ? (
              <Check className="h-3.5 w-3.5 text-[#1D5C43]" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {copiedLink ? "Link copied" : "Share filter URL"}
          </Button>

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

      {/* Main Split-Pane Container */}
      <div className="flex flex-col xl:flex-row gap-6 items-start">
        <aside
          aria-label="Catalogue filters"
          className="hidden xl:block w-72 shrink-0 sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto rounded-lg border border-[#DEE4ED] bg-[#FFFFFF] p-5"
        >
          <DiscoverFilterSidebar {...sidebarProps} />
        </aside>

        {mobileDrawerOpen ? (
          <div className="fixed inset-0 z-50 xl:hidden flex">
            <div
              className="fixed inset-0 bg-[#111827]/40"
              onClick={() => setMobileDrawerOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative z-10 w-80 max-w-[88vw] h-full overflow-y-auto bg-[#FFFFFF] border-r border-[#DEE4ED] p-5">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm font-semibold text-[#111827]">Filters</span>
                <button
                  type="button"
                  aria-label="Close filters"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="rounded p-1.5 text-[#46546A] hover:bg-[#EFF3F8]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <DiscoverFilterSidebar {...sidebarProps} />
            </aside>
          </div>
        ) : null}

        <div className="flex-1 min-w-0 w-full space-y-5">
          {/* Search + Currency + Sort Toolbar */}
          <Card className="p-4 space-y-3">
            <div className="grid gap-3 md:grid-cols-12 items-end">
              <div className="md:col-span-5 relative flex items-center">
                <Search
                  className="h-4 w-4 text-[#5D6B80] absolute left-3 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="Filter universities, degrees, specializations, or cities"
                  placeholder="Search ETH Zurich, ML, Cybersecurity..."
                  value={filters.q}
                  onChange={(e) => updateFilter("q", e.target.value)}
                  className="h-10 w-full rounded-md border border-[#C9D2E0] bg-[#FFFFFF] pl-9 pr-3 text-sm text-[#111827] placeholder:text-[#5D6B80] focus:border-[#244FD1]"
                />
              </div>

              <div className="md:col-span-3">
                <NativeSelect
                  aria-label="Display currency"
                  value={displayCurrency}
                  onChange={(e) =>
                    setDisplayCurrency(e.target.value as "ORIGINAL" | CurrencyCode)
                  }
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

              <div className="md:col-span-4 flex items-center gap-2">
                <div className="flex-1">
                  <NativeSelect
                    aria-label="Sort programs"
                    value={filters.sort}
                    onChange={(e) =>
                      updateFilter("sort", e.target.value as DiscoverFilterState["sort"])
                    }
                  >
                    <option value="deadline_asc">Sort: Next deadline</option>
                    <option value="tuition_asc">Sort: Tuition low → high</option>
                    <option value="tuition_desc">Sort: Tuition high → low</option>
                    <option value="duration_asc">Sort: Shortest duration</option>
                    <option value="name_asc">Sort: University A–Z</option>
                  </NativeSelect>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={() => setMobileDrawerOpen(true)}
                  className="xl:hidden shrink-0"
                >
                  <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                  Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ""}
                </Button>
              </div>
            </div>

            {isAuthenticated ? (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DEE4ED] pt-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-medium text-[#5D6B80]">Saved views:</span>
                  {savedFilters.length === 0 ? (
                    <span className="text-[11px] text-[#5D6B80]">None yet</span>
                  ) : (
                    savedFilters.map((sf) => (
                      <span
                        key={sf.id}
                        className="inline-flex items-center gap-1 rounded border border-[#DEE4ED] bg-[#F7F9FC] pl-2.5 pr-1 py-0.5 text-xs"
                      >
                        <button
                          type="button"
                          onClick={() => applySavedFilter(sf)}
                          className="font-medium text-[#244FD1] hover:underline"
                        >
                          {sf.name}
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete saved filter ${sf.name}`}
                          onClick={() => handleDeleteSavedFilter(sf.id)}
                          className="rounded p-0.5 text-[#5D6B80] hover:text-[#9E342D]"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </span>
                    ))
                  )}
                </div>

                <form onSubmit={handleSaveFilter} className="flex items-center gap-2">
                  <input
                    type="text"
                    aria-label="Name for saved filter"
                    placeholder="Save filter name..."
                    value={filterName}
                    onChange={(e) => setFilterName(e.target.value)}
                    className="h-8 w-40 rounded border border-[#C9D2E0] bg-[#FFFFFF] px-2.5 text-xs text-[#111827]"
                  />
                  <Button type="submit" variant="outline" size="sm" loading={savingFilter}>
                    <Save className="h-3 w-3" aria-hidden="true" />
                    Save filter
                  </Button>
                </form>
              </div>
            ) : null}
          </Card>

          {/* Results Area */}
          <div className={cn("transition-opacity duration-150", loadingResults && "opacity-65")}>
            {items.length === 0 ? (
              <EmptyState
                icon={<Search className="h-5 w-5" />}
                title="No matching programs in this verified view"
                description="Broaden your tuition range, study format, language threshold, or destination filter."
                action={
                  <Button type="button" variant="secondary" onClick={resetFilters}>
                    Reset filters
                  </Button>
                }
              />
            ) : viewMode === "table" ? (
              <DiscoverProgramTable
                items={items}
                displayCurrency={displayCurrency}
                rates={rates}
                shortlistProgramIds={shortlistIdSet}
                compareIds={compareIds}
                busyShortlistId={busyShortlistId}
                onToggleShortlist={toggleShortlist}
                onToggleCompare={toggleCompare}
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
                {items.map((item, idx) => (
                  <DiscoverProgramCard
                    key={item.program.id}
                    item={item}
                    priorityImage={idx < 2}
                    displayCurrency={displayCurrency}
                    rates={rates}
                    isShortlisted={shortlistIdSet.has(item.program.id)}
                    isCompared={compareIds.includes(item.program.id)}
                    busyShortlist={busyShortlistId === item.program.id}
                    onToggleShortlist={toggleShortlist}
                    onToggleCompare={toggleCompare}
                  />
                ))}
              </div>
            )}
          </div>

          {totalPages > 1 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DEE4ED] pt-4 text-xs text-[#46546A]">
              <span className="tabular-nums">
                Showing {(safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, totalMatches)} of {totalMatches} programs (Page{" "}
                {safePage} of {totalPages})
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={safePage <= 1}
                  onClick={() => {
                    setPage((p) => Math.max(1, p - 1));
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Previous
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={safePage >= totalPages}
                  onClick={() => {
                    setPage((p) => Math.min(totalPages, p + 1));
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <DiscoverCompareBar compareIds={compareIds} onClear={() => setCompareIds([])} />
    </div>
  );
}
