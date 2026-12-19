import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  Bell,
  Bookmark,
  CalendarClock,
  CheckCircle2,
  Compass,
  FileCheck2,
  FolderLock,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { getCurrentUser } from "@/lib/auth/session";
import { formatMoney } from "@/lib/currency/converter";
import { computeDeadlineState } from "@/lib/deadlines/calculator";
import {
  getAllEnrichedPrograms,
  getAllScholarships,
  getRecentlyViewedPrograms,
} from "@/lib/db/repositories/catalogue";
import {
  computeProfileCompletion,
  getUserProfile,
} from "@/lib/db/repositories/users";
import {
  listApplications,
  listRoadmapMilestones,
  listShortlists,
  listStudentDocuments,
} from "@/lib/db/repositories/workspace";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/auth?next=/dashboard");

  const [
    profile,
    shortlists,
    applications,
    documents,
    milestones,
    recentlyViewed,
    allPrograms,
    scholarships,
  ] = await Promise.all([
    getUserProfile(user.id),
    listShortlists(user.id),
    listApplications(user.id),
    listStudentDocuments(user.id),
    listRoadmapMilestones(user.id),
    getRecentlyViewedPrograms(user.id, 4),
    getAllEnrichedPrograms(),
    getAllScholarships(),
  ]);

  const completion = computeProfileCompletion(profile);
  const programMap = new Map(allPrograms.map((p) => [p.program.id, p]));

  const deadlineCandidates = new Map<
    string,
    {
      programId: string;
      universityName: string;
      universitySlug: string;
      programName: string;
      programSlug: string;
      source: "Application" | "Shortlist";
      deadlineIso: string | null;
      status: string;
    }
  >();

  for (const sl of shortlists) {
    const item = programMap.get(sl.programId);
    if (!item) continue;
    deadlineCandidates.set(item.program.id, {
      programId: item.program.id,
      universityName: item.university.shortName,
      universitySlug: item.university.slug,
      programName: item.program.name,
      programSlug: item.program.slug,
      source: "Shortlist",
      deadlineIso: item.program.applicationDeadline,
      status: item.program.applicationStatus,
    });
  }

  for (const app of applications) {
    const item = programMap.get(app.programId);
    if (!item) continue;
    deadlineCandidates.set(item.program.id, {
      programId: item.program.id,
      universityName: item.university.shortName,
      universitySlug: item.university.slug,
      programName: item.program.name,
      programSlug: item.program.slug,
      source: "Application",
      deadlineIso: app.deadlineOverride ?? item.program.applicationDeadline,
      status: item.program.applicationStatus,
    });
  }

  const upcomingDeadlines = [...deadlineCandidates.values()]
    .map((entry) => ({
      ...entry,
      calc: computeDeadlineState(entry.deadlineIso, entry.status),
    }))
    .sort((a, b) => {
      const da = a.calc.daysRemaining ?? 9999;
      const db = b.calc.daysRemaining ?? 9999;
      return da - db;
    })
    .slice(0, 5);

  const leadDays = profile?.notificationPreferences.leadDays ?? 14;
  const inAppAlertsEnabled = profile?.notificationPreferences.inAppDeadlines ?? true;
  const activeAlerts = inAppAlertsEnabled
    ? upcomingDeadlines.filter(
        (d) =>
          d.calc.daysRemaining !== null &&
          d.calc.daysRemaining >= 0 &&
          d.calc.daysRemaining <= leadDays,
      )
    : [];

  const submittedCount = applications.filter((a) =>
    ["submitted", "under_review", "interview", "offer_received", "enrolled"].includes(a.stage),
  ).length;
  const openTasksCount = applications.reduce(
    (sum, app) => sum + app.tasks.filter((t) => !t.completed).length,
    0,
  );

  const targetCountrySet = new Set(profile?.targetCountries ?? []);
  const relevantScholarships = scholarships
    .filter((s) => {
      const countryMatch = targetCountrySet.size === 0 || targetCountrySet.has(s.countrySlug);
      const degreeMatch =
        !profile?.preferredDegree || s.degreeLevels.includes(profile.preferredDegree);
      return countryMatch && degreeMatch;
    })
    .slice(0, 4);

  const nextActions: { title: string; detail: string; href: string; cta: string }[] = [];
  if (completion.percent < 100) {
    nextActions.push({
      title: `Complete your academic profile (${completion.percent}%)`,
      detail: `Missing: ${completion.missingLabels.slice(0, 3).join(", ")}.`,
      href: "/profile",
      cta: "Update profile",
    });
  } else {
    nextActions.push({
      title: "Review personalized Avenir Match alignments",
      detail: "Inspect explainable profile, budget, and prerequisite compatibility across 210 programs.",
      href: "/match",
      cta: "Open Avenir Match",
    });
  }
  if (shortlists.length === 0) {
    nextActions.push({
      title: "Build your initial university shortlist",
      detail: "Filter verified programs across 12 countries by tuition budget and entry rules.",
      href: "/discover",
      cta: "Explore programs",
    });
  } else if (applications.length === 0) {
    nextActions.push({
      title: "Promote a shortlisted program into Applications",
      detail: `You have ${shortlists.length} saved program(s) ready to track with checklists.`,
      href: "/shortlist",
      cta: "Open shortlist",
    });
  }
  if (openTasksCount > 0) {
    nextActions.push({
      title: `${openTasksCount} pending application checklist item(s)`,
      detail: "Review open tasks, referee confirmations, and application fee statuses.",
      href: "/applications",
      cta: "Manage tasks",
    });
  }
  if (milestones.length === 0 && (shortlists.length > 0 || applications.length > 0)) {
    nextActions.push({
      title: "Generate your admissions roadmap",
      detail: "Build chronological milestones aligned to your selected deadlines.",
      href: "/roadmap",
      cta: "Generate roadmap",
    });
  }
  if (documents.length === 0) {
    nextActions.push({
      title: "Organize private transcripts & score reports",
      detail: "Keep verified PDFs ready in your private student document vault.",
      href: "/documents",
      cta: "Upload documents",
    });
  }

  return (
    <AppShell
      user={user}
      title="Overview"
      subtitle={`Welcome back, ${user.fullName}`}
      actions={
        <div className="flex items-center gap-2">
          <Link href="/match">
            <Button variant="secondary" size="sm">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Avenir Match
            </Button>
          </Link>
          <Link href="/discover">
            <Button size="sm">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              Discover programs
            </Button>
          </Link>
        </div>
      }
    >
      <div className="space-y-6">
        {activeAlerts.length > 0 ? (
          <Card className="p-4 border-[#E5CFA2] bg-[#FCF7ED] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs text-[#705A34]">
              <Bell className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-semibold text-[#171B19]">
                  {activeAlerts.length} deadline alert{activeAlerts.length === 1 ? "" : "s"} within{" "}
                  {leadDays} days
                </p>
                <p className="text-[#4A524E] mt-0.5">
                  Next: {activeAlerts[0].universityName} — {activeAlerts[0].programName} (
                  {activeAlerts[0].calc.formattedDate})
                </p>
              </div>
            </div>
            <Link href="/roadmap" className="shrink-0">
              <Button variant="outline" size="sm">
                Open Journey & Alerts
              </Button>
            </Link>
          </Card>
        ) : null}

        {/* Top Metrics Strip */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-[#5B645F]">
              <span>Saved shortlist</span>
              <Bookmark className="h-3.5 w-3.5 text-[#183D32]" aria-hidden="true" />
            </div>
            <p className="font-mono text-2xl font-semibold text-[#171B19] tabular-nums">
              {shortlists.length}
            </p>
            <p className="text-[11px] text-[#4A524E]">
              <Link href="/shortlist" className="text-[#183D32] hover:underline">
                Manage notes & categories →
              </Link>
            </p>
          </Card>

          <Card className="p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-[#5B645F]">
              <span>Active applications</span>
              <FileCheck2 className="h-3.5 w-3.5 text-[#183D32]" aria-hidden="true" />
            </div>
            <p className="font-mono text-2xl font-semibold text-[#171B19] tabular-nums">
              {applications.length}
            </p>
            <p className="text-[11px] text-[#4A524E]">
              {submittedCount} submitted · {openTasksCount} open tasks
            </p>
          </Card>

          <Card className="p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-[#5B645F]">
              <span>Profile completion</span>
              <UserCheck className="h-3.5 w-3.5 text-[#183D32]" aria-hidden="true" />
            </div>
            <p className="font-mono text-2xl font-semibold text-[#171B19] tabular-nums">
              {completion.percent}%
            </p>
            <div className="h-1.5 w-full rounded-full bg-[#EFEDE7] overflow-hidden">
              <div
                className="h-full bg-[#183D32]"
                style={{ width: `${completion.percent}%` }}
              />
            </div>
          </Card>

          <Card className="p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-[#5B645F]">
              <span>Target intake</span>
              <CalendarClock className="h-3.5 w-3.5 text-[#705A34]" aria-hidden="true" />
            </div>
            <p className="text-lg font-semibold text-[#171B19] truncate pt-0.5">
              {profile?.targetIntake ?? "Not specified"}
            </p>
            <p className="text-[11px] text-[#4A524E] truncate">
              {profile?.preferredDegree
                ? `${profile.preferredDegree.toUpperCase()} · ${profile.fieldOfStudy ?? "Undecided field"}`
                : "Set degree target in Profile"}
            </p>
          </Card>
        </div>

        {/* Main Workspace Two-Column Grid */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-6">
            <Card className="p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-[#E2DFD7] pb-3">
                <div>
                  <h2 className="text-sm font-semibold text-[#171B19]">Upcoming deadlines</h2>
                  <p className="text-xs text-[#5B645F]">
                    Derived from your active applications and shortlisted programs
                  </p>
                </div>
                <Link href="/applications" className="text-xs font-medium text-[#183D32] hover:underline">
                  View tracker
                </Link>
              </div>

              {upcomingDeadlines.length === 0 ? (
                <p className="text-xs text-[#4A524E] py-4">
                  No deadlines tracked yet. Shortlist a program or start an application to monitor official cutoffs.
                </p>
              ) : (
                <div className="divide-y divide-[#E2DFD7]">
                  {upcomingDeadlines.map((item) => (
                    <div
                      key={item.programId}
                      className="py-3 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-[#171B19]">
                            {item.universityName}
                          </span>
                          <Badge tone={item.source === "Application" ? "forest" : "neutral"}>
                            {item.source}
                          </Badge>
                        </div>
                        <Link
                          href={`/programs/${item.programSlug}`}
                          className="text-xs text-[#4A524E] hover:text-[#183D32] truncate block mt-0.5"
                        >
                          {item.programName}
                        </Link>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="font-mono text-xs font-medium text-[#171B19]">
                          {item.calc.formattedDate}
                        </p>
                        <p
                          className={`text-[11px] font-medium ${
                            item.calc.urgency === "urgent"
                              ? "text-[#9E342D]"
                              : item.calc.urgency === "upcoming"
                                ? "text-[#7E5514]"
                                : "text-[#5B645F]"
                          }`}
                        >
                          {item.calc.label}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="p-5 space-y-4">
              <div className="border-b border-[#E2DFD7] pb-3">
                <h2 className="text-sm font-semibold text-[#171B19]">Recommended next actions</h2>
                <p className="text-xs text-[#5B645F]">
                  Prioritized steps based on your profile and application progress
                </p>
              </div>

              {nextActions.length === 0 ? (
                <div className="flex items-center gap-2 py-3 text-xs text-[#1D5C43]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    All core profile, checklist, and dossier items are actively organized.
                  </span>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {nextActions.map((act) => (
                    <div
                      key={act.title}
                      className="rounded-md border border-[#E2DFD7] bg-[#F7F6F2] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-0.5">
                        <p className="text-xs font-semibold text-[#171B19]">{act.title}</p>
                        <p className="text-xs text-[#4A524E]">{act.detail}</p>
                      </div>
                      <Link href={act.href} className="shrink-0">
                        <Button variant="secondary" size="sm">
                          {act.cta}
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </Button>
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <Card className="p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-[#E2DFD7] pb-3">
                <h2 className="text-sm font-semibold text-[#171B19]">Recently viewed programs</h2>
                <Link href="/discover" className="text-xs text-[#183D32] hover:underline">
                  Browse all
                </Link>
              </div>
              {recentlyViewed.length === 0 ? (
                <p className="text-xs text-[#4A524E]">
                  Programs you open in the directory will appear here for quick return.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {recentlyViewed.map(({ program, university }) => (
                    <Link
                      key={program.id}
                      href={`/programs/${program.slug}`}
                      className="block rounded-md border border-[#E2DFD7] p-3 hover:border-[#183D32] transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#171B19]">
                          {university.shortName}
                        </span>
                        <span className="font-mono text-[11px] text-[#4A524E]">
                          {formatMoney(program.tuitionAnnualAmount, program.currency)}
                        </span>
                      </div>
                      <p className="text-xs text-[#4A524E] mt-0.5 truncate">{program.name}</p>
                    </Link>
                  ))}
                </div>
              )}
            </Card>

            <Card className="p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-[#E2DFD7] pb-3">
                <div className="flex items-center gap-2">
                  <Award className="h-4 w-4 text-[#705A34]" aria-hidden="true" />
                  <h2 className="text-sm font-semibold text-[#171B19]">Relevant scholarships</h2>
                </div>
                <Link href="/scholarships" className="text-xs text-[#183D32] hover:underline">
                  View all
                </Link>
              </div>

              <div className="space-y-2.5">
                {relevantScholarships.map((sch) => (
                  <div
                    key={sch.id}
                    className="rounded-md border border-[#E2DFD7] bg-[#F7F6F2] p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#171B19]">{sch.name}</span>
                      <Badge tone={sch.fundingCoverage === "fully_funded" ? "verified" : "gold"}>
                        {sch.fundingCoverage.replace("_", " ")}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-[#4A524E] line-clamp-2">{sch.amountSummary}</p>
                    <a
                      href={sch.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#183D32] hover:underline"
                    >
                      Official link
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-5 flex items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <FolderLock className="h-4 w-4 text-[#183D32]" aria-hidden="true" />
                  <p className="text-sm font-semibold text-[#171B19]">Private documents</p>
                </div>
                <p className="text-xs text-[#4A524E]">
                  {documents.length} file{documents.length === 1 ? "" : "s"} stored securely
                </p>
              </div>
              <Link href="/documents">
                <Button variant="secondary" size="sm">
                  Open vault
                </Button>
              </Link>
            </Card>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
