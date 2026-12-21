"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";

export type PublicUser = { id: string; fullName: string; role: string };
const PublicSessionContext = createContext<PublicUser | null>(null);

/** Keep public marketing HTML static. Only the account controls check the session. */
export function PublicSessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    async function resolve() {
      try {
        const response = await fetch("/api/auth/session?summary=1", {
          cache: "no-store", signal: controller.signal,
        });
        if (!response.ok) return;
        const { user } = await response.json();
        if (!controller.signal.aborted) setUser(user ?? null);
      } catch {
        // Account controls remain safe for anonymous visitors when the check is unavailable.
      }
    }
    void resolve();
    // Re-check when returning to a cached homepage after login/logout.
    window.addEventListener("pageshow", resolve);
    return () => {
      controller.abort();
      window.removeEventListener("pageshow", resolve);
    };
  }, []);

  return <PublicSessionContext.Provider value={user}>{children}</PublicSessionContext.Provider>;
}

export function usePublicSession() {
  return useContext(PublicSessionContext);
}

export function HomeAccountLink({ className, signedOutLabel, signedInLabel = "Open your workspace", children }: {
  className?: string; signedOutLabel: string; signedInLabel?: string; children?: ReactNode;
}) {
  const user = usePublicSession();
  return <Link href={user ? "/dashboard" : "/auth?mode=register"} prefetch={false} className={className}>{user ? signedInLabel : signedOutLabel}{children}</Link>;
}
