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
        "rounded-xl border border-[#DDD8DF] shadow-[0_2px_5px_rgba(27,23,32,0.035)]",
        muted ? "bg-[#F6F5F7]" : "bg-[#FFFFFF]",
        interactive &&
          "transition-colors duration-150 hover:border-[#B7AEBB] hover:shadow-[0_4px_14px_rgba(24,24,24,0.05)]",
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
        "rounded-xl border border-dashed border-[#C6C0C9] bg-[#FFFFFF]/80 px-6 py-12 text-center",
        className,
      )}
    >
      {icon ? (
        <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-md border border-[#DDD8DF] bg-[#F6F5F7] text-[#3E3843]">
          {icon}
        </div>
      ) : null}
      <h3 className="text-base font-semibold text-[#1B1720]">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-[#3E3843] leading-relaxed">{description}</p>
      {action ? <div className="mt-5 flex justify-center gap-3">{action}</div> : null}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("rounded-md bg-[#EDE7EC]", className)} aria-hidden="true" />;
}
