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
    "bg-[#183D32] text-[#F7F6F2] border border-[#183D32] shadow-[0_1px_2px_rgba(24,61,50,0.18)] hover:bg-[#112D25] hover:border-[#112D25] active:bg-[#0D231C]",
  secondary:
    "bg-[#FFFFFF] text-[#171B19] border border-[#CCC8BD] shadow-[0_1px_2px_rgba(23,27,25,0.04)] hover:bg-[#EFEDE7] hover:border-[#9E998D] active:bg-[#E7E4DC]",
  outline:
    "bg-transparent text-[#171B19] border border-[#CCC8BD] hover:bg-[#FFFFFF] hover:border-[#183D32]",
  ghost:
    "bg-transparent text-[#434B47] border border-transparent hover:bg-[#EFEDE7] hover:text-[#171B19]",
  danger:
    "bg-[#9E342D] text-[#FFFFFF] border border-[#9E342D] hover:bg-[#822923] active:bg-[#6E221D]",
};

const SIZE_CLASSES: Record<NonNullable<ButtonProps["size"]>, string> = {
  sm: "h-8 px-3 text-xs font-medium rounded-md gap-1.5",
  md: "h-10 px-4 text-sm font-medium rounded-md gap-2",
  lg: "h-11 px-6 text-sm font-medium rounded-md gap-2",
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
