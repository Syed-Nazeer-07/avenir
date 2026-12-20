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
        "rounded-xl border border-[#DEE4ED] shadow-[0_1px_2px_rgba(17,24,39,0.03)]",
        muted ? "bg-[#EFF3F8]/65" : "bg-[#FFFFFF]",
        interactive &&
          "transition-all duration-150 hover:border-[#B5C2D5] hover:shadow-[0_4px_14px_rgba(17,24,39,0.05)]",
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
        "rounded-xl border border-dashed border-[#C9D2E0] bg-[#FFFFFF]/80 px-6 py-12 text-center",
        className,
      )}
    >
      {icon ? (
        <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-md border border-[#DEE4ED] bg-[#F7F9FC] text-[#46546A]">
          {icon}
        </div>
      ) : null}
      <h3 className="text-base font-semibold text-[#111827]">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-[#46546A] leading-relaxed">{description}</p>
      {action ? <div className="mt-5 flex justify-center gap-3">{action}</div> : null}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-md bg-[#E2E8F1]", className)} aria-hidden="true" />;
}
