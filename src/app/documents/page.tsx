import React from "react";
import { redirect } from "next/navigation";
import { getDocumentStoragePolicy } from "@/lib/storage/mode";
import { DocumentVault } from "@/components/documents/DocumentVault";
import { AppShell } from "@/components/layout/AppShell";
import { getCurrentUser } from "@/lib/auth/session";
import { getAllEnrichedPrograms } from "@/lib/db/repositories/catalogue";
import {
  listApplications,
  listStudentDocuments,
} from "@/lib/db/repositories/workspace";

export default async function DocumentsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/auth?next=/documents");

  const [documents, applications, programs] = await Promise.all([
    listStudentDocuments(user.id),
    listApplications(user.id),
    getAllEnrichedPrograms(),
  ]);

  return (
    <AppShell
      user={user}
      title="Documents"
      subtitle="Private storage for transcripts, statements, score reports, and application files"
    >
      <DocumentVault
        initialDocuments={documents}
        applications={applications}
        programs={programs}
        storagePolicy={getDocumentStoragePolicy()}
      />
    </AppShell>
  );
}
