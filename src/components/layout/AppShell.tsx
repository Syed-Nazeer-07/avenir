"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Award,
  Bookmark,
  Calculator,
  CalendarClock,
  Compass,
  Database,
  FileCheck2,
  FolderLock,
  GitCompare,
  Globe2,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Search,
  Settings,
  ShieldAlert,
  Target,
  X,
} from "lucide-react";
import { AvenirLogo } from "@/components/brand/AvenirLogo";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils/cn";

export interface AppShellUser {
  id: string;
  email: string;
  fullName: string;
  role: "student" | "admin";
}

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: "Workspace",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      { label: "Avenir Match", href: "/match", icon: Target },
      { label: "My Shortlist", href: "/shortlist", icon: Bookmark },
      { label: "Eligibility", href: "/eligibility", icon: ShieldAlert },
    ],
  },
  {
    label: "Discovery",
    items: [
      { label: "Discover", href: "/discover", icon: Compass },
      { label: "Explore Map", href: "/explore", icon: MapPin },
      { label: "Destinations", href: "/destinations", icon: Globe2 },
      { label: "Compare", href: "/compare", icon: GitCompare },
      { label: "Scholarships", href: "/scholarships", icon: Award },
    ],
  },
  {
    label: "Admissions & Account",
    items: [
      { label: "Applications", href: "/applications", icon: FileCheck2 },
      { label: "Cost Estimator", href: "/financial-planner", icon: Calculator },
      { label: "Documents", href: "/documents", icon: FolderLock },
      { label: "Roadmap", href: "/roadmap", icon: CalendarClock },
      { label: "Profile & Settings", href: "/profile", icon: Settings },
    ],
  },
];

export function AppShell({
  user,
  title,
  subtitle,
  actions,
  children,
}: {
  user: AppShellUser;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const quickSearchRef = useRef<HTMLInputElement>(null);

  const groups: NavGroup[] =
    user.role === "admin"
      ? [
          ...NAV_GROUPS.slice(0, 2),
          {
            ...NAV_GROUPS[2],
            items: [
              ...NAV_GROUPS[2].items,
              { label: "Data Stewardship", href: "/admin", icon: Database },
            ],
          },
        ]
      : NAV_GROUPS;

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (
        tag === "input" ||
        tag === "textarea" ||
        tag === "select" ||
        target?.isContentEditable
      ) {
        return;
      }
      e.preventDefault();
      quickSearchRef.current?.focus();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  async function handleSignOut() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/auth");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  function handleQuickSearch(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = quickQuery.trim();
    router.push(trimmed ? `/discover?q=${encodeURIComponent(trimmed)}` : "/discover");
  }

  const sidebarContent = (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-5">
        <Link href="/" aria-label="Avenir home">
          <AvenirLogo tone="light" size="md" />
        </Link>
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={() => setMobileNavOpen(false)}
          className="lg:hidden rounded p-1 text-white hover:bg-white/10"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="shrink-0 border-b border-white/10 px-3 py-3">
        <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/10 p-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{user.fullName}</p>
            <p className="truncate text-xs text-[#D3C9D5]">{user.email}</p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label="Sign out"
            title="Sign out"
            loading={loggingOut}
            onClick={handleSignOut}
            className="h-10 w-10 shrink-0 !border-white/10 !px-0 !text-white hover:!bg-white/15 hover:!text-white"
          >
            {!loggingOut && <LogOut className="h-[18px] w-[18px]" aria-hidden="true" />}
          </Button>
        </div>
      </div>

      <nav aria-label="Workspace navigation" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4 space-y-5">
        {groups.map((group) => (
          <div key={group.label}>
            <p className="px-3 pb-2 text-xs font-semibold text-[#C3BAC6]">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href ||
                  (item.href !== "/" && pathname.startsWith(`${item.href}/`));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch={false}
                    onMouseEnter={() => router.prefetch(item.href)}
                    onFocus={() => router.prefetch(item.href)}
                    onClick={() => setMobileNavOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-semibold transition-colors",
                      active
                        ? "bg-[#8A263F] text-white font-bold"
                        : "text-[#E8E2E9] hover:bg-white/10 hover:text-white",
                    )}
                  >
                    <Icon
                      className={cn("h-4 w-4 shrink-0", active ? "text-white" : "text-[#C3BAC6]")}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F6F5F7] flex">
      {/* Desktop Rail */}
      <aside className="hidden lg:block w-60 shrink-0 border-r border-[#221C25] bg-[#221C25] sticky top-0 h-dvh overflow-hidden">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#1B1720]/40"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[82vw] bg-[#221C25] h-full border-r border-[#221C25] overflow-hidden">
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      {/* Main Content Canvas */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 border-b border-[#DDD8DF] bg-[#FFFFFF] ">
          <div className="mx-auto flex min-h-16 max-w-[1600px] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2.5 sm:flex-nowrap sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                aria-label="Open workspace navigation"
                onClick={() => setMobileNavOpen(true)}
                className="lg:hidden rounded-md p-2 text-[#1B1720] hover:bg-[#F0EDF1]"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="text-base sm:text-xl font-bold tracking-tight text-[#1B1720] truncate">
                  {title}
                </h1>
                {subtitle ? (
                  <p className="hidden sm:block text-xs text-[#56505A] truncate">{subtitle}</p>
                ) : null}
              </div>
            </div>

            <div className="flex max-w-full flex-wrap items-center gap-2 sm:shrink-0 sm:flex-nowrap">
              <form onSubmit={handleQuickSearch} className="hidden xl:flex items-center relative">
                <Search
                  className="h-3.5 w-3.5 text-[#56505A] absolute left-3 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  ref={quickSearchRef}
                  type="search"
                  aria-label="Quick program search"
                  placeholder="Search directory (press /)"
                  value={quickQuery}
                  onChange={(e) => setQuickQuery(e.target.value)}
                  className="h-10 w-56 xl:w-64 rounded-md border border-[#DDD8DF] bg-[#FFFFFF] pl-8 pr-3 text-xs text-[#1B1720] placeholder:text-[#56505A] focus:border-[#8A263F]"
                />
              </form>
              {actions}
            </div>
          </div>
        </header>

        <main className="flex-1 mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
