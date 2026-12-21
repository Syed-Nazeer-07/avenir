"use client";

import React from "react";
import { formatMoney } from "@/lib/currency/converter";
import type { CurrencyCode } from "@/types/domain";

export interface FinancialChartPoint {
  name: string;
  Amount: number;
}

export default function FinancialCostChart({
  data,
  currency,
}: {
  data: FinancialChartPoint[];
  currency: CurrencyCode;
}) {
  if (data.length === 0) {
    return (
      <div className="h-52 flex items-center justify-center text-xs text-[#56505A]">
        Enter cost items above to visualize your breakdown.
      </div>
    );
  }

  const maxAmount = Math.max(1, ...data.map((d) => d.Amount));

  return (
    <div
      data-testid="financial-cost-chart"
      className="space-y-3"
      role="img"
      aria-label={`Expense breakdown bar chart in ${currency}`}
    >
      {data.map((item) => {
        const pct = Math.max(2, Math.round((item.Amount / maxAmount) * 100));
        return (
          <div key={item.name} className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-[#3E3843] font-medium truncate">{item.name}</span>
              <span className="font-mono text-[#1B1720] shrink-0">
                {formatMoney(item.Amount, currency)}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-sm bg-[#F0EDF1] overflow-hidden">
              <div
                className="h-full rounded-sm bg-[#8A263F] transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
