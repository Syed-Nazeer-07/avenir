"use client";

import React, { useEffect } from "react";
import { AlertCircle, CheckCircle2, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export function Toast({
  message,
  tone = "success",
  onDismiss,
  durationMs = 4500,
}: {
  message: string | null;
  tone?: "success" | "error";
  onDismiss: () => void;
  durationMs?: number;
}) {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(onDismiss, durationMs);
    return () => clearTimeout(timer);
  }, [message, durationMs, onDismiss]);

  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "fixed bottom-5 right-5 z-50 flex max-w-md items-center gap-3 rounded-lg border px-4 py-3 text-sm shadow-[0_8px_24px_rgba(24,24,24,0.12)]",
        tone === "error"
          ? "border-[#EBCAC8] bg-[#FFFFFF] text-[#9E342D]"
          : "border-[#C3DFD0] bg-[#FFFFFF] text-[#1B1720]",
      )}
    >
      {tone === "error" ? (
        <AlertCircle className="h-4 w-4 shrink-0 text-[#9E342D]" aria-hidden="true" />
      ) : (
        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1D5C43]" aria-hidden="true" />
      )}
      <span className="flex-1 text-xs font-medium leading-relaxed">{message}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="rounded p-1 text-[#56505A] hover:bg-[#F0EDF1] hover:text-[#1B1720]"
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
