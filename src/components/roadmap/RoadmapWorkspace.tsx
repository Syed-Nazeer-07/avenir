"use client";

import React, { useMemo, useState } from "react";
import {
  Bell,
  Calendar,
  CalendarClock,
  CheckCircle2,
  Clock,
  Download,
  ListChecks,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import {
  buildRoadmapIcs,
  milestonesToCalendarEvents,
  RoadmapCalendar,
} from "@/components/roadmap/RoadmapCalendar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, EmptyState } from "@/components/ui/Card";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/Dialog";
import { Input, NativeSelect, Textarea } from "@/components/ui/Input";
import type { EnrichedProgram } from "@/lib/db/repositories/catalogue";
import type { NotificationDeliveryRecord } from "@/lib/notifications/dispatcher";
import type {
  ApplicationRecord,
  MilestoneCategory,
  NotificationPreferences,
  RoadmapMilestone,
} from "@/types/domain";

const CATEGORY_LABELS: Record<MilestoneCategory, string> = {
  academic_preparation: "Academic Preparation",
  standardized_tests: "Standardized Tests",
  language_examinations: "Language Examinations",
  university_research: "University Research",
  document_preparation: "Document Preparation",
  scholarship_applications: "Scholarship Applications",
  university_applications: "University Applications",
  interviews: "Interviews",
  visa_preparation: "Visa Preparation",
  pre_departure_planning: "Pre-departure Planning",
};

export function RoadmapWorkspace({
  initialMilestones,
  initialNotificationPrefs = { inAppDeadlines: true, emailDeadlines: false, leadDays: 14 },
  applications = [],
  programs = [],
  initialNotifications = [],
}: {
  initialMilestones: RoadmapMilestone[];
  initialNotificationPrefs?: NotificationPreferences;
  applications?: ApplicationRecord[];
  programs?: EnrichedProgram[];
  initialNotifications?: NotificationDeliveryRecord[];
}) {
  const [milestones, setMilestones] = useState<RoadmapMilestone[]>(initialMilestones);
  const [notifications, setNotifications] = useState<NotificationDeliveryRecord[]>(initialNotifications);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"timeline" | "calendar" | "alerts">("timeline");
  const [generating, setGenerating] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);

  const [newCategory, setNewCategory] = useState<MilestoneCategory>("document_preparation");
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newDueDate, setNewDueDate] = useState("");
  const [creating, setCreating] = useState(false);

  const [notifPrefs, setNotifPrefs] = useState<NotificationPreferences>(initialNotificationPrefs);
  const [savingNotif, setSavingNotif] = useState(false);
  const [notifMessage, setNotifMessage] = useState<string | null>(null);

  const programMap = useMemo(
    () => new Map(programs.map((p) => [p.program.id, p])),
    [programs],
  );

  const filtered = useMemo(
    () =>
      categoryFilter === "all"
        ? milestones
        : milestones.filter((m) => m.category === categoryFilter),
    [milestones, categoryFilter],
  );

  const applicationDeadlineEvents = useMemo(() => {
    const out: { id: string; title: string; date: string; status: string }[] = [];
    for (const app of applications) {
      const enriched = programMap.get(app.programId);
      const due = app.deadlineOverride ?? enriched?.program.applicationDeadline;
      if (!due || !enriched) continue;
      out.push({
        id: app.id,
        title: `${enriched.university.shortName}: ${enriched.program.name} (${app.stage.replace("_", " ")})`,
        date: due,
        status: app.stage,
      });
    }
    return out;
  }, [applications, programMap]);

  const calendarEvents = useMemo(
    () => milestonesToCalendarEvents(filtered, applicationDeadlineEvents),
    [filtered, applicationDeadlineEvents],
  );

  const completedCount = milestones.filter((m) => m.status === "completed").length;

  async function handleGenerate() {
    setGenerating(true);
    try {
      const res = await fetch("/api/roadmap/generate", { method: "POST" });
      const data = await res.json();
      if (res.ok && data.items) {
        setMilestones(data.items);
      }
    } finally {
      setGenerating(false);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setCreating(true);
    try {
      const res = await fetch("/api/roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: newCategory,
          title: newTitle.trim(),
          description: newDescription.trim(),
          dueDate: newDueDate || null,
          status: "pending",
        }),
      });
      const data = await res.json();
      if (res.ok && data.item) {
        setMilestones((prev) => [...prev, data.item]);
        setDialogOpen(false);
        setNewTitle("");
        setNewDescription("");
        setNewDueDate("");
      }
    } finally {
      setCreating(false);
    }
  }

  async function updateStatus(id: string, status: "pending" | "in_progress" | "completed") {
    const res = await fetch(`/api/roadmap/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (res.ok && data.item) {
      setMilestones((prev) => prev.map((m) => (m.id === id ? data.item : m)));
    }
  }

  async function removeMilestone(id: string) {
    const res = await fetch(`/api/roadmap/${id}`, { method: "DELETE" });
    if (res.ok) {
      setMilestones((prev) => prev.filter((m) => m.id !== id));
    }
  }

  function handleExportIcs() {
    const ics = buildRoadmapIcs(calendarEvents);
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "avenir-journey-deadlines.ics";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function saveNotificationPreferences(triggerTestDigest = false) {
    setSavingNotif(true);
    setNotifMessage(null);
    try {
      const saveRes = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationPreferences: notifPrefs }),
      });
      if (!saveRes.ok) {
        setNotifMessage("Unable to update notification settings.");
        return;
      }

      if (triggerTestDigest) {
        const digestRes = await fetch("/api/roadmap/notify", { method: "POST" });
        const digestData = await digestRes.json();
        if (digestRes.ok && Array.isArray(digestData.items)) {
          setNotifications(digestData.items);
        }
        setNotifMessage(digestData.message ?? "Digest check complete.");
      } else {
        setNotifMessage("Deadline notification preferences saved.");
      }
    } finally {
      setSavingNotif(false);
    }
  }

  async function markNotificationItemRead(id: string) {
    const res = await fetch(`/api/notifications/${id}`, { method: "PATCH" });
    if (res.ok) {
      const nowIso = new Date().toISOString();
      setNotifications((prev) =>
        prev.map((item) => (item.id === id ? { ...item, readAt: nowIso } : item)),
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#DEE4ED] pb-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#3555A8]">
            Interactive Execution Timeline
          </p>
          <h2 className="mt-1 font-serif text-3xl text-[#111827]">Avenir Journey</h2>
          <p className="text-sm text-[#4C5A70]">
            {completedCount} of {milestones.length} milestones completed · Anchored to your real
            shortlist, scholarship deadlines, and application stages.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="group"
            aria-label="Roadmap view mode"
            className="inline-flex rounded-md border border-[#C9D2E0] bg-[#FFFFFF] p-0.5"
          >
            {[
              { id: "timeline", label: "Timeline", icon: ListChecks },
              { id: "calendar", label: "Calendar", icon: Calendar },
              { id: "alerts", label: "Notifications", icon: Bell },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={viewMode === tab.id}
                  onClick={() => setViewMode(tab.id as typeof viewMode)}
                  className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                    viewMode === tab.id
                      ? "bg-[#244FD1] text-[#F7F9FC]"
                      : "text-[#4C5A70] hover:text-[#111827]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <Button type="button" variant="outline" size="sm" onClick={handleExportIcs}>
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export .ics
          </Button>

          <Button type="button" variant="secondary" size="sm" loading={generating} onClick={handleGenerate}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Generate from shortlist
          </Button>

          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add goal
              </Button>
            </DialogTrigger>
            <DialogContent
              title="Add custom goal or milestone"
              description="Add a preparation, exam, scholarship, visa, or departure milestone to your journey."
            >
              <form onSubmit={handleCreate} className="space-y-4">
                <NativeSelect
                  label="Category"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as MilestoneCategory)}
                >
                  {Object.entries(CATEGORY_LABELS).map(([val, label]) => (
                    <option key={val} value={val}>
                      {label}
                    </option>
                  ))}
                </NativeSelect>
                <Input
                  label="Milestone title"
                  required
                  placeholder="e.g. Request official sealed transcript from registrar"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                />
                <Input
                  label="Target date"
                  type="date"
                  value={newDueDate}
                  onChange={(e) => setNewDueDate(e.target.value)}
                />
                <Textarea
                  label="Details"
                  placeholder="Steps, contact office, or verification checklist..."
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                />
                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="secondary" onClick={() => setDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" loading={creating}>
                    Save milestone
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {viewMode === "alerts" ? (
        <Card className="p-6 max-w-2xl space-y-5">
          <div>
            <h3 className="text-base font-semibold text-[#111827]">
              Deadline Notification Settings
            </h3>
            <p className="text-xs text-[#4C5A70] mt-1">
              Configure in-app dashboard reminders and optional SMTP email digests ahead of
              verified admissions and scholarship cutoffs.
            </p>
          </div>

          <div className="space-y-3 text-sm">
            <label className="flex items-center justify-between rounded-md border border-[#DEE4ED] bg-[#F7F9FC] p-3.5 cursor-pointer">
              <div>
                <p className="text-xs font-semibold text-[#111827]">In-app dashboard alerts</p>
                <p className="text-xs text-[#4C5A70]">
                  Highlight upcoming deadlines directly on your Workspace Overview.
                </p>
              </div>
              <input
                type="checkbox"
                checked={notifPrefs.inAppDeadlines}
                onChange={(e) =>
                  setNotifPrefs((prev) => ({ ...prev, inAppDeadlines: e.target.checked }))
                }
                className="h-4 w-4 accent-[#244FD1]"
              />
            </label>

            <label className="flex items-center justify-between rounded-md border border-[#DEE4ED] bg-[#F7F9FC] p-3.5 cursor-pointer">
              <div>
                <p className="text-xs font-semibold text-[#111827]">Email deadline digests (SMTP)</p>
                <p className="text-xs text-[#4C5A70]">
                  Dispatch deadline summary emails when SMTP delivery is configured.
                </p>
              </div>
              <input
                type="checkbox"
                checked={notifPrefs.emailDeadlines}
                onChange={(e) =>
                  setNotifPrefs((prev) => ({ ...prev, emailDeadlines: e.target.checked }))
                }
                className="h-4 w-4 accent-[#244FD1]"
              />
            </label>

            <div className="max-w-xs">
              <NativeSelect
                label="Alert lead window"
                value={String(notifPrefs.leadDays)}
                onChange={(e) =>
                  setNotifPrefs((prev) => ({ ...prev, leadDays: Number(e.target.value) }))
                }
              >
                <option value="7">7 days before deadline</option>
                <option value="14">14 days before deadline</option>
                <option value="30">30 days before deadline</option>
                <option value="60">60 days before deadline</option>
              </NativeSelect>
            </div>
          </div>

          {notifMessage ? (
            <p className="rounded border border-[#C3DFD0] bg-[#E8F2ED] px-3 py-2 text-xs text-[#1D5C43]">
              {notifMessage}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button
              type="button"
              loading={savingNotif}
              onClick={() => saveNotificationPreferences(false)}
            >
              Save preferences
            </Button>
            <Button
              type="button"
              variant="outline"
              loading={savingNotif}
              onClick={() => saveNotificationPreferences(true)}
            >
              Run digest check now
            </Button>
          </div>

          <div className="border-t border-[#DEE4ED] pt-4 space-y-2.5">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#5D6B80]">
              Delivered Alert History ({notifications.length})
            </h4>
            {notifications.length === 0 ? (
              <p className="text-xs text-[#5D6B80]">
                No notifications dispatched yet. Run a deadline check to generate persisted alerts
                for milestones within your {notifPrefs.leadDays}-day window.
              </p>
            ) : (
              <div className="divide-y divide-[#DEE4ED] rounded-md border border-[#DEE4ED] bg-[#F7F9FC] text-xs">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5"
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={n.readAt ? "neutral" : "verified"}>
                          {n.readAt ? "Read" : "Unread"}
                        </Badge>
                        <span className="font-semibold text-[#111827]">{n.title}</span>
                      </div>
                      <p className="text-[#4C5A70] truncate">{n.body}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {n.dueDate ? (
                        <span className="font-mono text-[11px] text-[#5D6B80]">{n.dueDate}</span>
                      ) : null}
                      {!n.readAt ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => markNotificationItemRead(n.id)}
                        >
                          Mark read
                        </Button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <NativeSelect
              aria-label="Filter milestones by phase"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-9 w-64 text-xs"
            >
              <option value="all">All 10 journey phases ({milestones.length})</option>
              {Object.entries(CATEGORY_LABELS).map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </NativeSelect>

            <p className="text-xs text-[#5D6B80]">
              Visa milestones link to verified official immigration guides — confirm rules on
              official portals.
            </p>
          </div>

          {viewMode === "calendar" ? (
            <RoadmapCalendar events={calendarEvents} />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={<CalendarClock className="h-5 w-5" />}
              title="No journey milestones yet"
              description="Click 'Generate from shortlist' to construct an actionable timeline from your real deadlines, scholarships, and profile."
              action={
                <Button type="button" onClick={handleGenerate} loading={generating}>
                  Generate journey
                </Button>
              }
            />
          ) : (
            <div className="relative pl-6 border-l-2 border-[#DEE4ED] ml-3 space-y-4">
              {filtered.map((m) => (
                <div key={m.id} className="relative">
                  <span
                    aria-hidden="true"
                    className={`absolute -left-[31px] top-6 h-3.5 w-3.5 rounded-full border-2 ${
                      m.status === "completed"
                        ? "border-[#244FD1] bg-[#244FD1]"
                        : m.status === "in_progress"
                          ? "border-[#3555A8] bg-[#EEF2FF]"
                          : "border-[#C9D2E0] bg-[#FFFFFF]"
                    }`}
                  />
                  <Card className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="forest">{CATEGORY_LABELS[m.category]}</Badge>
                        {m.isAutoGenerated ? <Badge tone="neutral">Auto-generated</Badge> : null}
                        {m.dueDate ? (
                          <span className="font-mono text-xs text-[#5D6B80]">Due {m.dueDate}</span>
                        ) : null}
                      </div>
                      <h3
                        className={`text-sm sm:text-base font-semibold ${
                          m.status === "completed" ? "line-through text-[#5D6B80]" : "text-[#111827]"
                        }`}
                      >
                        {m.title}
                      </h3>
                      {m.description ? (
                        <p className="text-xs text-[#46546A] leading-relaxed">{m.description}</p>
                      ) : null}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[#5D6B80]">
                        {m.status === "completed" ? (
                          <CheckCircle2 className="h-4 w-4 text-[#1D5C43]" aria-hidden="true" />
                        ) : (
                          <Clock className="h-4 w-4 text-[#7E5514]" aria-hidden="true" />
                        )}
                      </span>
                      <NativeSelect
                        aria-label={`Status for ${m.title}`}
                        value={m.status}
                        onChange={(e) =>
                          updateStatus(m.id, e.target.value as "pending" | "in_progress" | "completed")
                        }
                        className="h-8 w-36 text-xs"
                      >
                        <option value="pending">Pending</option>
                        <option value="in_progress">In progress</option>
                        <option value="completed">Completed</option>
                      </NativeSelect>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label={`Delete milestone ${m.title}`}
                        onClick={() => removeMilestone(m.id)}
                        className="text-[#5D6B80] hover:text-[#9E342D]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </Card>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
