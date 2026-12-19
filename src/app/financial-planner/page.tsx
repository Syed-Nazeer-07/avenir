import React from "react";
import { redirect } from "next/navigation";
import { FinancialPlannerWorkbench } from "@/components/finance/FinancialPlannerWorkbench";
import { AppShell } from "@/components/layout/AppShell";
import { getCurrentUser } from "@/lib/auth/session";
import {
  getAllEnrichedPrograms,
  getExchangeRates,
} from "@/lib/db/repositories/catalogue";
import { getUserProfile } from "@/lib/db/repositories/users";
import { listFinancialPlans } from "@/lib/db/repositories/workspace";

export default async function FinancialPlannerPage({
  searchParams,
}: {
  searchParams: Promise<{ program?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/auth?next=/financial-planner");

  const [params, profile, plans, programs, rates] = await Promise.all([
    searchParams,
    getUserProfile(user.id),
    listFinancialPlans(user.id),
    getAllEnrichedPrograms(),
    getExchangeRates(),
  ]);

  return (
    <AppShell
      user={user}
      title="Cost Estimator"
      subtitle="Transparent financial planning distinguishing confirmed fees from living estimates"
    >
      <FinancialPlannerWorkbench
        initialPlans={plans}
        programs={programs}
        rates={rates}
        budgetAmountUsd={profile?.budgetAmountUsd ?? null}
        initialProgramId={params.program}
      />
    </AppShell>
  );
}
