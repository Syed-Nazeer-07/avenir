import React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "outline";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary:
    "bg-[#244FD1] text-[#F7F9FC] border border-[#244FD1] shadow-[0_1px_2px_rgba(36,79,209,0.18)] hover:bg-[#193CA8] hover:border-[#193CA8] active:bg-[#152C85]",
  secondary:
    "bg-[#FFFFFF] text-[#111827] border border-[#C9D2E0] shadow-[0_1px_2px_rgba(17,24,39,0.04)] hover:bg-[#EFF3F8] hover:border-[#8B9AB0] active:bg-[#E4EAF3]",
  outline:
    "bg-transparent text-[#111827] border border-[#C9D2E0] hover:bg-[#FFFFFF] hover:border-[#244FD1]",
  ghost:
    "bg-transparent text-[#46546A] border border-transparent hover:bg-[#EFF3F8] hover:text-[#111827]",
  danger:
    "bg-[#9E342D] text-[#FFFFFF] border border-[#9E342D] hover:bg-[#822923] active:bg-[#6E221D]",
};

const SIZE_CLASSES: Record<NonNullable<ButtonProps["size"]>, string> = {
  sm: "h-8 px-3 text-xs font-semibold rounded-lg gap-1.5",
  md: "h-10 px-4 text-sm font-medium rounded-lg gap-2",
  lg: "h-12 px-6 text-sm font-medium rounded-lg gap-2",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", loading = false, disabled, children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(
          "inline-flex items-center justify-center whitespace-nowrap transition-all duration-150 select-none disabled:opacity-50 disabled:cursor-not-allowed active:translate-y-[0.5px]",
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          className,
        )}
        {...props}
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" /> : null}
        {children}
      </button>
    );
  },
);
Button.displayName = "Button";
