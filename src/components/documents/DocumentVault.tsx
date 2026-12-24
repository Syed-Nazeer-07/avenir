"use client";

import React, { useMemo, useRef, useState } from "react";
import { Download, FileText, FolderLock, Trash2, Upload } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, EmptyState } from "@/components/ui/Card";
import { Input, NativeSelect } from "@/components/ui/Input";
import type { EnrichedProgram } from "@/lib/db/repositories/catalogue";
import type {
  ApplicationRecord,
  DocumentCategory,
  StudentDocument,
} from "@/types/domain";

const CATEGORY_LABELS: Record<DocumentCategory, string> = {
  transcript: "Academic Transcript",
  sop: "Statement of Purpose",
  lor: "Recommendation Letter",
  resume: "CV / Résumé",
  exam_score: "Exam Score Report",
  application_doc: "Application Document",
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function DocumentVault({
  initialDocuments,
  applications,
  programs,
  storagePolicy,
}: {
  initialDocuments: StudentDocument[];
  applications: ApplicationRecord[];
  programs: EnrichedProgram[];
  storagePolicy: { mode: string; maximumBytes: number; accountQuota: number | null };
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [documents, setDocuments] = useState<StudentDocument[]>(initialDocuments);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [category, setCategory] = useState<DocumentCategory>("transcript");
  const [applicationId, setApplicationId] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const usedBytes = documents.reduce((sum, doc) => sum + doc.sizeBytes, 0);

  const programMap = useMemo(
    () => new Map(programs.map((p) => [p.program.id, p])),
    [programs],
  );

  const appLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const app of applications) {
      const p = programMap.get(app.programId);
      if (p) {
        map.set(app.id, `${p.university.shortName} — ${p.program.name}`);
      }
    }
    return map;
  }, [applications, programMap]);

  const visibleDocuments = useMemo(
    () =>
      categoryFilter === "all"
        ? documents
        : documents.filter((d) => d.category === categoryFilter),
    [documents, categoryFilter],
  );

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    const file = fileInputRef.current?.files?.[0];
    if (!file) {
      setError("Please select a PDF, DOCX, PNG, or JPG file.");
      return;
    }

    if (file.size > storagePolicy.maximumBytes) {
      setError(`This file exceeds the ${formatBytes(storagePolicy.maximumBytes)} limit.`);
      return;
    }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("category", category);
      if (applicationId) formData.append("applicationId", applicationId);
      if (notes.trim()) formData.append("notes", notes.trim());

      const res = await fetch("/api/documents", {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Upload failed.");
        return;
      }
      setDocuments((prev) => [data.item, ...prev]);
      setNotes("");
      setNotice("Document uploaded successfully.");
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch {
      setError("Network error uploading document.");
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(docId: string) {
    setError(null);
    setNotice(null);
    setDeletingId(docId);
    try {
      const res = await fetch(`/api/documents/${docId}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Could not delete the file.");
        return;
      }
      setDocuments((prev) => prev.filter((d) => d.id !== docId));
      setNotice("Document removed.");
    } catch {
      setError("Could not delete the file. Check your connection and try again.");
    } finally { setDeletingId(null); }
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-hairline pb-5">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent">
          <FolderLock className="h-4 w-4" aria-hidden="true" />
          Private Authenticated Storage
        </div>
        <h2 className="mt-1 font-serif text-3xl text-ink">Document Workspace</h2>
        <p className="mt-1 text-sm text-ink-secondary">
          Your application files are private and are never served from the public website.
        </p>
      </div>

      {storagePolicy.accountQuota ? (
        <div className="rounded-lg border border-hairline bg-white p-4">
          <div className="flex justify-between gap-2 text-sm"><span className="font-semibold text-ink">Storage used</span><span className="tabular-nums text-ink-secondary">{formatBytes(usedBytes)} / {formatBytes(storagePolicy.accountQuota)}</span></div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-subtle" role="progressbar" aria-label="Storage used" aria-valuenow={Math.min(100, Math.round(100 * usedBytes / storagePolicy.accountQuota))} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full rounded-full bg-brand" style={{width: `${Math.min(100, 100 * usedBytes / storagePolicy.accountQuota)}%`}} />
          </div>
        </div>
      ) : null}
      {notice ? <p role="status" className="rounded-lg border border-hairline bg-white p-3 text-sm text-ink">{notice}</p> : null}
      {storagePolicy.mode === "unavailable" ? <p role="alert" className="rounded-lg border border-hairline bg-white p-3 text-sm text-ink">Private storage is temporarily unavailable.</p> : null}

      {/* Upload Form */}
      <Card className="p-6">
        <form onSubmit={handleUpload} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <label
                htmlFor="doc-upload-file"
                className="block text-xs font-medium tracking-wide text-ink-secondary mb-1.5"
              >
                Select file (PDF, DOCX, PNG, JPG · max {formatBytes(storagePolicy.maximumBytes)})
              </label>
              <input
                ref={fileInputRef}
                id="doc-upload-file"
                type="file"
                disabled={storagePolicy.mode === "unavailable"}
                accept=".pdf,.docx,.png,.jpg,.jpeg"
                className="block w-full text-xs text-ink-secondary file:mr-3 file:rounded-md file:border file:border-hairline-strong file:bg-workspace file:px-3 file:py-2 file:text-xs file:font-medium file:text-ink hover:file:bg-subtle"
              />
            </div>

            <NativeSelect
              label="Document category"
              value={category}
              onChange={(e) => setCategory(e.target.value as DocumentCategory)}
            >
              {Object.entries(CATEGORY_LABELS).map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </NativeSelect>

            <NativeSelect
              label="Link to application (optional)"
              value={applicationId}
              onChange={(e) => setApplicationId(e.target.value)}
            >
              <option value="">General dossier (unlinked)</option>
              {applications.map((app) => (
                <option key={app.id} value={app.id}>
                  {appLabelMap.get(app.id) ?? app.id}
                </option>
              ))}
            </NativeSelect>
          </div>

          <div className="flex flex-col sm:flex-row items-end gap-3">
            <div className="flex-1 w-full">
              <Input
                label="Notes / Version"
                placeholder="e.g. Official sealed undergraduate transcript through Semester 6"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
            <Button type="submit" loading={uploading} disabled={storagePolicy.mode === "unavailable"} className="shrink-0">
              <Upload className="h-4 w-4" aria-hidden="true" />
              Upload securely
            </Button>
          </div>

          {error ? (
            <div
              role="alert"
              className="rounded-md border border-[#EBCAC8] bg-[#F8E9E8] px-3.5 py-2.5 text-xs text-[#9E342D]"
            >
              {error}
            </div>
          ) : null}
        </form>
      </Card>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setCategoryFilter("all")}
          className={`rounded-full px-3 py-1.5 text-xs font-medium ${
            categoryFilter === "all"
              ? "bg-brand text-workspace"
              : "border border-hairline bg-white text-ink-secondary"
          }`}
        >
          All ({documents.length})
        </button>
        {Object.entries(CATEGORY_LABELS).map(([val, label]) => (
          <button
            key={val}
            type="button"
            onClick={() => setCategoryFilter(val)}
            className={`rounded-full px-3 py-1.5 text-xs font-medium ${
              categoryFilter === val
                ? "bg-brand text-workspace"
                : "border border-hairline bg-white text-ink-secondary"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Document List */}
      {visibleDocuments.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-5 w-5" />}
          title="No documents stored in this category"
          description="Upload transcripts, statements of purpose, recommendation copies, or score PDFs above."
        />
      ) : (
        <div className="divide-y divide-hairline rounded-lg border border-hairline bg-white">
          {visibleDocuments.map((doc) => (
            <div
              key={doc.id}
              className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="forest">{CATEGORY_LABELS[doc.category]}</Badge>
                  {doc.applicationId ? (
                    <Badge tone="neutral">
                      {appLabelMap.get(doc.applicationId) ?? "Linked application"}
                    </Badge>
                  ) : null}
                  <span className="font-mono text-[11px] text-ink-muted">
                    {formatBytes(doc.sizeBytes)}
                  </span>
                </div>
                <p className="text-sm font-semibold text-ink truncate">
                  {doc.originalFilename}
                </p>
                {doc.notes ? <p className="text-xs text-ink-secondary">{doc.notes}</p> : null}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <a href={`/api/documents/${doc.id}/download`} className="inline-flex min-h-9 items-center gap-2 rounded-md border border-hairline-strong bg-white px-3 text-xs font-semibold text-ink hover:bg-subtle">
                  <Download className="h-3.5 w-3.5" aria-hidden="true" /> Download
                </a>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={`Delete document ${doc.originalFilename}`}
                  disabled={deletingId !== null}
                  loading={deletingId === doc.id}
                  onClick={() => handleDelete(doc.id)}
                  className="text-ink-muted hover:text-[#9E342D]"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
