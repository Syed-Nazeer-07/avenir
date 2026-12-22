"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { clusterLocations, MAP_TARGET_SIZE } from "./map-targets";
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
  const svgRef = useRef<SVGSVGElement>(null);
  const [view, setView] = useState({ x: 0, y: 0, w: 960, h: 460 });
  const [svgWidth, setSvgWidth] = useState(960);
  const [choiceIds, setChoiceIds] = useState<string[]>([]);
  const activeChoices = points.filter((pt) => choiceIds.includes(pt.university.id));
  const scale = Math.max(0.01, svgWidth / view.w);
  const visibleLocations = points.flatMap((pt) => {
    const x = projectX(pt.university.longitude);
    const y = projectY(pt.university.latitude);
    if (x < view.x || y < view.y || x > view.x + view.w || y > view.y + view.h) return [];
    return [{ x: x * scale, y: y * scale, item: pt }];
  });
  const clusters = clusterLocations(visibleLocations);
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const update = () => setSvgWidth(svg.getBoundingClientRect().width || 960);
    const observer = new ResizeObserver(update);
    observer.observe(svg);
    return () => observer.disconnect();
  }, []);
  const zoomAt = useCallback((scale: number, px: number, py: number) => {
    setChoiceIds([]);
    setView(prev => {
      const w = Math.max(160, Math.min(960, prev.w * scale));
      const h = w * 460 / 960;
      return { w, h, x: Math.max(0, Math.min(960 - w, prev.x + (prev.w - w) * px)), y: Math.max(0, Math.min(460 - h, prev.y + (prev.h - h) * py)) };
    });
  }, []);
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    function onWheel(event: WheelEvent) {
      event.preventDefault();
      event.stopPropagation();
      const rect = svg!.getBoundingClientRect();
      zoomAt(event.deltaY > 0 ? 1.25 : 0.8, (event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height);
    }
    svg.addEventListener("wheel", onWheel, { passive: false });
    return () => svg.removeEventListener("wheel", onWheel);
  }, [zoomAt]);
  return (
    <div
      data-zoom={(960 / view.w).toFixed(2)}
      data-testid="svg-explore-fallback"
      className="rounded-lg border border-[#DDD8DF] bg-[#F6F5F7] p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#47414C]">
        <span>
          {points.length} university locations · Scroll to zoom
        </span>
        <div className="flex gap-1">
          <button type="button" aria-label="Zoom in" onClick={() => zoomAt(0.8, 0.5, 0.5)} className="h-8 w-8 rounded-md border border-hairline bg-white text-lg font-bold text-ink hover:bg-forest-soft">+</button>
          <button type="button" aria-label="Zoom out" onClick={() => zoomAt(1.25, 0.5, 0.5)} className="h-8 w-8 rounded-md border border-hairline bg-white text-lg font-bold text-ink hover:bg-forest-soft">−</button>
          <button type="button" onClick={() => { setChoiceIds([]); setView({ x: 0, y: 0, w: 960, h: 460 }); }} className="h-8 rounded-md border border-hairline bg-white px-2 font-semibold text-ink hover:bg-forest-soft">Reset map</button>
        </div>
      </div>

      <svg
        ref={svgRef}
        viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
        role="group"
        aria-label="Global coordinate map of verified universities"
        className="w-full aspect-[960/460] overscroll-contain rounded-md border border-[#DDD8DF] bg-[#FFFFFF]"
      >
        {/* Equator & meridian graticule */}
        {[-120, -60, 0, 60, 120].map((lon) => (
          <line
            key={`lon-${lon}`}
            x1={projectX(lon)}
            x2={projectX(lon)}
            y1={0}
            y2={460}
            stroke="#F0EDF1"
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
            stroke={lat === 0 ? "#DDD8DF" : "#F0EDF1"}
            strokeWidth="1"
          />
        ))}

        {/* Simplified editorial landmass layer */}
        <g aria-hidden="true">
          {CONTINENT_SILHOUETTES.map((d, idx) => (
            <path
              key={idx}
              d={d}
              fill="#EAE4E8"
              stroke="#D9D0D9"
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
                fill="#F6F5F7"
                fillOpacity="0.65"
                stroke="#DDD8DF"
              />
              <text
                x={x + 10}
                y={y + 18}
                fill="#684657"
                fontSize="11"
                fontWeight="600"
                letterSpacing="0.06em"
              >
                {reg.label.toUpperCase()}
              </text>
            </g>
          );
        })}

        {/* 44px targets with accessible selectors for overlapping locations. */}
        {clusters.map(({ x, y, items }) => {
          const cx = x / scale;
          const cy = y / scale;
          const count = items.length;
          const isSelected = items.some((pt) => pt.university.id === selectedUniversityId);
          const label = count === 1
            ? `Select ${items[0].university.name} in ${items[0].university.city}`
            : `Choose from ${count} nearby universities`;
          const choose = () => {
            if (count === 1) {
              setChoiceIds([]);
              onSelectUniversity(items[0].university.id);
            } else {
              setChoiceIds(items.map((pt) => pt.university.id));
            }
          };
          return (
            <g
              key={items.map((pt) => pt.university.id).join("-")}
              className="cursor-pointer"
              data-map-target={count > 1 ? "cluster" : "university"}
              onClick={choose}
              tabIndex={0}
              role="button"
              aria-label={label}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  choose();
                }
              }}
            >
              <title>{label}</title>
              <circle cx={cx} cy={cy} r={MAP_TARGET_SIZE / (2 * scale)} fill="transparent" pointerEvents="all" />
              <circle
                cx={cx}
                cy={cy}
                r={(count > 1 ? 16 : 10) / scale}
                fill={isSelected ? "#8A263F" : "#28242B"}
                stroke="#FFFFFF"
                strokeWidth={2}
                vectorEffect="non-scaling-stroke"
                pointerEvents="none"
              />
              {count > 1 ? (
                <text x={cx} y={cy} dy=".35em" textAnchor="middle" fontSize={12 / scale} fontWeight="700" fill="white" pointerEvents="none">{count}</text>
              ) : null}
            </g>
          );
        })}
      </svg>
      {activeChoices.length > 0 ? (
        <div className="avenir-map-options rounded-md border border-hairline bg-white p-3" role="group" aria-label="Choose a nearby university">
          <div className="flex items-center justify-between gap-2">
            <strong>Choose a university ({activeChoices.length})</strong>
            <button type="button" onClick={() => setChoiceIds([])} className="min-h-9 px-3 text-xs font-semibold text-ink-muted hover:underline">Close</button>
          </div>
          <div className="avenir-map-option-list">
            {activeChoices.map((pt) => (
              <button key={pt.university.id} type="button" className="avenir-map-option" onClick={() => { setChoiceIds([]); onSelectUniversity(pt.university.id); }}>
                <span>{pt.university.name}</span>
                <small>{pt.university.city} · {pt.matchingProgramsCount} programs</small>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
