import React from "react";
import { redirect } from "next/navigation";
import { ApplicationsWorkspace } from "@/components/applications/ApplicationsWorkspace";
import { AppShell } from "@/components/layout/AppShell";
import { getCurrentUser } from "@/lib/auth/session";
import { getAllEnrichedPrograms } from "@/lib/db/repositories/catalogue";
import {
  listApplications,
  listStudentDocuments,
} from "@/lib/db/repositories/workspace";

export default async function ApplicationsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/auth?next=/applications");

  const [applications, programs, documents] = await Promise.all([
    listApplications(user.id),
    getAllEnrichedPrograms(),
    listStudentDocuments(user.id),
  ]);

  return (
    <AppShell
      user={user}
      title="Applications"
      subtitle="Manage submission stages, deadlines, fees, and document tasks"
    >
      <ApplicationsWorkspace
        initialApplications={applications}
        programs={programs}
        documents={documents}
      />
    </AppShell>
  );
}
