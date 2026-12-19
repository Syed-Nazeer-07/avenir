"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CheckSquare,
  Kanban,
  List,
  Plus,
  Square,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, EmptyState } from "@/components/ui/Card";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/Dialog";
import { Input, NativeSelect, Textarea } from "@/components/ui/Input";
import { formatMoney } from "@/lib/currency/converter";
import { computeDeadlineState } from "@/lib/deadlines/calculator";
import type { EnrichedProgram } from "@/lib/db/repositories/catalogue";
import type {
  ApplicationRecord,
  ApplicationStage,
  StudentDocument,
} from "@/types/domain";

export const APPLICATION_STAGES: { value: ApplicationStage; label: string }[] = [
  { value: "considering", label: "Considering" },
  { value: "preparing", label: "Preparing" },
  { value: "ready_to_apply", label: "Ready to apply" },
  { value: "submitted", label: "Submitted" },
  { value: "under_review", label: "Under review" },
  { value: "interview", label: "Interview" },
  { value: "offer_received", label: "Offer received" },
  { value: "rejected", label: "Rejected" },
  { value: "withdrawn", label: "Withdrawn" },
  { value: "enrolled", label: "Enrolled" },
];

export function ApplicationsWorkspace({
  initialApplications,
  programs,
  documents,
}: {
  initialApplications: ApplicationRecord[];
  programs: EnrichedProgram[];
  documents: StudentDocument[];
}) {
  const [applications, setApplications] = useState<ApplicationRecord[]>(initialApplications);
  const [viewMode, setViewMode] = useState<"list" | "kanban">("list");
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);

  // Create form state
  const [newProgramId, setNewProgramId] = useState(programs[0]?.program.id ?? "");
  const [newStage, setNewStage] = useState<ApplicationStage>("considering");
  const [newIntake, setNewIntake] = useState("Autumn 2027");
  const [newNotes, setNewNotes] = useState("");
  const [creating, setCreating] = useState(false);

  // Task creation state
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDue, setTaskDue] = useState("");
  const [busyTask, setBusyTask] = useState(false);

  const programMap = useMemo(
    () => new Map(programs.map((p) => [p.program.id, p])),
    [programs],
  );

  const selectedApp = useMemo(
    () => applications.find((a) => a.id === selectedAppId) ?? null,
    [applications, selectedAppId],
  );

  const docsCountByApp = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of documents) {
      if (d.applicationId) {
        map.set(d.applicationId, (map.get(d.applicationId) ?? 0) + 1);
      }
    }
    return map;
  }, [documents]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newProgramId) return;
    setCreating(true);
    try {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          programId: newProgramId,
          stage: newStage,
          targetIntake: newIntake,
          notes: newNotes,
        }),
      });
      const data = await res.json();
      if (res.ok && data.item) {
        setApplications((prev) => [data.item, ...prev]);
        setCreateOpen(false);
        setNewNotes("");
        setSelectedAppId(data.item.id);
      }
    } finally {
      setCreating(false);
    }
  }

  async function patchApp(
    appId: string,
    patch: Partial<{
      stage: ApplicationStage;
      targetIntake: string;
      deadlineOverride: string | null;
      applicationFeePaid: boolean;
      notes: string;
    }>,
  ) {
    const res = await fetch(`/api/applications/${appId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    if (res.ok && data.item) {
      setApplications((prev) => prev.map((a) => (a.id === appId ? data.item : a)));
    }
  }

  async function deleteApp(appId: string) {
    const res = await fetch(`/api/applications/${appId}`, { method: "DELETE" });
    if (res.ok) {
      setApplications((prev) => prev.filter((a) => a.id !== appId));
      if (selectedAppId === appId) setSelectedAppId(null);
    }
  }

  async function handleAddTask(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedApp || !taskTitle.trim()) return;
    setBusyTask(true);
    try {
      const res = await fetch(`/api/applications/${selectedApp.id}/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: taskTitle.trim(),
          dueDate: taskDue || null,
        }),
      });
      const data = await res.json();
      if (res.ok && data.task) {
        setApplications((prev) =>
          prev.map((a) =>
            a.id === selectedApp.id ? { ...a, tasks: [...a.tasks, data.task] } : a,
          ),
        );
        setTaskTitle("");
        setTaskDue("");
      }
    } finally {
      setBusyTask(false);
    }
  }

  async function toggleTask(appId: string, taskId: string, completed: boolean) {
    const res = await fetch(`/api/applications/${appId}/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ completed }),
    });
    const data = await res.json();
    if (res.ok && data.task) {
      setApplications((prev) =>
        prev.map((a) =>
          a.id === appId
            ? {
                ...a,
                tasks: a.tasks.map((t) => (t.id === taskId ? data.task : t)),
              }
            : a,
        ),
      );
    }
  }

  async function deleteTask(appId: string, taskId: string) {
    const res = await fetch(`/api/applications/${appId}/tasks/${taskId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setApplications((prev) =>
        prev.map((a) =>
          a.id === appId
            ? { ...a, tasks: a.tasks.filter((t) => t.id !== taskId) }
            : a,
        ),
      );
    }
  }

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E2DFD7] pb-5">
        <div>
          <h2 className="font-serif text-3xl text-[#171B19]">Application Tracker</h2>
          <p className="text-sm text-[#4A524E]">
            Track stages, deadlines, application fees, documents, and checklists across all submissions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-md border border-[#E2DFD7] bg-[#FFFFFF] p-1">
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1 text-xs font-medium transition-colors ${
                viewMode === "list"
                  ? "bg-[#183D32] text-[#F7F6F2]"
                  : "text-[#4A524E] hover:text-[#171B19]"
              }`}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode("kanban")}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1 text-xs font-medium transition-colors ${
                viewMode === "kanban"
                  ? "bg-[#183D32] text-[#F7F6F2]"
                  : "text-[#4A524E] hover:text-[#171B19]"
              }`}
            >
              <Kanban className="h-3.5 w-3.5" aria-hidden="true" />
              Kanban Board
            </button>
          </div>

          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                New application
              </Button>
            </DialogTrigger>
            <DialogContent
              title="Add application to tracker"
              description="Creates an application dossier with starter verification tasks."
            >
              <form onSubmit={handleCreate} className="space-y-4">
                <NativeSelect
                  label="Target program"
                  value={newProgramId}
                  onChange={(e) => setNewProgramId(e.target.value)}
                >
                  {programs.map(({ program, university }) => (
                    <option key={program.id} value={program.id}>
                      {university.shortName} — {program.name} ({program.degreeLevel.toUpperCase()})
                    </option>
                  ))}
                </NativeSelect>

                <div className="grid gap-3 sm:grid-cols-2">
                  <NativeSelect
                    label="Initial stage"
                    value={newStage}
                    onChange={(e) => setNewStage(e.target.value as ApplicationStage)}
                  >
                    {APPLICATION_STAGES.map((st) => (
                      <option key={st.value} value={st.value}>
                        {st.label}
                      </option>
                    ))}
                  </NativeSelect>
                  <Input
                    label="Target intake"
                    value={newIntake}
                    onChange={(e) => setNewIntake(e.target.value)}
                  />
                </div>

                <Textarea
                  label="Initial notes"
                  placeholder="Referee assignments, fee waiver details, prerequisite checks..."
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                />

                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setCreateOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" loading={creating}>
                    Create application
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Stage Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="p-3.5">
          <p className="text-[11px] font-medium text-[#5B645F]">Total tracked</p>
          <p className="mt-1 font-mono text-xl font-semibold text-[#171B19] tabular-nums">
            {applications.length}
          </p>
        </Card>
        <Card className="p-3.5">
          <p className="text-[11px] font-medium text-[#5B645F]">Considering / Preparing</p>
          <p className="mt-1 font-mono text-xl font-semibold text-[#705A34] tabular-nums">
            {
              applications.filter(
                (a) => a.stage === "considering" || a.stage === "preparing" || a.stage === "ready_to_apply",
              ).length
            }
          </p>
        </Card>
        <Card className="p-3.5">
          <p className="text-[11px] font-medium text-[#5B645F]">Submitted / Under review</p>
          <p className="mt-1 font-mono text-xl font-semibold text-[#183D32] tabular-nums">
            {
              applications.filter(
                (a) => a.stage === "submitted" || a.stage === "under_review" || a.stage === "interview",
              ).length
            }
          </p>
        </Card>
        <Card className="p-3.5">
          <p className="text-[11px] font-medium text-[#5B645F]">Offers / Enrolled</p>
          <p className="mt-1 font-mono text-xl font-semibold text-[#1D5C43] tabular-nums">
            {
              applications.filter(
                (a) => a.stage === "offer_received" || a.stage === "enrolled",
              ).length
            }
          </p>
        </Card>
      </div>

      {applications.length === 0 ? (
        <EmptyState
          title="No applications created yet"
          description="Add a program from your shortlist or click New application above to start managing deadlines and tasks."
          action={
            <Button type="button" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              New application
            </Button>
          }
        />
      ) : viewMode === "list" ? (
        <div className="space-y-3">
          {applications.map((app) => {
            const enriched = programMap.get(app.programId);
            if (!enriched) return null;
            const { program, university, country } = enriched;
            const deadline = computeDeadlineState(
              app.deadlineOverride ?? program.applicationDeadline,
              program.applicationStatus,
            );
            const completedTasks = app.tasks.filter((t) => t.completed).length;
            const linkedDocs = docsCountByApp.get(app.id) ?? 0;

            return (
              <Card key={app.id} className="p-5">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-[#705A34]">
                        {university.name} · {country.name}
                      </span>
                      <Badge tone="neutral">{app.targetIntake}</Badge>
                      {app.applicationFeePaid ? <Badge tone="verified">Fee paid</Badge> : null}
                    </div>
                    <h3 className="text-base sm:text-lg font-semibold text-[#171B19]">
                      <button
                        type="button"
                        onClick={() => setSelectedAppId(app.id)}
                        className="text-left hover:text-[#183D32]"
                      >
                        {program.name}
                      </button>
                    </h3>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-[#4A524E]">
                      <span>
                        Deadline:{" "}
                        <strong className="font-mono text-[#171B19]">
                          {deadline.formattedDate} ({deadline.label})
                        </strong>
                      </span>
                      <span>
                        Tasks:{" "}
                        <strong className="font-mono text-[#171B19]">
                          {completedTasks}/{app.tasks.length}
                        </strong>
                      </span>
                      <span>
                        Documents: <strong className="font-mono text-[#171B19]">{linkedDocs}</strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <NativeSelect
                      aria-label={`Application stage for ${program.name}`}
                      value={app.stage}
                      onChange={(e) =>
                        patchApp(app.id, { stage: e.target.value as ApplicationStage })
                      }
                      className="h-9 w-40 text-xs"
                    >
                      {APPLICATION_STAGES.map((st) => (
                        <option key={st.value} value={st.value}>
                          {st.label}
                        </option>
                      ))}
                    </NativeSelect>

                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setSelectedAppId(app.id)}
                    >
                      Manage tasks & notes
                    </Button>

                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={`Delete application for ${program.name}`}
                      onClick={() => deleteApp(app.id)}
                      className="text-[#5B645F] hover:text-[#9E342D]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        /* KANBAN VIEW ACROSS ALL 10 STAGES */
        <div className="overflow-x-auto pb-4">
          <div className="flex gap-3 min-w-max">
            {APPLICATION_STAGES.map((col) => {
              const colApps = applications.filter((a) => a.stage === col.value);
              return (
                <div
                  key={col.value}
                  data-stage={col.value}
                  className="w-72 shrink-0 rounded-lg border border-[#E2DFD7] bg-[#FFFFFF] flex flex-col"
                >
                  <div className="flex items-center justify-between border-b border-[#E2DFD7] bg-[#F7F6F2] px-3.5 py-2.5 rounded-t-lg">
                    <span className="text-xs font-semibold text-[#171B19]">{col.label}</span>
                    <span className="font-mono text-[11px] text-[#5B645F]">{colApps.length}</span>
                  </div>

                  <div className="p-2.5 space-y-2.5 min-h-[160px]">
                    {colApps.map((app) => {
                      const enriched = programMap.get(app.programId);
                      if (!enriched) return null;
                      const { program, university } = enriched;
                      const deadline = computeDeadlineState(
                        app.deadlineOverride ?? program.applicationDeadline,
                        program.applicationStatus,
                      );
                      const doneTasks = app.tasks.filter((t) => t.completed).length;

                      return (
                        <div
                          key={app.id}
                          className="rounded-md border border-[#E2DFD7] bg-[#F7F6F2] p-3 space-y-2"
                        >
                          <div>
                            <p className="text-[11px] font-semibold text-[#705A34]">
                              {university.shortName}
                            </p>
                            <button
                              type="button"
                              onClick={() => setSelectedAppId(app.id)}
                              className="text-left text-xs font-semibold text-[#171B19] hover:text-[#183D32]"
                            >
                              {program.name}
                            </button>
                          </div>

                          <div className="flex items-center justify-between text-[11px] text-[#5B645F]">
                            <span className="font-mono">{deadline.formattedDate}</span>
                            <span className="font-mono">
                              {doneTasks}/{app.tasks.length} tasks
                            </span>
                          </div>

                          <select
                            aria-label={`Move ${program.name} stage`}
                            value={app.stage}
                            onChange={(e) =>
                              patchApp(app.id, { stage: e.target.value as ApplicationStage })
                            }
                            className="h-7 w-full rounded border border-[#E2DFD7] bg-[#FFFFFF] px-2 text-[11px] text-[#171B19]"
                          >
                            {APPLICATION_STAGES.map((st) => (
                              <option key={st.value} value={st.value}>
                                {st.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Application Detail & Tasks Modal */}
      <Dialog
        open={Boolean(selectedApp)}
        onOpenChange={(open) => {
          if (!open) setSelectedAppId(null);
        }}
      >
        {selectedApp ? (
          <DialogContent
            className="max-w-2xl"
            title={programMap.get(selectedApp.programId)?.program.name ?? "Application Details"}
            description={`${programMap.get(selectedApp.programId)?.university.name ?? ""} · ${selectedApp.targetIntake}`}
          >
            <div className="space-y-6">
              <div className="grid gap-3 sm:grid-cols-3">
                <NativeSelect
                  label="Stage"
                  value={selectedApp.stage}
                  onChange={(e) =>
                    patchApp(selectedApp.id, { stage: e.target.value as ApplicationStage })
                  }
                >
                  {APPLICATION_STAGES.map((st) => (
                    <option key={st.value} value={st.value}>
                      {st.label}
                    </option>
                  ))}
                </NativeSelect>
                <Input
                  label="Deadline date"
                  type="date"
                  value={selectedApp.deadlineOverride ?? ""}
                  onChange={(e) =>
                    patchApp(selectedApp.id, { deadlineOverride: e.target.value || null })
                  }
                />
                <div className="flex flex-col justify-end">
                  <label className="flex h-10 items-center gap-2 rounded-md border border-[#E2DFD7] px-3 text-xs font-medium text-[#171B19]">
                    <input
                      type="checkbox"
                      checked={selectedApp.applicationFeePaid}
                      onChange={(e) =>
                        patchApp(selectedApp.id, { applicationFeePaid: e.target.checked })
                      }
                      className="h-4 w-4 accent-[#183D32]"
                    />
                    Fee paid (
                    {selectedApp.applicationFeeAmount !== null && selectedApp.applicationFeeCurrency
                      ? formatMoney(
                          selectedApp.applicationFeeAmount,
                          selectedApp.applicationFeeCurrency,
                        )
                      : "N/A"}
                    )
                  </label>
                </div>
              </div>

              <Textarea
                label="Application notes"
                value={selectedApp.notes}
                onChange={(e) => {
                  const val = e.target.value;
                  setApplications((prev) =>
                    prev.map((a) => (a.id === selectedApp.id ? { ...a, notes: val } : a)),
                  );
                }}
                onBlur={(e) => patchApp(selectedApp.id, { notes: e.target.value })}
              />

              {/* Checklist Tasks */}
              <div className="space-y-3 border-t border-[#E2DFD7] pt-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-[#171B19]">Checklist Tasks</h4>
                  <Link
                    href="/documents"
                    className="text-xs font-medium text-[#183D32] hover:underline"
                  >
                    Attach documents in Vault →
                  </Link>
                </div>

                <div className="space-y-2">
                  {selectedApp.tasks.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between gap-3 rounded-md border border-[#E2DFD7] bg-[#F7F6F2] px-3 py-2"
                    >
                      <button
                        type="button"
                        onClick={() => toggleTask(selectedApp.id, t.id, !t.completed)}
                        className="flex items-center gap-2.5 text-left text-xs flex-1 min-w-0"
                      >
                        {t.completed ? (
                          <CheckSquare className="h-4 w-4 text-[#183D32] shrink-0" />
                        ) : (
                          <Square className="h-4 w-4 text-[#5B645F] shrink-0" />
                        )}
                        <span
                          className={
                            t.completed ? "line-through text-[#5B645F]" : "text-[#171B19]"
                          }
                        >
                          {t.title}
                        </span>
                      </button>

                      <div className="flex items-center gap-2 shrink-0">
                        {t.dueDate ? (
                          <span className="font-mono text-[10px] text-[#5B645F]">{t.dueDate}</span>
                        ) : null}
                        <button
                          type="button"
                          aria-label={`Delete task ${t.title}`}
                          onClick={() => deleteTask(selectedApp.id, t.id)}
                          className="p-1 text-[#5B645F] hover:text-[#9E342D]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleAddTask} className="flex flex-col sm:flex-row gap-2 pt-1">
                  <input
                    type="text"
                    aria-label="New task title"
                    placeholder="Add checklist item e.g. Send official GRE score..."
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    className="flex-1 h-9 rounded-md border border-[#E2DFD7] bg-[#FFFFFF] px-3 text-xs text-[#171B19]"
                  />
                  <input
                    type="date"
                    aria-label="Task due date"
                    value={taskDue}
                    onChange={(e) => setTaskDue(e.target.value)}
                    className="h-9 rounded-md border border-[#E2DFD7] bg-[#FFFFFF] px-2.5 text-xs text-[#171B19]"
                  />
                  <Button type="submit" size="sm" loading={busyTask}>
                    Add task
                  </Button>
                </form>
              </div>

              <div className="flex items-center justify-between border-t border-[#E2DFD7] pt-4 text-xs">
                {selectedApp.portalUrl ? (
                  <a
                    href={selectedApp.portalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[#183D32] hover:underline"
                  >
                    Open official admissions portal
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                ) : (
                  <span />
                )}

                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  onClick={() => deleteApp(selectedApp.id)}
                >
                  Delete application
                </Button>
              </div>
            </div>
          </DialogContent>
        ) : null}
      </Dialog>
    </div>
  );
}
