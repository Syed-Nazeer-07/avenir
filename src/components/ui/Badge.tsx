import React from "react";
import { CheckCircle2, AlertCircle, HelpCircle, MinusCircle, Clock } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export type BadgeTone =
  | "neutral"
  | "forest"
  | "gold"
  | "verified"
  | "partial"
  | "unverified"
  | "alert";

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: "bg-[#EFEDE7] text-[#4A524E] border-[#E2DFD7]",
  forest: "bg-[#E9F0ED] text-[#183D32] border-[#C7DBD2]",
  gold: "bg-[#F5F0E4] text-[#705A34] border-[#E2D6BD]",
  verified: "bg-[#E8F2ED] text-[#1D5C43] border-[#C3DFD0]",
  partial: "bg-[#F7EFE0] text-[#7E5514] border-[#E8D5B2]",
  unverified: "bg-[#ECEAE3] text-[#5A625E] border-[#D8D4C9]",
  alert: "bg-[#F8E9E8] text-[#9E342D] border-[#EBCAC8]",
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

export function Badge({ tone = "neutral", className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-medium leading-4 tracking-[0.01em] whitespace-nowrap",
        TONE_CLASSES[tone],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export function VerificationBadge({
  status,
  className,
}: {
  status: "verified" | "partial" | "unverified" | string;
  className?: string;
}) {
  if (status === "verified") {
    return (
      <Badge tone="verified" className={className}>
        <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
        Verified source
      </Badge>
    );
  }
  if (status === "partial") {
    return (
      <Badge tone="partial" className={className}>
        <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
        Partial official data
      </Badge>
    );
  }
  return (
    <Badge tone="unverified" className={className}>
      <HelpCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
      Unverified
    </Badge>
  );
}

export function EligibilityBadge({
  status,
  className,
}: {
  status: "meets_minimum" | "partially_satisfied" | "does_not_meet" | "insufficient_information";
  className?: string;
}) {
  switch (status) {
    case "meets_minimum":
      return (
        <Badge tone="verified" className={className}>
          <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
          Meets minimum requirements
        </Badge>
      );
    case "partially_satisfied":
      return (
        <Badge tone="partial" className={className}>
          <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
          Partially satisfied
        </Badge>
      );
    case "does_not_meet":
      return (
        <Badge tone="alert" className={className}>
          <MinusCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
          Below minimum threshold
        </Badge>
      );
    default:
      return (
        <Badge tone="unverified" className={className}>
          <HelpCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
          Insufficient information
        </Badge>
      );
  }
}
