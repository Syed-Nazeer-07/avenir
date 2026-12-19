import React from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { ShortlistManager } from "@/components/shortlist/ShortlistManager";
import { getCurrentUser } from "@/lib/auth/session";
import { getAllEnrichedPrograms } from "@/lib/db/repositories/catalogue";
import {
  listShortlistCategories,
  listShortlists,
} from "@/lib/db/repositories/workspace";

export default async function ShortlistPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/auth?next=/shortlist");

  const [items, categories, programs] = await Promise.all([
    listShortlists(user.id),
    listShortlistCategories(user.id),
    getAllEnrichedPrograms(),
  ]);

  return (
    <AppShell
      user={user}
      title="My Shortlist"
      subtitle="Categorized target programs, priorities, and notes"
    >
      <ShortlistManager
        initialItems={items}
        initialCategories={categories}
        programs={programs}
      />
    </AppShell>
  );
}
