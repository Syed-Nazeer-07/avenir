"use client";

import React from "react";
import type { ExploreMapPoint } from "@/components/explore/InteractiveUniversityMap";

const REGIONS = [
  { label: "North America", lonMin: -135, lonMax: -55, latMin: 20, latMax: 60 },
  { label: "Europe", lonMin: -12, lonMax: 32, latMin: 35, latMax: 65 },
  { label: "Asia-Pacific", lonMin: 95, lonMax: 165, latMin: -45, latMax: 48 },
];

// Simplified equirectangular continent outlines (Natural Earth generalized polylines) in 960x460 space
const CONTINENT_SILHOUETTES = [
  // North America + Central America
  "M 52 56 L 148 44 L 220 50 L 312 68 L 328 112 L 292 142 L 265 182 L 242 204 L 225 190 L 182 152 L 124 128 L 72 95 Z",
  // South America
  "M 272 208 L 324 218 L 368 248 L 352 315 L 315 390 L 295 392 L 284 316 L 264 252 Z",
  // Europe (Western, Central, UK, Nordics)
  "M 454 68 L 512 42 L 552 46 L 560 72 L 525 94 L 548 112 L 538 138 L 496 142 L 468 124 L 452 104 Z",
  // UK & Ireland
  "M 456 80 L 470 76 L 472 96 L 456 98 Z",
  // Africa
  "M 455 150 L 535 152 L 580 185 L 594 226 L 560 322 L 522 332 L 500 264 L 458 228 L 444 185 Z",
  // Eurasia / East Asia / Japan
  "M 556 54 L 748 44 L 842 62 L 856 98 L 814 146 L 774 185 L 742 205 L 696 198 L 656 176 L 604 166 L 566 135 L 548 92 Z",
  // Japan Archipelago
  "M 836 122 L 852 118 L 854 146 L 832 156 Z",
  // Southeast Asia / Singapore / Maritime
  "M 744 212 L 776 218 L 784 242 L 748 244 Z",
  // Australia & New Zealand
  "M 780 282 L 866 276 L 892 318 L 864 358 L 796 352 L 772 316 Z M 914 336 L 934 328 L 938 358 L 916 364 Z",
];

function projectX(lon: number): number {
  return ((lon + 180) / 360) * 960;
}

function projectY(lat: number): number {
  return ((90 - lat) / 180) * 460;
}

export function GeographicFallbackView({
  points,
  selectedUniversityId,
  onSelectUniversity,
}: {
  points: ExploreMapPoint[];
  selectedUniversityId: string | null;
  onSelectUniversity: (id: string) => void;
}) {
  return (
    <div
      data-testid="svg-explore-fallback"
      className="rounded-lg border border-[#DEE4ED] bg-[#F7F9FC] p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4C5A70]">
        <span>
          Coordinate projection grid ({points.length} institutions plotted by verified WGS84
          latitude &amp; longitude)
        </span>
        <span className="font-mono text-[11px] text-[#5D6B80]">
          Zero external tile dependency
        </span>
      </div>

      <svg
        viewBox="0 0 960 460"
        role="img"
        aria-label="Global coordinate map of verified universities"
        className="w-full h-auto rounded-md border border-[#DEE4ED] bg-[#FFFFFF]"
      >
        {/* Equator & meridian graticule */}
        {[-120, -60, 0, 60, 120].map((lon) => (
          <line
            key={`lon-${lon}`}
            x1={projectX(lon)}
            x2={projectX(lon)}
            y1={0}
            y2={460}
            stroke="#EFF3F8"
            strokeWidth="1"
          />
        ))}
        {[-45, 0, 30, 60].map((lat) => (
          <line
            key={`lat-${lat}`}
            x1={0}
            x2={960}
            y1={projectY(lat)}
            y2={projectY(lat)}
            stroke={lat === 0 ? "#DEE4ED" : "#EFF3F8"}
            strokeWidth="1"
          />
        ))}

        {/* Simplified editorial landmass layer */}
        <g aria-hidden="true">
          {CONTINENT_SILHOUETTES.map((d, idx) => (
            <path
              key={idx}
              d={d}
              fill="#EFECE3"
              stroke="#DBD6C9"
              strokeWidth="1"
              strokeLinejoin="round"
            />
          ))}
        </g>

        {/* Regional bounding frames */}
        {REGIONS.map((reg) => {
          const x = projectX(reg.lonMin);
          const y = projectY(reg.latMax);
          const w = projectX(reg.lonMax) - x;
          const h = projectY(reg.latMin) - y;
          return (
            <g key={reg.label}>
              <rect
                x={x}
                y={y}
                width={w}
                height={h}
                rx={8}
                fill="#F7F9FC"
                fillOpacity="0.65"
                stroke="#DEE4ED"
              />
              <text
                x={x + 10}
                y={y + 18}
                fill="#3555A8"
                fontSize="11"
                fontWeight="600"
                letterSpacing="0.06em"
              >
                {reg.label.toUpperCase()}
              </text>
            </g>
          );
        })}

        {/* University pins */}
        {points.map((pt) => {
          const cx = projectX(pt.university.longitude);
          const cy = projectY(pt.university.latitude);
          const isSelected = pt.university.id === selectedUniversityId;
          return (
            <g
              key={pt.university.id}
              className="cursor-pointer"
              onClick={() => onSelectUniversity(pt.university.id)}
              tabIndex={0}
              role="button"
              aria-label={`Select ${pt.university.name} in ${pt.university.city}`}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelectUniversity(pt.university.id);
                }
              }}
            >
              {isSelected ? (
                <circle cx={cx} cy={cy} r={11} fill="#A4B8F4" fillOpacity="0.35" />
              ) : null}
              <circle
                cx={cx}
                cy={cy}
                r={isSelected ? 6.5 : 4.8}
                fill={isSelected ? "#A4B8F4" : "#244FD1"}
                stroke="#FFFFFF"
                strokeWidth="1.5"
              >
                <title>
                  {`${pt.university.name} (${pt.university.city}) — ${pt.matchingProgramsCount} matching programs`}
                </title>
              </circle>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
