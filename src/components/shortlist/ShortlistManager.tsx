"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FileCheck2,
  FolderPlus,
  GitCompare,
  Save,
  Star,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, EmptyState } from "@/components/ui/Card";
import { NativeSelect } from "@/components/ui/Input";
import { formatMoney } from "@/lib/currency/converter";
import { computeDeadlineState } from "@/lib/deadlines/calculator";
import type { EnrichedProgram } from "@/lib/db/repositories/catalogue";
import type { ShortlistCategory, ShortlistItem } from "@/types/domain";

export function ShortlistManager({
  initialItems,
  initialCategories,
  programs,
}: {
  initialItems: ShortlistItem[];
  initialCategories: ShortlistCategory[];
  programs: EnrichedProgram[];
}) {
  const router = useRouter();
  const [items, setItems] = useState<ShortlistItem[]>(initialItems);
  const [categories, setCategories] = useState<ShortlistCategory[]>(initialCategories);
  const [activeCategoryId, setActiveCategoryId] = useState<string>("all");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [selectedCompare, setSelectedCompare] = useState<string[]>([]);
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>(
    Object.fromEntries(initialItems.map((i) => [i.id, i.notes])),
  );
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState<string | null>(null);

  const programMap = useMemo(
    () => new Map(programs.map((item) => [item.program.id, item])),
    [programs],
  );

  const visibleItems = useMemo(() => {
    if (activeCategoryId === "all") return items;
    if (activeCategoryId === "favorites") return items.filter((i) => i.isFavorite);
    return items.filter((i) => i.categoryId === activeCategoryId);
  }, [items, activeCategoryId]);

  async function handleCreateCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    setCreatingCategory(true);
    try {
      const res = await fetch("/api/shortlist/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newCategoryName.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.category) {
        setCategories((prev) =>
          prev.some((c) => c.id === data.category.id) ? prev : [...prev, data.category],
        );
        setNewCategoryName("");
      }
    } finally {
      setCreatingCategory(false);
    }
  }

  async function patchItem(
    id: string,
    patch: Partial<{
      categoryId: string | null;
      priority: "high" | "medium" | "low";
      notes: string;
      isFavorite: boolean;
    }>,
    label?: string,
  ) {
    setSavingId(id);
    try {
      const res = await fetch(`/api/shortlist/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (res.ok && data.item) {
        setItems((prev) => prev.map((it) => (it.id === id ? data.item : it)));
        if (label) {
          setSavedToast(label);
          setTimeout(() => setSavedToast(null), 2000);
        }
      }
    } finally {
      setSavingId(null);
    }
  }

  async function removeItem(id: string) {
    setSavingId(id);
    try {
      const res = await fetch(`/api/shortlist/${id}`, { method: "DELETE" });
      if (res.ok) {
        setItems((prev) => prev.filter((it) => it.id !== id));
      }
    } finally {
      setSavingId(null);
    }
  }

  async function startApplication(programId: string, defaultIntake: string) {
    const res = await fetch("/api/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        programId,
        stage: "considering",
        targetIntake: defaultIntake,
      }),
    });
    if (res.ok) {
      router.push("/applications");
    }
  }

  function toggleSelectForCompare(programId: string) {
    setSelectedCompare((prev) => {
      if (prev.includes(programId)) return prev.filter((id) => id !== programId);
      if (prev.length >= 4) return [...prev.slice(1), programId];
      return [...prev, programId];
    });
  }

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#DDD8DF] pb-5">
        <div>
          <h2 className="font-serif text-3xl text-[#1B1720]">My Shortlist</h2>
          <p className="text-sm text-[#47414C]">
            Organize saved programs into categories, track priorities, and compare options side by side.
          </p>
        </div>

        <form onSubmit={handleCreateCategory} className="flex items-center gap-2">
          <input
            type="text"
            aria-label="New shortlist category name"
            placeholder="New category e.g. Top Reach"
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            className="h-9 w-48 rounded-md border border-[#DDD8DF] bg-[#FFFFFF] px-3 text-xs text-[#1B1720]"
          />
          <Button type="submit" variant="secondary" size="sm" loading={creatingCategory}>
            <FolderPlus className="h-3.5 w-3.5" aria-hidden="true" />
            Add category
          </Button>
        </form>
      </div>

      {/* Category Pills & Compare Trigger */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveCategoryId("all")}
            className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
              activeCategoryId === "all"
                ? "bg-[#8A263F] text-[#F6F5F7]"
                : "border border-[#DDD8DF] bg-[#FFFFFF] text-[#47414C]"
            }`}
          >
            All ({items.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveCategoryId("favorites")}
            className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
              activeCategoryId === "favorites"
                ? "bg-[#8A263F] text-[#F6F5F7]"
                : "border border-[#DDD8DF] bg-[#FFFFFF] text-[#47414C]"
            }`}
          >
            Favorites ({items.filter((i) => i.isFavorite).length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategoryId(cat.id)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                activeCategoryId === cat.id
                  ? "bg-[#8A263F] text-[#F6F5F7]"
                  : "border border-[#DDD8DF] bg-[#FFFFFF] text-[#47414C]"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {savedToast ? (
            <span className="text-xs font-medium text-[#1D5C43]">{savedToast}</span>
          ) : null}
          {selectedCompare.length >= 2 ? (
            <Link href={`/compare?programs=${selectedCompare.join(",")}`}>
              <Button size="sm">
                <GitCompare className="h-3.5 w-3.5" aria-hidden="true" />
                Compare selected ({selectedCompare.length})
              </Button>
            </Link>
          ) : (
            <Link href="/discover">
              <Button variant="secondary" size="sm">
                Browse directory
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Shortlist Cards */}
      {visibleItems.length === 0 ? (
        <EmptyState
          title="No programs in this shortlist view"
          description="Explore verified universities in Discover and click Shortlist on any program to organize it here."
          action={
            <Link href="/discover">
              <Button>Explore universities</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {visibleItems.map((entry) => {
            const enriched = programMap.get(entry.programId);
            if (!enriched) return null;
            const { program, university, country } = enriched;
            const deadline = computeDeadlineState(
              program.applicationDeadline,
              program.applicationStatus,
            );
            const isSelected = selectedCompare.includes(program.id);

            return (
              <Card key={entry.id} className="p-5 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#47414C]">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectForCompare(program.id)}
                          className="h-3.5 w-3.5 accent-[#8A263F]"
                        />
                        Compare
                      </label>
                      <span className="text-xs font-medium text-[#684657]">
                        {university.name} · {country.name}
                      </span>
                      <Badge
                        tone={
                          entry.priority === "high"
                            ? "alert"
                            : entry.priority === "medium"
                              ? "gold"
                              : "neutral"
                        }
                      >
                        {entry.priority} priority
                      </Badge>
                    </div>
                    <h3 className="text-lg font-semibold text-[#1B1720]">
                      <Link
                        href={`/programs/${program.slug}`}
                        className="hover:text-[#8A263F]"
                      >
                        {program.name}
                      </Link>
                    </h3>
                    <div className="flex flex-wrap gap-4 text-xs text-[#47414C]">
                      <span>
                        Tuition:{" "}
                        <strong className="font-mono text-[#1B1720]">
                          {formatMoney(program.tuitionAnnualAmount, program.currency)}
                        </strong>
                      </span>
                      <span>
                        Cutoff:{" "}
                        <strong className="font-mono text-[#1B1720]">
                          {deadline.formattedDate} ({deadline.label})
                        </strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      aria-label={entry.isFavorite ? "Remove from favorites" : "Mark favorite"}
                      onClick={() => patchItem(entry.id, { isFavorite: !entry.isFavorite })}
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-md border transition-colors ${
                        entry.isFavorite
                          ? "border-[#A94C68] bg-[#F5EDF1] text-[#684657]"
                          : "border-[#DDD8DF] bg-[#FFFFFF] text-[#56505A] hover:text-[#1B1720]"
                      }`}
                    >
                      <Star className={`h-4 w-4 ${entry.isFavorite ? "fill-current" : ""}`} />
                    </button>

                    <NativeSelect
                      aria-label={`Priority for ${program.name}`}
                      value={entry.priority}
                      onChange={(e) =>
                        patchItem(
                          entry.id,
                          { priority: e.target.value as "high" | "medium" | "low" },
                          "Priority updated",
                        )
                      }
                      className="h-8 w-32 text-xs"
                    >
                      <option value="high">High priority</option>
                      <option value="medium">Medium priority</option>
                      <option value="low">Low priority</option>
                    </NativeSelect>

                    <NativeSelect
                      aria-label={`Category for ${program.name}`}
                      value={entry.categoryId ?? ""}
                      onChange={(e) =>
                        patchItem(
                          entry.id,
                          { categoryId: e.target.value || null },
                          "Category updated",
                        )
                      }
                      className="h-8 w-44 text-xs"
                    >
                      <option value="">Uncategorized</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </NativeSelect>

                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        startApplication(program.id, program.intakeTerms[0] ?? "Autumn 2027")
                      }
                    >
                      <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Start application
                    </Button>

                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={`Remove ${program.name} from shortlist`}
                      onClick={() => removeItem(entry.id)}
                      className="text-[#56505A] hover:text-[#9E342D]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {/* Notes editor */}
                <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-[#DDD8DF]">
                  <input
                    type="text"
                    aria-label={`Notes for ${program.name}`}
                    placeholder="Add personal research notes, referee plans, or prerequisite gaps..."
                    value={notesDraft[entry.id] ?? ""}
                    onChange={(e) =>
                      setNotesDraft((prev) => ({ ...prev, [entry.id]: e.target.value }))
                    }
                    className="flex-1 h-9 rounded-md border border-[#DDD8DF] bg-[#F6F5F7] px-3 text-xs text-[#1B1720]"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    loading={savingId === entry.id}
                    onClick={() =>
                      patchItem(entry.id, { notes: notesDraft[entry.id] ?? "" }, "Note saved")
                    }
                  >
                    <Save className="h-3.5 w-3.5" aria-hidden="true" />
                    Save note
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
