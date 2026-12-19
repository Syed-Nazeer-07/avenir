import React from "react";
import { Skeleton } from "@/components/ui/Card";

export default function DiscoverLoading() {
  return (
    <div className="mx-auto max-w-[1600px] px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Skeleton className="h-10 w-full sm:w-96" />
        <div className="flex gap-2">
          <Skeleton className="h-10 w-36" />
          <Skeleton className="h-10 w-28" />
        </div>
      </div>

      <div className="flex flex-col xl:flex-row gap-6">
        <aside className="hidden xl:block w-72 shrink-0 space-y-4">
          <Skeleton className="h-[520px] w-full rounded-lg" />
        </aside>
        <div className="flex-1 grid gap-4 md:grid-cols-2">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} className="h-56 w-full rounded-lg" />
          ))}
        </div>
      </div>
    </div>
  );
}
