import React from "react";
import { getCurrentUser } from "@/lib/auth/session";
import { AppShell } from "@/components/layout/AppShell";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";

/**
 * Renders public browsing experiences inside the full SaaS workspace shell for
 * signed-in users and inside the clean editorial header/footer for visitors.
 */
export async function WorkspaceOrPublicShell({
  title,
  subtitle,
  activePath,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  activePath: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  if (user) {
    return (
      <AppShell user={user} title={title} subtitle={subtitle} actions={actions}>
        {children}
      </AppShell>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-workspace">
      <SiteHeader user={null} activePath={activePath} />
      <main className="flex-1 mx-auto w-full max-w-[1440px] px-5 py-8 sm:px-8 lg:px-12">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
