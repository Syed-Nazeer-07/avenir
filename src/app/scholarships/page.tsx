import React from "react";
import { WorkspaceOrPublicShell } from "@/components/layout/WorkspaceOrPublicShell";
import { ScholarshipsCatalog } from "@/components/scholarships/ScholarshipsCatalog";
import { getAllCountries, getAllScholarships } from "@/lib/db/repositories/catalogue";

export default async function ScholarshipsPage() {
  const [scholarships, countries] = await Promise.all([
    getAllScholarships(),
    getAllCountries(),
  ]);

  return (
    <WorkspaceOrPublicShell
      title="Scholarships"
      subtitle="Verified national and university funding awards across destinations"
      activePath="/scholarships"
    >
      <ScholarshipsCatalog scholarships={scholarships} countries={countries} />
    </WorkspaceOrPublicShell>
  );
}
