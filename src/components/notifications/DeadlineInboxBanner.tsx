"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Bell, Check } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { NotificationDeliveryRecord } from "@/lib/notifications/dispatcher";

export function DeadlineInboxBanner({
  initialNotifications,
  fallbackAlert,
  leadDays,
}: {
  initialNotifications: NotificationDeliveryRecord[];
  fallbackAlert: {
    count: number;
    nextUniversityName: string;
    nextProgramName: string;
    formattedDate: string;
  } | null;
  leadDays: number;
}) {
  const [items, setItems] = useState<NotificationDeliveryRecord[]>(
    initialNotifications.filter((n) => !n.readAt),
  );
  const [busyId, setBusyId] = useState<string | null>(null);

  async function markRead(id: string) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/notifications/${id}`, { method: "PATCH" });
      if (res.ok) {
        setItems((prev) => prev.filter((item) => item.id !== id));
      }
    } finally {
      setBusyId(null);
    }
  }

  if (items.length === 0 && !fallbackAlert) {
    return null;
  }

  if (items.length > 0) {
    const first = items[0];
    return (
      <Card className="p-4 border-[#E5CFA2] bg-[#FCF7ED] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 text-xs text-ink-secondary">
          <Bell className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-semibold text-ink">
              {items.length} unread deadline reminder{items.length === 1 ? "" : "s"}
            </p>
            <p className="text-ink-secondary mt-0.5">
              {first.title} {first.dueDate ? `(Due ${first.dueDate})` : ""}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            loading={busyId === first.id}
            onClick={() => markRead(first.id)}
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            Mark read
          </Button>
          <Link href="/roadmap">
            <Button variant="outline" size="sm">
              Open Journey &amp; Alerts
            </Button>
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-4 border-[#E5CFA2] bg-[#FCF7ED] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-start gap-2.5 text-xs text-ink-secondary">
        <Bell className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <p className="font-semibold text-ink">
            {fallbackAlert!.count} upcoming deadline{fallbackAlert!.count === 1 ? "" : "s"} within{" "}
            {leadDays} days
          </p>
          <p className="text-ink-secondary mt-0.5">
            Next: {fallbackAlert!.nextUniversityName} — {fallbackAlert!.nextProgramName} (
            {fallbackAlert!.formattedDate})
          </p>
        </div>
      </div>
      <Link href="/roadmap" className="shrink-0">
        <Button variant="outline" size="sm">
          Open Journey &amp; Alerts
        </Button>
      </Link>
    </Card>
  );
}
