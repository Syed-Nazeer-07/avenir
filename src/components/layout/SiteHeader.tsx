"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Menu, X } from "lucide-react";
import { AvenirLogo } from "@/components/brand/AvenirLogo";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils/cn";

export function SiteHeader({
  user,
  activePath = "/",
}: {
  user: { id: string; fullName: string; role: string } | null;
  activePath?: string;
}) {
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { label: "Discover", href: "/discover" },
    { label: "Explore Map", href: "/explore" },
    { label: "Compare", href: "/compare" },
    { label: "Destinations", href: "/destinations" },
    { label: "Scholarships", href: "/scholarships" },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#DDD8DF] bg-white">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between px-5 sm:px-8 lg:px-12">
        <Link href="/" aria-label="Avenir home" className="shrink-0">
          <AvenirLogo size="md" />
        </Link>

        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-6">
          {navItems.map((item) => {
            const isActive =
              (activePath === item.href || activePath.startsWith(`${item.href}/`));
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={item.href === "/discover" ? true : false}
                onMouseEnter={() => router.prefetch(item.href)}
                onFocus={() => router.prefetch(item.href)}
                className={cn(
                  "relative py-1.5 text-sm font-semibold transition-colors",
                  isActive ? "text-[#8A263F]" : "text-[#3E3843] hover:text-[#1B1720]",
                )}
              >
                {item.label}
                {isActive ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[2px] h-[2px] rounded-full bg-[#8A263F]"
                  />
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="hidden lg:flex items-center gap-3">
          {user ? (
            <Link href="/dashboard">
              <Button size="sm">Open workspace</Button>
            </Link>
          ) : (
            <>
              <Link
                href="/auth"
                className="px-3 py-2 text-sm font-semibold text-[#1B1720] hover:text-[#8A263F] transition-colors"
              >
                Sign in
              </Link>
              <Link href="/auth?mode=register">
                <Button size="sm">Get started</Button>
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="lg:hidden rounded-md p-2 text-[#1B1720] hover:bg-[#F0EDF1]"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen ? (
        <div className="lg:hidden border-t border-[#DDD8DF] bg-[#F6F5F7] px-5 py-4 space-y-3">
          <nav aria-label="Mobile navigation" className="flex flex-col space-y-1.5">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                prefetch={false}
                onMouseEnter={() => router.prefetch(item.href)}
                onFocus={() => router.prefetch(item.href)}
                onClick={() => setMobileOpen(false)}
                className="rounded-md px-2.5 py-2 text-sm font-medium text-[#1B1720] hover:bg-[#F0EDF1]"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="flex flex-col gap-2 pt-3 border-t border-[#DDD8DF]">
            {user ? (
              <Link href="/dashboard" onClick={() => setMobileOpen(false)}>
                <Button className="w-full">Open workspace</Button>
              </Link>
            ) : (
              <>
                <Link href="/auth" onClick={() => setMobileOpen(false)}>
                  <Button variant="secondary" className="w-full">
                    Sign in
                  </Button>
                </Link>
                <Link href="/auth?mode=register" onClick={() => setMobileOpen(false)}>
                  <Button className="w-full">Get started</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
