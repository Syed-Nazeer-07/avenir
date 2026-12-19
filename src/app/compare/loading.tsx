import React from "react";
import { Skeleton } from "@/components/ui/Card";

export default function CompareLoading() {
  return (
    <div className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8 lg:px-12 space-y-6">
      <div className="space-y-2 border-b border-[#E2DFD7] pb-5">
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-9 w-80" />
      </div>
      <Skeleton className="h-16 w-full rounded-lg" />
      <Skeleton className="h-[440px] w-full rounded-lg" />
    </div>
  );
}
