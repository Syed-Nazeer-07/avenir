import React from "react";
import { Skeleton } from "@/components/ui/Card";

export default function ExploreLoading() {
  return (
    <div className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8 lg:px-12 space-y-6">
      <div className="space-y-2 border-b border-[#E2DFD7] pb-5">
        <Skeleton className="h-4 w-44" />
        <Skeleton className="h-9 w-64" />
      </div>
      <Skeleton className="h-20 w-full rounded-lg" />
      <div className="grid gap-6 xl:grid-cols-12">
        <Skeleton className="xl:col-span-8 h-[460px] rounded-lg" />
        <Skeleton className="xl:col-span-4 h-[460px] rounded-lg" />
      </div>
    </div>
  );
}
