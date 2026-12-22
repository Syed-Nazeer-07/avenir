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
    "bg-brand text-white border border-brand shadow-[0_1px_2px_rgba(34,34,34,0.18)] hover:bg-brand-hover hover:border-brand-hover active:bg-brand-pressed",
  secondary:
    "bg-white text-ink border border-hairline-strong shadow-[0_1px_2px_rgba(24,24,24,0.04)] hover:bg-subtle hover:border-[#99A3AD] active:bg-[#EFF1F3]",
  outline:
    "bg-transparent text-ink border border-hairline-strong hover:bg-white hover:border-accent",
  ghost:
    "bg-transparent text-ink-secondary border border-transparent hover:bg-subtle hover:text-ink",
  danger:
    "bg-[#9E342D] text-white border border-[#9E342D] hover:bg-[#822923] active:bg-[#6E221D]",
};

const SIZE_CLASSES: Record<NonNullable<ButtonProps["size"]>, string> = {
  sm: "h-9 px-3 text-xs font-bold rounded-lg gap-1.5",
  md: "h-10 px-4 text-sm font-semibold rounded-lg gap-2",
  lg: "h-12 px-6 text-sm font-medium rounded-lg gap-2",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", loading = false, disabled, children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(
          "inline-flex items-center justify-center whitespace-nowrap transition-colors duration-150 select-none disabled:opacity-50 disabled:cursor-not-allowed active:translate-y-[0.5px]",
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
