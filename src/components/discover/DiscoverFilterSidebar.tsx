"use client";

import React from "react";
import { RotateCcw, SlidersHorizontal } from "lucide-react";
import { Input, NativeSelect } from "@/components/ui/Input";
import type { CountryRecord } from "@/types/domain";
import type { DiscoverFilterState } from "./discover-types";

export function DiscoverFilterSidebar({
  filters,
  countries,
  cities,
  subjects,
  activeFilterCount,
  onUpdateFilter,
  onReset,
}: {
  filters: DiscoverFilterState;
  countries: CountryRecord[];
  cities: string[];
  subjects: string[];
  activeFilterCount: number;
  onUpdateFilter: <K extends keyof DiscoverFilterState>(
    key: K,
    value: DiscoverFilterState[K],
  ) => void;
  onReset: () => void;
}) {
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between border-b border-[#E2DFD7] pb-3">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-[#183D32]" aria-hidden="true" />
          <span className="text-xs font-semibold uppercase tracking-wider text-[#171B19]">
            Refine Catalogue
          </span>
        </div>
        {activeFilterCount > 0 ? (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#183D32] hover:underline"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Reset ({activeFilterCount})
          </button>
        ) : null}
      </div>

      {/* Location & Academics */}
      <div className="space-y-3">
        <NativeSelect
          label="Destination Country"
          aria-label="Filter by country"
          value={filters.country}
          onChange={(e) => onUpdateFilter("country", e.target.value)}
        >
          <option value="all">All {countries.length} countries</option>
          {countries.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </NativeSelect>

        <NativeSelect
          label="City / Campus Hub"
          value={filters.city}
          onChange={(e) => onUpdateFilter("city", e.target.value)}
        >
          <option value="all">All cities</option>
          {cities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </NativeSelect>

        <NativeSelect
          label="Degree Level"
          value={filters.degree}
          onChange={(e) => onUpdateFilter("degree", e.target.value)}
        >
          <option value="all">All degrees</option>
          <option value="bachelor">Bachelor&apos;s</option>
          <option value="master">Master&apos;s</option>
          <option value="phd">Doctoral (PhD)</option>
        </NativeSelect>

        <NativeSelect
          label="Discipline / Subject"
          value={filters.subject}
          onChange={(e) => onUpdateFilter("subject", e.target.value)}
        >
          <option value="all">All subjects</option>
          {subjects.map((sub) => (
            <option key={sub} value={sub}>
              {sub}
            </option>
          ))}
        </NativeSelect>

        <Input
          label="Specialization Keyword"
          placeholder="e.g. Robotics, Cryptography"
          value={filters.specialization}
          onChange={(e) => onUpdateFilter("specialization", e.target.value)}
        />

        <NativeSelect
          label="Study Format"
          value={filters.studyFormat}
          onChange={(e) => onUpdateFilter("studyFormat", e.target.value)}
        >
          <option value="all">All formats</option>
          <option value="coursework">Coursework / Taught</option>
          <option value="hybrid">Hybrid (Coursework + Thesis)</option>
          <option value="research">Research / Doctoral</option>
        </NativeSelect>
      </div>

      {/* Duration & Tuition Band */}
      <div className="space-y-3 border-t border-[#E2DFD7] pt-4">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5B645F]">
          Tuition &amp; Duration
        </p>

        <div className="grid grid-cols-2 gap-2">
          <Input
            label="Min Tuition USD"
            type="number"
            min={0}
            placeholder="0"
            value={filters.minTuitionUsd}
            onChange={(e) => onUpdateFilter("minTuitionUsd", e.target.value)}
          />
          <Input
            label="Max Tuition USD"
            type="number"
            min={0}
            placeholder="e.g. 35000"
            value={filters.maxTuitionUsd}
            onChange={(e) => onUpdateFilter("maxTuitionUsd", e.target.value)}
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Input
            label="Min Months"
            type="number"
            min={6}
            placeholder="9"
            value={filters.minDurationMonths}
            onChange={(e) => onUpdateFilter("minDurationMonths", e.target.value)}
          />
          <Input
            label="Max Months"
            type="number"
            min={6}
            placeholder="60"
            value={filters.maxDurationMonths}
            onChange={(e) => onUpdateFilter("maxDurationMonths", e.target.value)}
          />
        </div>
      </div>

      {/* Entry Tests & Deadlines */}
      <div className="space-y-3 border-t border-[#E2DFD7] pt-4">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5B645F]">
          Eligibility &amp; Intake
        </p>

        <div className="grid grid-cols-2 gap-2">
          <Input
            label="Max Published GPA"
            type="number"
            step="0.1"
            min={0}
            max={4}
            placeholder="e.g. 3.5"
            value={filters.maxMinGpa}
            onChange={(e) => onUpdateFilter("maxMinGpa", e.target.value)}
          />
          <Input
            label="Max IELTS"
            type="number"
            step="0.5"
            min={0}
            max={9}
            placeholder="e.g. 7.0"
            value={filters.maxIelts}
            onChange={(e) => onUpdateFilter("maxIelts", e.target.value)}
          />
        </div>

        <Input
          label="Max TOEFL iBT Floor"
          type="number"
          min={0}
          max={120}
          placeholder="e.g. 100"
          value={filters.maxToefl}
          onChange={(e) => onUpdateFilter("maxToefl", e.target.value)}
        />

        <NativeSelect
          label="GRE / GMAT Policy"
          value={filters.gre}
          onChange={(e) => onUpdateFilter("gre", e.target.value)}
        >
          <option value="all">Any GRE policy</option>
          <option value="not_required">Not required</option>
          <option value="optional">Optional</option>
          <option value="required">Required</option>
          <option value="program_dependent">Program dependent</option>
        </NativeSelect>

        <NativeSelect
          label="Target Intake"
          value={filters.intake}
          onChange={(e) => onUpdateFilter("intake", e.target.value)}
        >
          <option value="all">Any intake</option>
          <option value="2027">2027 intakes</option>
          <option value="fall">Fall / Autumn</option>
          <option value="september">September</option>
          <option value="february">February / Spring</option>
          <option value="winter">Winter</option>
        </NativeSelect>

        <NativeSelect
          label="Application Status"
          value={filters.status}
          onChange={(e) => onUpdateFilter("status", e.target.value)}
        >
          <option value="all">Any status</option>
          <option value="open">Open</option>
          <option value="upcoming">Upcoming</option>
          <option value="rolling">Rolling</option>
        </NativeSelect>

        <Input
          label="Deadline On or Before"
          type="date"
          value={filters.maxDeadlineDate}
          onChange={(e) => onUpdateFilter("maxDeadlineDate", e.target.value)}
        />

        <label className="flex items-center gap-2 rounded-md border border-[#E2DFD7] bg-[#F7F6F2] px-3 py-2 text-xs font-medium text-[#171B19]">
          <input
            type="checkbox"
            checked={filters.scholarship}
            onChange={(e) => onUpdateFilter("scholarship", e.target.checked)}
            className="h-3.5 w-3.5 accent-[#183D32]"
          />
          Linked scholarship opportunities
        </label>
      </div>
    </div>
  );
}
