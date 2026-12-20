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
      <div className="h-52 flex items-center justify-center text-xs text-[#626262]">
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
              <span className="text-[#494949] font-medium truncate">{item.name}</span>
              <span className="font-mono text-[#191919] shrink-0">
                {formatMoney(item.Amount, currency)}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-sm bg-[#F0F0EE] overflow-hidden">
              <div
                className="h-full rounded-sm bg-[#242424] transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
