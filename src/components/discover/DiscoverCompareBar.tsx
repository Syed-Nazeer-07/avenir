"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/Button";

export function DiscoverCompareBar({
  compareIds,
  onClear,
}: {
  compareIds: string[];
  onClear: () => void;
}) {
  if (compareIds.length === 0) return null;

  return (
    <div className="fixed bottom-4 left-1/2 z-40 -translate-x-1/2 w-[92vw] max-w-2xl rounded-xl border border-[#242424] bg-[#242424] px-4 py-3 text-[#F7F7F5] shadow-[0_14px_32px_rgba(24,24,24,0.22)] flex flex-wrap items-center justify-between gap-3">
      <div className="text-xs">
        <span className="font-semibold">
          {compareIds.length} of 4 selected for comparison
        </span>
        <p className="text-[#DCDCD8]">
          {compareIds.length < 2
            ? "Select one more program to launch side-by-side comparison."
            : "Ready to inspect fees, eligibility & deadlines side by side."}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={onClear}
          className="text-[#DCDCD8] hover:bg-[#393939] hover:text-[#F7F7F5]"
        >
          Clear
        </Button>
        {compareIds.length >= 2 ? (
          <Link href={`/compare?programs=${compareIds.join(",")}`}>
            <Button
              size="sm"
              className="bg-[#F7F7F5] text-[#191919] border-[#F7F7F5] hover:bg-[#F0F0EE]"
            >
              Compare now
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </Link>
        ) : null}
      </div>
    </div>
  );
}
