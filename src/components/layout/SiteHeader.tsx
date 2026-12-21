"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { AvenirLogo } from "@/components/brand/AvenirLogo";
import { usePublicSession } from "@/components/layout/PublicSession";
import { cn } from "@/lib/utils/cn";

const NAV_ITEMS = [
  { label: "Home", href: "/" }, { label: "Discover", href: "/discover" },
  { label: "Explore Map", href: "/explore" }, { label: "Compare", href: "/compare" },
  { label: "Destinations", href: "/destinations" }, { label: "Scholarships", href: "/scholarships" },
];

export function SiteHeader({ user: serverUser, activePath = "/" }: {
  user: { id: string; fullName: string; role: string } | null; activePath?: string;
}) {
  const router = useRouter();
  const clientUser = usePublicSession();
  const user = serverUser ?? clientUser;
  const [mobileOpen, setMobileOpen] = useState(false);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (hoverTimer.current) clearTimeout(hoverTimer.current); }, []);
  function clearIntent() { if (hoverTimer.current) clearTimeout(hoverTimer.current); }
  function prefetchOnIntent(href: string) {
    clearIntent();
    if (href !== activePath) hoverTimer.current = setTimeout(() => router.prefetch(href), 120);
  }
  function isActive(href: string) {
    return href === "/" ? activePath === "/" : activePath === href || activePath.startsWith(href + "/");
  }
  return (
    <header className="sticky top-0 z-40 w-full border-b border-hairline bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-[68px] max-w-[1440px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-10">
        <Link href="/" aria-label="Avenir home" className="shrink-0 transition-opacity hover:opacity-80" prefetch={false}><AvenirLogo size="md" /></Link>
        <nav aria-label="Primary navigation" className="hidden lg:flex min-w-0 items-center gap-0.5">
          {NAV_ITEMS.map(item => (
            <Link key={item.href} href={item.href} prefetch={false}
              onMouseEnter={() => prefetchOnIntent(item.href)} onMouseLeave={clearIntent} onFocus={() => prefetchOnIntent(item.href)} onBlur={clearIntent}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={cn("site-nav-link whitespace-nowrap rounded-lg px-2.5 py-3 text-[13px] font-semibold transition-colors xl:px-3 xl:text-sm", isActive(item.href) ? "text-forest" : "text-ink-secondary hover:text-ink")}>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="hidden lg:flex min-w-[172px] justify-end items-center gap-2">
          {user ? <Link href="/dashboard" prefetch={false} className="inline-flex h-10 items-center gap-2 rounded-lg bg-forest px-4 text-sm font-semibold text-white transition-colors hover:bg-forest-hover">Open workspace <ArrowUpRight size={15} /></Link> : <>
            <Link href="/auth" prefetch={false} className="rounded-lg px-3 py-2 text-sm font-semibold text-ink transition-colors hover:text-forest">Sign in</Link>
            <Link href="/auth?mode=register" prefetch={false} className="inline-flex h-10 items-center rounded-lg bg-forest px-4 text-sm font-semibold text-white transition-colors hover:bg-forest-hover">Get started</Link>
          </>}
        </div>
        <button type="button" aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"} aria-expanded={mobileOpen} aria-controls={mobileOpen ? "mobile-site-menu" : undefined} onClick={() => setMobileOpen(v => !v)} className="lg:hidden rounded-lg border border-hairline p-2.5 text-ink hover:bg-canvas">
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>
      {mobileOpen ? (
        <div id="mobile-site-menu" className="mobile-nav-enter absolute left-0 right-0 top-full lg:hidden border-b border-hairline bg-white px-5 py-4 shadow-lg">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {NAV_ITEMS.map(item => <Link key={item.href} href={item.href} prefetch={false} onClick={() => setMobileOpen(false)} aria-current={isActive(item.href) ? "page" : undefined} className={cn("rounded-lg px-3 py-3 text-sm font-semibold transition-colors", isActive(item.href) ? "bg-forest-soft text-forest" : "text-ink hover:bg-canvas")}>{item.label}</Link>)}
          </nav>
          <div className="mt-4 grid gap-2 border-t border-hairline pt-4">
            {user ? <Link href="/dashboard" prefetch={false} onClick={() => setMobileOpen(false)} className="rounded-lg bg-forest px-4 py-3 text-center text-sm font-semibold text-white">Open workspace</Link> : <>
              <Link href="/auth" prefetch={false} onClick={() => setMobileOpen(false)} className="rounded-lg border border-hairline px-4 py-3 text-center text-sm font-semibold text-ink">Sign in</Link>
              <Link href="/auth?mode=register" prefetch={false} onClick={() => setMobileOpen(false)} className="rounded-lg bg-forest px-4 py-3 text-center text-sm font-semibold text-white">Get started</Link>
            </>}
          </div>
        </div>
      ) : null}
    </header>
  );
}
