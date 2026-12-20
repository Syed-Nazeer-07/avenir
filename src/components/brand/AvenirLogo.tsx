import React from "react";
import { cn } from "@/lib/utils/cn";

export interface AvenirLogoProps {
  variant?: "lockup" | "mark" | "wordmark";
  tone?: "dark" | "light";
  size?: "sm" | "md" | "lg";
  className?: string;
}

const MARK_SIZES = {
  sm: 24,
  md: 28,
  lg: 36,
};

const TEXT_SIZES = {
  sm: "text-base tracking-[-0.02em]",
  md: "text-[1.1875rem] tracking-[-0.02em]",
  lg: "text-2xl tracking-[-0.025em]",
};

/**
 * Original minimalist architectural threshold / horizon mark for Avenir.
 * Avoids graduation caps, airplanes, globes, and books in favor of an
 * architectural portal rising cleanly above a border horizon line.
 */
export function AvenirLogo({
  variant = "lockup",
  tone = "dark",
  size = "md",
  className,
}: AvenirLogoProps) {
  const dimension = MARK_SIZES[size];
  const isLight = tone === "light";

  const frameFill = isLight ? "#F7F9FC" : "#244FD1";
  const apexStroke = isLight ? "#244FD1" : "#F7F9FC";
  const horizonStroke = isLight ? "#496DCF" : "#A4B8F4";
  const baselineStroke = isLight ? "rgba(36,79,209,0.28)" : "rgba(247,249,252,0.32)";

  const mark = (
    <svg
      width={dimension}
      height={dimension}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="36" height="36" rx="7" fill={frameFill} />
      <path
        d="M10.5 26.5L18 9.5L25.5 26.5"
        stroke={apexStroke}
        strokeWidth="2.1"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      <path
        d="M13.5 21.5H22.5"
        stroke={horizonStroke}
        strokeWidth="1.9"
        strokeLinecap="square"
      />
      <path
        d="M9 26.5H27"
        stroke={baselineStroke}
        strokeWidth="1.4"
        strokeLinecap="square"
      />
    </svg>
  );

  if (variant === "mark") {
    return <span className={cn("inline-flex items-center", className)}>{mark}</span>;
  }

  const wordmark = (
    <span
      className={cn(
        "font-semibold leading-none select-none",
        TEXT_SIZES[size],
        isLight ? "text-[#F7F9FC]" : "text-[#111827]",
      )}
    >
      Avenir
    </span>
  );

  if (variant === "wordmark") {
    return <span className={cn("inline-flex items-center", className)}>{wordmark}</span>;
  }

  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      {mark}
      {wordmark}
    </span>
  );
}
