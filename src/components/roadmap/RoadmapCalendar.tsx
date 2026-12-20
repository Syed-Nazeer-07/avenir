"use client";

import React, { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { RoadmapMilestone } from "@/types/domain";

export interface CalendarDeadlineEvent {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  kind: "milestone" | "application";
  status: string;
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function buildRoadmapIcs(events: CalendarDeadlineEvent[]): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Avenir//Admissions Journey//EN",
  ];
  for (const ev of events) {
    const compactDate = ev.date.replace(/-/g, "");
    lines.push("BEGIN:VEVENT");
    lines.push(`UID:${ev.id}@avenir.edu`);
    lines.push(`DTSTART;VALUE=DATE:${compactDate}`);
    lines.push(`SUMMARY:${ev.title.replace(/[\r\n,;]/g, " ")}`);
    lines.push(`DESCRIPTION:Avenir ${ev.kind} (${ev.status})`);
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export function RoadmapCalendar({ events }: { events: CalendarDeadlineEvent[] }) {
  const initialDate = useMemo(() => {
    const sorted = [...events].sort((a, b) => a.date.localeCompare(b.date));
    const first = sorted[0]?.date ?? "2027-01-01";
    const [y, m] = first.split("-").map(Number);
    return { year: y || 2027, monthIndex: (m ? m - 1 : 0) };
  }, [events]);

  const [cursor, setCursor] = useState(initialDate);

  const monthLabel = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(cursor.year, cursor.monthIndex, 1)));

  const daysInMonth = new Date(Date.UTC(cursor.year, cursor.monthIndex + 1, 0)).getUTCDate();
  // Monday=0 .. Sunday=6
  const firstDow = (new Date(Date.UTC(cursor.year, cursor.monthIndex, 1)).getUTCDay() + 6) % 7;

  const eventsByDay = useMemo(() => {
    const map = new Map<number, CalendarDeadlineEvent[]>();
    const prefix = `${cursor.year}-${String(cursor.monthIndex + 1).padStart(2, "0")}-`;
    for (const ev of events) {
      if (!ev.date.startsWith(prefix)) continue;
      const day = Number(ev.date.slice(8, 10));
      const arr = map.get(day) ?? [];
      arr.push(ev);
      map.set(day, arr);
    }
    return map;
  }, [events, cursor]);

  function stepMonth(delta: number) {
    setCursor((prev) => {
      const nextDate = new Date(Date.UTC(prev.year, prev.monthIndex + delta, 1));
      return {
        year: nextDate.getUTCFullYear(),
        monthIndex: nextDate.getUTCMonth(),
      };
    });
  }

  return (
    <Card className="p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-[#191919]">{monthLabel}</h3>
          <p className="text-xs text-[#626262]">
            Deadlines and milestones scheduled in your personalized Avenir Journey
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label="Previous calendar month"
            onClick={() => stepMonth(-1)}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label="Next calendar month"
            onClick={() => stepMonth(1)}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-7 border-t border-l border-[#E2E2DF] rounded-md overflow-hidden">
        {WEEKDAYS.map((dayName) => (
          <div
            key={dayName}
            className="border-r border-b border-[#E2E2DF] bg-[#F7F7F5] px-2 py-1.5 text-[11px] font-semibold text-[#626262] text-center"
          >
            {dayName}
          </div>
        ))}

        {Array.from({ length: firstDow }).map((_, idx) => (
          <div
            key={`pad-${idx}`}
            className="min-h-[84px] border-r border-b border-[#E2E2DF] bg-[#FFFFFF]"
          />
        ))}

        {Array.from({ length: daysInMonth }).map((_, idx) => {
          const dayNum = idx + 1;
          const dayEvents = eventsByDay.get(dayNum) ?? [];
          return (
            <div
              key={dayNum}
              className="min-h-[84px] border-r border-b border-[#E2E2DF] bg-[#FFFFFF] p-1.5 space-y-1"
            >
              <span className="font-mono text-[11px] font-medium text-[#626262]">
                {dayNum}
              </span>
              {dayEvents.map((ev) => (
                <div
                  key={ev.id}
                  title={`${ev.date}: ${ev.title}`}
                  className={`rounded px-1.5 py-0.5 text-[10px] leading-tight truncate ${
                    ev.kind === "application"
                      ? "bg-[#242424] text-[#F7F7F5]"
                      : ev.status === "completed"
                        ? "bg-[#E8F2ED] text-[#1D5C43]"
                        : "bg-[#F2F2EF] text-[#515151]"
                  }`}
                >
                  {ev.title}
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

export function milestonesToCalendarEvents(
  milestones: RoadmapMilestone[],
  applicationDeadlines: { id: string; title: string; date: string; status: string }[],
): CalendarDeadlineEvent[] {
  const result: CalendarDeadlineEvent[] = [];
  for (const m of milestones) {
    if (m.dueDate) {
      result.push({
        id: m.id,
        date: m.dueDate,
        title: m.title,
        kind: "milestone",
        status: m.status,
      });
    }
  }
  for (const app of applicationDeadlines) {
    result.push({
      id: `app-${app.id}`,
      date: app.date,
      title: app.title,
      kind: "application",
      status: app.status,
    });
  }
  return result.sort((a, b) => a.date.localeCompare(b.date));
}
