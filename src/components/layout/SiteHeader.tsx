"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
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
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const navItems = [
    { label: "Discover", href: "/discover" },
    { label: "Explore Map", href: "/explore" },
    { label: "Compare", href: "/compare" },
    { label: "Destinations", href: "/destinations" },
    { label: "Scholarships", href: "/scholarships" },
  ];

  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full transition-all duration-200",
        scrolled
          ? "border-b border-[#DEE4ED] bg-[#FFFFFF]/94 backdrop-blur-md shadow-[0_1px_6px_rgba(17,24,39,0.03)]"
          : "border-b border-[#DEE4ED]/50 bg-[#FFFFFF]/88 backdrop-blur-xs",
      )}
    >
      <div className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-12">
        <Link href="/" aria-label="Avenir home" className="shrink-0">
          <AvenirLogo size="md" />
        </Link>

        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-7">
          {navItems.map((item) => {
            const isActive =
              item.href !== "/#journey" &&
              (activePath === item.href || activePath.startsWith(`${item.href}/`));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative py-1 text-sm font-medium transition-colors",
                  isActive ? "text-[#244FD1]" : "text-[#46546A] hover:text-[#111827]",
                )}
              >
                {item.label}
                {isActive ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[2px] h-[2px] rounded-full bg-[#244FD1]"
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
                className="px-3 py-2 text-sm font-medium text-[#111827] hover:text-[#244FD1] transition-colors"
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
          className="lg:hidden rounded-md p-2 text-[#111827] hover:bg-[#EFF3F8]"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen ? (
        <div className="lg:hidden border-t border-[#DEE4ED] bg-[#F7F9FC] px-5 py-4 space-y-3">
          <nav aria-label="Mobile navigation" className="flex flex-col space-y-1.5">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-md px-2.5 py-2 text-sm font-medium text-[#111827] hover:bg-[#EFF3F8]"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="flex flex-col gap-2 pt-3 border-t border-[#DEE4ED]">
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
