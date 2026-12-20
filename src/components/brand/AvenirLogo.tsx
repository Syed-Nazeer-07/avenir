import React from "react";
import { cn } from "@/lib/utils/cn";

export interface AvenirLogoProps {
  variant?: "lockup" | "mark" | "wordmark";
  tone?: "dark" | "light";
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizes = { sm: "text-xl", md: "text-[1.65rem]", lg: "text-3xl" };

export function AvenirLogo({ variant = "lockup", tone = "dark", size = "md", className }: AvenirLogoProps) {
  return (
    <span className={cn("inline-flex items-center font-bold leading-none tracking-[-0.065em] select-none", sizes[size], tone === "light" ? "text-white" : "text-[#191919]", className)}>
      {variant === "mark" ? "a." : "avenir."}
    </span>
  );
}
