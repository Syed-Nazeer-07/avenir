"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import type { LandingTypeaheadEntry } from "@/components/landing/landing-types";

export function HeroSearchBar({
  typeaheadItems,
}: {
  typeaheadItems: LandingTypeaheadEntry[];
}) {
  const router = useRouter();
  const [heroQuery, setHeroQuery] = useState("");
  const [heroDegree, setHeroDegree] = useState("all");
  const [searchFocused, setSearchFocused] = useState(false);

  const typeaheadMatches = useMemo(() => {
    const q = heroQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    const results: LandingTypeaheadEntry[] = [];
    for (const entry of typeaheadItems) {
      if (
        heroDegree !== "all" &&
        entry.degreeLevel !== "university" &&
        entry.degreeLevel !== heroDegree
      ) {
        continue;
      }
      if (entry.searchText.includes(q)) {
        results.push(entry);
        if (results.length >= 6) break;
      }
    }
    return results;
  }, [heroQuery, heroDegree, typeaheadItems]);

  function handleHeroSearch(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (heroQuery.trim()) params.set("q", heroQuery.trim());
    if (heroDegree !== "all") params.set("degree", heroDegree);
    const qs = params.toString();
    router.push(qs ? `/discover?${qs}` : "/discover");
  }

  return (
    <div className="relative">
      <form
        onSubmit={handleHeroSearch}
        role="search"
        aria-label="University and program discovery"
        className="rounded-xl border border-[#C6C0C9] bg-[#FFFFFF] p-2 shadow-[0_4px_18px_rgba(24,24,24,0.08)] focus-within:border-[#8A263F]"
      >
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative min-w-0 flex-1 flex items-center">
            <Search
              className="h-4 w-4 text-[#56505A] absolute left-3 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search universities, programs, or subjects"
              placeholder="University, subject or course"
              value={heroQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
              onChange={(e) => setHeroQuery(e.target.value)}
              className="h-10 w-full rounded-md bg-transparent pl-9 pr-3 text-sm text-[#1B1720] placeholder:text-[#56505A] focus:outline-none"
            />
          </div>
          <select
            aria-label="Preferred degree level"
            value={heroDegree}
            onChange={(e) => setHeroDegree(e.target.value)}
            className="h-10 rounded-lg border border-[#DDD8DF] bg-[#F6F5F7] px-3 text-sm text-[#1B1720] focus:border-[#8A263F]"
          >
            <option value="all">All degrees</option>
            <option value="bachelor">Bachelor&apos;s</option>
            <option value="master">Master&apos;s</option>
            <option value="phd">Doctoral (PhD)</option>
          </select>
          <Button type="submit" size="md" className="sm:px-4 shrink-0">
            Search directory
          </Button>
        </div>
      </form>

      {searchFocused && typeaheadMatches.length > 0 ? (
        <div
          role="listbox"
          aria-label="Quick directory suggestions"
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 rounded-lg border border-[#C6C0C9] bg-[#FFFFFF] p-1.5 shadow-[0_14px_32px_rgba(24,24,24,0.12)]"
        >
          {typeaheadMatches.map((match) => (
            <Link
              key={match.key}
              href={match.href}
              role="option"
              aria-selected={false}
              className="flex items-center justify-between gap-3 rounded-md px-3 py-2 text-left hover:bg-[#F6F5F7] transition-colors"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-[#1B1720] truncate">{match.title}</p>
                <p className="text-xs text-[#56505A] truncate">{match.subtitle}</p>
              </div>
              <Badge tone="neutral">{match.tag}</Badge>
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}
