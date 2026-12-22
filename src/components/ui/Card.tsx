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
        "rounded-xl border border-hairline shadow-[0_1px_3px_rgba(25,29,34,0.045)]",
        muted ? "bg-workspace" : "bg-white",
        interactive &&
          "transition-colors duration-150 hover:border-hairline-strong hover:shadow-[0_4px_14px_rgba(24,24,24,0.05)]",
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
        "rounded-xl border border-dashed border-hairline-strong bg-white/80 px-6 py-12 text-center",
        className,
      )}
    >
      {icon ? (
        <div className="mx-auto mb-3 flex h-8 w-8 items-center justify-center text-ink-secondary">
          {icon}
        </div>
      ) : null}
      <h3 className="text-base font-semibold text-ink">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-ink-secondary leading-relaxed">{description}</p>
      {action ? <div className="mt-5 flex justify-center gap-3">{action}</div> : null}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("rounded-md bg-[#EFF1F3]", className)} aria-hidden="true" />;
}
