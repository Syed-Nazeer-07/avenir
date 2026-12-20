import React from "react";
import { cn } from "@/lib/utils/cn";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
  muted?: boolean;
}

export function Card({ interactive = false, muted = false, className, children, ...props }: CardProps) {
  return (
    <div
      className={cn(
        "rounded-xl border border-[#E2E2DF] shadow-[0_1px_2px_rgba(24,24,24,0.03)]",
        muted ? "bg-[#F0F0EE]/65" : "bg-[#FFFFFF]",
        interactive &&
          "transition-colors duration-150 hover:border-[#C3C3BF] hover:shadow-[0_4px_14px_rgba(24,24,24,0.05)]",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border border-dashed border-[#CDCDCA] bg-[#FFFFFF]/80 px-6 py-12 text-center",
        className,
      )}
    >
      {icon ? (
        <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-md border border-[#E2E2DF] bg-[#F7F7F5] text-[#494949]">
          {icon}
        </div>
      ) : null}
      <h3 className="text-base font-semibold text-[#191919]">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-[#494949] leading-relaxed">{description}</p>
      {action ? <div className="mt-5 flex justify-center gap-3">{action}</div> : null}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-md bg-[#E8E8E4]", className)} aria-hidden="true" />;
}
