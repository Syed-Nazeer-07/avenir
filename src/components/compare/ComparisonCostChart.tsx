"use client";

import React, { useState } from "react";
import { formatMoney } from "@/lib/currency/converter";
import type { CurrencyCode } from "@/types/domain";

export interface ComparisonChartPoint {
  label: string;
  Tuition: number;
  "Est. Living": number;
}

export default function ComparisonCostChart({
  data,
  currency,
}: {
  data: ComparisonChartPoint[];
  currency: CurrencyCode;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="h-56 flex items-center justify-center text-xs text-[#56505A]">
        No cost data available for chart comparison.
      </div>
    );
  }

  const maxVal = Math.max(
    1,
    ...data.flatMap((d) => [d.Tuition, d["Est. Living"]]),
  );

  const width = 680;
  const height = 270;
  const pad = { top: 20, right: 20, bottom: 52, left: 72 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const groupW = plotW / data.length;
  const barW = Math.min(44, Math.max(18, groupW * 0.28));
  const ticks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div
      data-testid="comparison-cost-chart"
      className="space-y-3"
      aria-label={`Annual tuition versus living chart in ${currency}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 text-[#1B1720] font-medium">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#8A263F]" aria-hidden="true" />
            Tuition ({currency})
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#1B1720] font-medium">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#A94C68]" aria-hidden="true" />
            Est. Living ({currency})
          </span>
        </div>
        {hoveredIdx !== null && data[hoveredIdx] ? (
          <span className="font-mono text-[11px] text-[#47414C]">
            {data[hoveredIdx].label}: Tuition {formatMoney(data[hoveredIdx].Tuition, currency)} ·
            Living {formatMoney(data[hoveredIdx]["Est. Living"], currency)}
          </span>
        ) : (
          <span className="text-[11px] text-[#56505A]">Hover a bar group for exact values</span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Grouped bar chart comparing annual tuition and living costs in ${currency}`}
        className="w-full h-auto max-h-72 overflow-visible"
      >
        {ticks.map((ratio) => {
          const val = Math.round(maxVal * ratio);
          const y = pad.top + plotH * (1 - ratio);
          return (
            <g key={ratio}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={y}
                y2={y}
                stroke="#DDD8DF"
                strokeDasharray={ratio === 0 ? undefined : "3 3"}
              />
              <text
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                fill="#56505A"
                fontSize="10.5"
                fontFamily="monospace"
              >
                {val >= 100000
                  ? `${Math.round(val / 1000)}k`
                  : val.toLocaleString("en-US")}
              </text>
            </g>
          );
        })}

        {data.map((point, idx) => {
          const cx = pad.left + groupW * idx + groupW / 2;
          const tuitionH = (point.Tuition / maxVal) * plotH;
          const livingH = (point["Est. Living"] / maxVal) * plotH;
          const isHovered = hoveredIdx === idx;
          const shortLabel =
            point.label.length > 20 ? `${point.label.slice(0, 18)}…` : point.label;

          return (
            <g
              key={`${point.label}-${idx}`}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <rect
                x={cx - barW - 4}
                y={pad.top + plotH - tuitionH}
                width={barW}
                height={Math.max(2, tuitionH)}
                rx={3}
                fill={isHovered ? "#6C1E32" : "#8A263F"}
              >
                <title>
                  {`${point.label} — Tuition: ${formatMoney(point.Tuition, currency)}`}
                </title>
              </rect>
              <rect
                x={cx + 4}
                y={pad.top + plotH - livingH}
                width={barW}
                height={Math.max(2, livingH)}
                rx={3}
                fill={isHovered ? "#605765" : "#A94C68"}
              >
                <title>
                  {`${point.label} — Est. Living: ${formatMoney(point["Est. Living"], currency)}`}
                </title>
              </rect>
              <text
                x={cx}
                y={pad.top + plotH + 18}
                textAnchor="middle"
                fill="#1B1720"
                fontSize="11"
                fontWeight={isHovered ? "600" : "500"}
              >
                {shortLabel}
              </text>
              <text
                x={cx}
                y={pad.top + plotH + 34}
                textAnchor="middle"
                fill="#56505A"
                fontSize="10"
                fontFamily="monospace"
              >
                {formatMoney(point.Tuition + point["Est. Living"], currency)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
