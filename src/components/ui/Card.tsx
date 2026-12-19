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
        "rounded-lg border border-[#E2DFD7] shadow-[0_1px_2px_rgba(23,27,25,0.03)]",
        muted ? "bg-[#EFEDE7]/65" : "bg-[#FFFFFF]",
        interactive &&
          "transition-all duration-150 hover:border-[#BDB8AC] hover:shadow-[0_4px_14px_rgba(23,27,25,0.05)]",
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
        "rounded-lg border border-dashed border-[#CCC8BD] bg-[#FFFFFF]/80 px-6 py-12 text-center",
        className,
      )}
    >
      {icon ? (
        <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-md border border-[#E2DFD7] bg-[#F7F6F2] text-[#434B47]">
          {icon}
        </div>
      ) : null}
      <h3 className="text-base font-semibold text-[#171B19]">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-[#434B47] leading-relaxed">{description}</p>
      {action ? <div className="mt-5 flex justify-center gap-3">{action}</div> : null}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-md bg-[#E8E5DC]", className)} aria-hidden="true" />;
}
