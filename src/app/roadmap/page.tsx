import React from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { RoadmapWorkspace } from "@/components/roadmap/RoadmapWorkspace";
import { getCurrentUser } from "@/lib/auth/session";
import { getAllEnrichedPrograms } from "@/lib/db/repositories/catalogue";
import { getUserProfile } from "@/lib/db/repositories/users";
import {
  listApplications,
  listRoadmapMilestones,
} from "@/lib/db/repositories/workspace";
import { listUserNotifications } from "@/lib/notifications/dispatcher";

export default async function RoadmapPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/auth?next=/roadmap");

  const [milestones, profile, applications, programs, notifications] = await Promise.all([
    listRoadmapMilestones(user.id),
    getUserProfile(user.id),
    listApplications(user.id),
    getAllEnrichedPrograms(),
    listUserNotifications(user.id, 30),
  ]);

  return (
    <AppShell
      user={user}
      title="Avenir Journey"
      subtitle="Interactive admissions milestones, calendar timeline, and deadline alerts"
    >
      <RoadmapWorkspace
        initialMilestones={milestones}
        initialNotificationPrefs={
          profile?.notificationPreferences ?? {
            inAppDeadlines: true,
            emailDeadlines: false,
            leadDays: 14,
          }
        }
        applications={applications}
        programs={programs}
        initialNotifications={notifications}
      />
    </AppShell>
  );
}
