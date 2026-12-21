"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Database,
  Download,
  ExternalLink,
  Link2,
  Plus,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { Badge, VerificationBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input, NativeSelect, Textarea } from "@/components/ui/Input";
import type { FxSyncRunRecord } from "@/lib/currency/sync";
import type {
  AdminVerificationSummary,
  SourceLinkCheckItem,
} from "@/lib/db/repositories/admin";
import type { EnrichedProgram } from "@/lib/db/repositories/catalogue";
import type {
  CurrencyCode,
  DegreeLevel,
  StudyFormat,
  UniversityRecord,
  VerificationStatus,
} from "@/types/domain";

export function AdminStewardshipConsole({
  initialStats,
  universities,
  initialPrograms,
  initialRateDate = "2026-12-01",
  initialFxSync = null,
}: {
  initialStats: AdminVerificationSummary;
  universities: UniversityRecord[];
  initialPrograms: EnrichedProgram[];
  initialRateDate?: string;
  initialFxSync?: FxSyncRunRecord | null;
}) {
  const [stats, setStats] = useState(initialStats);
  const [programs, setPrograms] = useState(initialPrograms);
  const [activeTab, setActiveTab] = useState<"stewardship" | "queue">("stewardship");
  const [fxRateDate, setFxRateDate] = useState(initialRateDate);
  const [fxStatus, setFxStatus] = useState<string | null>(
    initialFxSync
      ? `${initialFxSync.provider} (${initialFxSync.status})`
      : null,
  );
  const [syncingFx, setSyncingFx] = useState(false);

  const [universityId, setUniversityId] = useState(universities[0]?.id ?? "");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [degreeLevel, setDegreeLevel] = useState<DegreeLevel>("master");
  const [studyFormat, setStudyFormat] = useState<StudyFormat>("coursework");
  const [subject, setSubject] = useState("Computer Science");
  const [department, setDepartment] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [tuition, setTuition] = useState("");
  const [currency, setCurrency] = useState<CurrencyCode>("EUR");
  const [feeCategory, setFeeCategory] = useState("International annual tuition");
  const [deadline, setDeadline] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [sourceOrganization, setSourceOrganization] = useState("");
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>("verified");
  const [summary, setSummary] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [linkChecks, setLinkChecks] = useState<SourceLinkCheckItem[]>([]);
  const [checkingLinks, setCheckingLinks] = useState(false);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);

  async function handleAddProgram(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    setError(null);
    try {
      const payload = {
        slug: slug.trim() || name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        universityId,
        name: name.trim(),
        degreeLevel,
        studyFormat,
        subject: subject.trim(),
        department: department.trim() || `Department of ${subject.trim()}`,
        specialization: specialization.trim() || subject.trim(),
        durationMonths: degreeLevel === "bachelor" ? 36 : degreeLevel === "master" ? 24 : 48,
        deliveryLanguage: "English",
        intakeTerms: ["Autumn 2027"],
        admissionsCycle: "2026-2027",
        applicationStatus: "upcoming",
        applicationDeadline: deadline || null,
        deadlineNotes: "Verified by Avenir data steward.",
        tuitionAnnualAmount: tuition ? Math.round(Number(tuition)) : null,
        currency,
        feeCategory,
        tuitionNotes: "Entered with explicit official source provenance.",
        minGpa4Scale: null,
        academicRequirementSummary:
          summary.trim() || "Consult official source page for full academic requirements.",
        ieltsMin: null,
        toeflMin: null,
        languagePolicyNotes: "Verify official institutional language rules.",
        grePolicy: "unverified",
        greNotes: "Verify GRE requirement on source portal.",
        sourceUrl: sourceUrl.trim(),
        sourceOrganization: sourceOrganization.trim(),
        lastVerifiedDate: new Date().toISOString().slice(0, 10),
        academicYear: "2026–2027",
        verificationStatus,
      };

      const res = await fetch("/api/admin/catalogue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to upsert program record.");
        return;
      }

      const refreshRes = await fetch("/api/admin/catalogue");
      if (refreshRes.ok) {
        const refreshed = await refreshRes.json();
        setStats(refreshed.stats);
        setPrograms(refreshed.programs);
      }

      setName("");
      setSlug("");
      setDepartment("");
      setSpecialization("");
      setTuition("");
      setSourceUrl("");
      setSourceOrganization("");
      setSummary("");
      setFeedback("Program record persisted with audit entry.");
    } finally {
      setSaving(false);
    }
  }

  async function handleRunLinkCheck() {
    setCheckingLinks(true);
    try {
      const res = await fetch("/api/admin/catalogue?action=check_links");
      const data = await res.json();
      if (res.ok && data.linkChecks) {
        setLinkChecks(data.linkChecks);
      }
    } finally {
      setCheckingLinks(false);
    }
  }

  async function handleRefreshFxRates() {
    setSyncingFx(true);
    try {
      const res = await fetch("/api/cron/exchange-rates", { method: "POST" });
      const data = await res.json();
      if (data.rateDate) setFxRateDate(data.rateDate);
      setFxStatus(
        data.ok
          ? `Synced ${data.ratesUpdated} currencies from ${data.provider}`
          : `Fallback retained (${data.error ?? "upstream unreachable"})`,
      );
    } finally {
      setSyncingFx(false);
    }
  }

  async function handleMarkVerified(programId: string) {
    setVerifyingId(programId);
    try {
      const res = await fetch("/api/admin/catalogue", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          programId,
          verificationStatus: "verified",
          notes: "Confirmed against official university source",
        }),
      });
      const data = await res.json();
      if (res.ok && data.stats) {
        setStats(data.stats);
      }
    } finally {
      setVerifyingId(null);
    }
  }

  function handleExportJson() {
    const blob = new Blob([JSON.stringify(programs, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `avenir-verified-catalogue-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const report = stats.integrityReport;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DDD8DF] pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#8A263F]">
            <Database className="h-4 w-4" aria-hidden="true" />
            Admin Data Stewardship
          </div>
          <h2 className="mt-1 font-serif text-3xl text-[#1B1720]">Verified Catalogue Governance</h2>
          <p className="text-sm text-[#47414C]">
            Manage source-referenced university records, audit stale/duplicate entries, and inspect source health.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-[#C6C0C9] bg-[#FFFFFF] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setActiveTab("stewardship")}
              className={`rounded px-3 py-1.5 font-medium ${
                activeTab === "stewardship"
                  ? "bg-[#8A263F] text-[#F6F5F7]"
                  : "text-[#47414C]"
              }`}
            >
              Add &amp; Audit Log
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("queue")}
              className={`rounded px-3 py-1.5 font-medium ${
                activeTab === "queue" ? "bg-[#8A263F] text-[#F6F5F7]" : "text-[#47414C]"
              }`}
            >
              Verification Queue ({report.missingDataQueue.length + report.expiredDeadlines.length})
            </button>
          </div>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            loading={syncingFx}
            onClick={handleRefreshFxRates}
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh FX ({fxRateDate})
          </Button>

          <Button type="button" variant="secondary" size="sm" onClick={handleExportJson}>
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export verified JSON
          </Button>
        </div>
      </div>

      {fxStatus ? (
        <p className="rounded-md border border-[#DDD8DF] bg-[#FFFFFF] px-3.5 py-2 text-xs text-[#47414C]">
          Exchange rate feed: <strong className="text-[#1B1720]">{fxStatus}</strong>
        </p>
      ) : null}

      {/* Metrics */}
      <div className="grid gap-4 sm:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs text-[#56505A]">Institutions / Scholarships</p>
          <p className="text-[1.75rem] font-bold tracking-tight text-[#1B1720] mt-1">
            {stats.totalUniversities} / {stats.totalScholarships}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[#56505A]">Total programs</p>
          <p className="text-[1.75rem] font-bold tracking-tight text-[#1B1720] mt-1">
            {stats.totalPrograms}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[#56505A]">Fully verified</p>
          <p className="text-[1.75rem] font-bold tracking-tight text-[#1D5C43] mt-1">
            {stats.verifiedPrograms}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[#56505A]">Duplicates / Invalid Links</p>
          <p className="text-[1.75rem] font-bold tracking-tight text-[#1B1720] mt-1">
            {report.duplicates.length} / {report.invalidLinks.length}
          </p>
        </Card>
      </div>

      {activeTab === "queue" ? (
        <div className="space-y-6">
          <Card className="p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-[#1B1720]">
                Integrity Audit &amp; Broken-Link Checker
              </h3>
              <p className="text-xs text-[#47414C]">
                Duplicates: {report.duplicates.length} · Stale (&gt;180d):{" "}
                {report.staleRecords.length} · Expired cutoffs:{" "}
                {report.expiredDeadlines.length} · Partial/missing fields:{" "}
                {report.missingDataQueue.length} · Invalid link syntax:{" "}
                {report.invalidLinks.length}
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              loading={checkingLinks}
              onClick={handleRunLinkCheck}
            >
              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
              Verify live source HTTP status
            </Button>
          </Card>

          {linkChecks.length > 0 ? (
            <Card className="p-5 space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#56505A]">
                Live Source Reachability Sample ({linkChecks.length})
              </h4>
              <div className="divide-y divide-[#DDD8DF] text-xs">
                {linkChecks.map((lc) => (
                  <div
                    key={lc.programId}
                    className="py-2 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-[#1B1720]">{lc.name}</p>
                      <p className="font-mono text-[11px] text-[#56505A] truncate">
                        {lc.sourceUrl}
                      </p>
                    </div>
                    <Badge tone={lc.reachable ? "verified" : "partial"}>{lc.note}</Badge>
                  </div>
                ))}
              </div>
            </Card>
          ) : null}

          <Card className="p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[#1B1720]">
              <ShieldAlert className="h-4 w-4 text-[#7E5514]" aria-hidden="true" />
              <span>Expired Cycle Deadlines Requiring Rollover ({report.expiredDeadlines.length})</span>
            </div>
            <div className="max-h-[300px] overflow-y-auto divide-y divide-[#DDD8DF] text-xs">
              {report.expiredDeadlines.slice(0, 40).map((item) => (
                <div
                  key={`${item.entityType}-${item.id}`}
                  className="py-2.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Badge tone="partial" className="uppercase font-mono">
                        {item.entityType}
                      </Badge>
                      <span className="font-semibold text-[#1B1720]">{item.name}</span>
                    </div>
                    <p className="text-[#47414C] mt-0.5">
                      Cutoff {item.deadline} passed ({item.academicYear}) — review next cycle dates
                    </p>
                  </div>
                  <a
                    href={item.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#8A263F] hover:underline shrink-0"
                  >
                    Source
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[#1B1720]">
              <ShieldAlert className="h-4 w-4 text-[#7E5514]" aria-hidden="true" />
              <span>Steward Verification &amp; Missing-Data Queue</span>
            </div>
            <div className="max-h-[460px] overflow-y-auto divide-y divide-[#DDD8DF] text-xs">
              {report.missingDataQueue.slice(0, 50).map((item) => (
                <div
                  key={item.programId}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <VerificationBadge status={item.verificationStatus} />
                      <span className="font-semibold text-[#1B1720]">{item.name}</span>
                    </div>
                    <p className="text-[#47414C]">
                      Unpublished / holistic fields:{" "}
                      {item.missingFields.length > 0 ? item.missingFields.join(", ") : "Review requested"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={item.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#8A263F] hover:underline"
                    >
                      Source
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      loading={verifyingId === item.programId}
                      onClick={() => handleMarkVerified(item.programId)}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Mark verified
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      ) : (
        <>
          <Card className="p-6">
            <h3 className="text-base font-semibold text-[#1B1720] mb-4">
              Add Verified Program Record (Provenance Mandatory)
            </h3>
            {error ? (
              <div className="mb-4 rounded border border-[#EBCAC8] bg-[#F8E9E8] px-3 py-2 text-xs text-[#9E342D]">
                {error}
              </div>
            ) : null}
            {feedback ? (
              <div className="mb-4 rounded border border-[#C3DFD0] bg-[#E8F2ED] px-3 py-2 text-xs text-[#1D5C43]">
                {feedback}
              </div>
            ) : null}

            <form onSubmit={handleAddProgram} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <NativeSelect
                  label="Institution"
                  value={universityId}
                  onChange={(e) => setUniversityId(e.target.value)}
                >
                  {universities.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </NativeSelect>
                <Input
                  label="Program title"
                  required
                  placeholder="e.g. MSc in Quantum Engineering"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
                <Input
                  label="Department"
                  placeholder="e.g. Department of Computer Science"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-5">
                <NativeSelect
                  label="Degree level"
                  value={degreeLevel}
                  onChange={(e) => setDegreeLevel(e.target.value as DegreeLevel)}
                >
                  <option value="bachelor">Bachelor&apos;s</option>
                  <option value="master">Master&apos;s</option>
                  <option value="phd">Doctoral</option>
                </NativeSelect>
                <NativeSelect
                  label="Study format"
                  value={studyFormat}
                  onChange={(e) => setStudyFormat(e.target.value as StudyFormat)}
                >
                  <option value="coursework">Coursework</option>
                  <option value="hybrid">Hybrid</option>
                  <option value="research">Research</option>
                </NativeSelect>
                <Input
                  label="Subject"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
                <Input
                  label="Annual tuition (optional)"
                  type="number"
                  placeholder="Leave blank if variable"
                  value={tuition}
                  onChange={(e) => setTuition(e.target.value)}
                />
                <NativeSelect
                  label="Currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                >
                  {(["USD", "INR", "EUR", "GBP", "CAD", "CHF", "AUD", "SGD", "SEK", "JPY"] as CurrencyCode[]).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </NativeSelect>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <Input
                  label="Official source URL"
                  type="url"
                  required
                  placeholder="https://..."
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                />
                <Input
                  label="Source organization"
                  required
                  placeholder="e.g. ETH Zurich Admissions Office"
                  value={sourceOrganization}
                  onChange={(e) => setSourceOrganization(e.target.value)}
                />
                <NativeSelect
                  label="Verification status"
                  value={verificationStatus}
                  onChange={(e) => setVerificationStatus(e.target.value as VerificationStatus)}
                >
                  <option value="verified">Verified</option>
                  <option value="partial">Partial official data</option>
                  <option value="unverified">Unverified</option>
                </NativeSelect>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <Input
                  label="URL slug"
                  placeholder="auto-generated if blank"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                />
                <Input
                  label="Fee category label"
                  required
                  value={feeCategory}
                  onChange={(e) => setFeeCategory(e.target.value)}
                />
                <Input
                  label="Published deadline (optional)"
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                />
              </div>

              <Textarea
                label="Academic requirement summary"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
              />

              <div className="flex justify-end">
                <Button type="submit" loading={saving}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Save verified program
                </Button>
              </div>
            </form>
          </Card>

          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-5 p-5 space-y-3">
              <h3 className="text-sm font-bold text-[#1B1720]">Recent Audit Log</h3>
              {stats.auditLogs.length === 0 ? (
                <p className="text-xs text-[#56505A]">No steward edits recorded yet.</p>
              ) : (
                <div className="divide-y divide-[#DDD8DF] text-xs">
                  {stats.auditLogs.map((log) => (
                    <div key={log.id} className="py-2.5 space-y-1">
                      <div className="flex items-center justify-between">
                        <Badge tone="neutral">{log.action}</Badge>
                        <span className="font-mono text-[10px] text-[#56505A]">
                          {log.createdAt}
                        </span>
                      </div>
                      <p className="text-[#1B1720]">{log.summary}</p>
                      <p className="text-[11px] text-[#56505A]">By {log.actorEmail}</p>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="lg:col-span-7 p-5 space-y-3">
              <h3 className="text-sm font-bold text-[#1B1720]">Catalogue Provenance Overview</h3>
              <div className="max-h-96 overflow-y-auto divide-y divide-[#DDD8DF] text-xs">
                {programs.map(({ program, university }) => (
                  <div key={program.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#1B1720] truncate">
                        {university.shortName} · {program.name}
                      </p>
                      <p className="text-[11px] text-[#56505A] truncate">
                        {program.sourceOrganization} · Verified {program.lastVerifiedDate}
                      </p>
                    </div>
                    <VerificationBadge status={program.verificationStatus} />
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
