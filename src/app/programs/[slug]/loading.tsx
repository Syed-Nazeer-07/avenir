import React from "react";
import { Skeleton } from "@/components/ui/Card";

export default function ProgramLoading() {
  return (
    <div className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8 lg:px-12 space-y-6">
      <Skeleton className="h-5 w-64" />
      <div className="grid gap-6 lg:grid-cols-12">
        <Skeleton className="lg:col-span-8 h-64 rounded-xl" />
        <Skeleton className="lg:col-span-4 h-64 rounded-xl" />
      </div>
      <div className="grid gap-6 lg:grid-cols-12">
        <Skeleton className="lg:col-span-7 h-80 rounded-xl" />
        <Skeleton className="lg:col-span-5 h-80 rounded-xl" />
      </div>
    </div>
  );
}
