import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { AdminStewardshipConsole } from "@/components/admin/AdminStewardshipConsole";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { getCurrentUser } from "@/lib/auth/session";
import { getLatestFxSyncRun } from "@/lib/currency/sync";
import { getAdminDashboardStats } from "@/lib/db/repositories/admin";
import {
  getAllEnrichedPrograms,
  getAllUniversities,
  getExchangeRates,
} from "@/lib/db/repositories/catalogue";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/auth?next=/admin");

  if (user.role !== "admin") {
    return (
      <AppShell user={user} title="Access Restricted" subtitle="Administrator permissions required">
        <Card className="mx-auto max-w-lg p-8 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F8E9E8] text-[#9E342D]">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="font-serif text-2xl text-[#111827]">Administrator role required</h2>
          <p className="text-sm text-[#4C5A70]">
            Your account ({user.email}) holds student workspace access. Catalogue stewardship edits
            are restricted to designated data stewards.
          </p>
          <div className="pt-2">
            <Link href="/dashboard">
              <Button>Return to dashboard</Button>
            </Link>
          </div>
        </Card>
      </AppShell>
    );
  }

  const [stats, universities, programs, rates, latestFxSync] = await Promise.all([
    getAdminDashboardStats(),
    getAllUniversities(),
    getAllEnrichedPrograms(),
    getExchangeRates(),
    getLatestFxSyncRun(),
  ]);

  return (
    <AppShell
      user={user}
      title="Data Stewardship"
      subtitle="Verify, audit, and maintain official university records"
    >
      <AdminStewardshipConsole
        initialStats={stats}
        universities={universities}
        initialPrograms={programs}
        initialRateDate={rates.USD.rateDate}
        initialFxSync={latestFxSync}
      />
    </AppShell>
  );
}
