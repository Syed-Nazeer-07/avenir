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

export default async function RoadmapPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/auth?next=/roadmap");

  const [milestones, profile, applications, programs] = await Promise.all([
    listRoadmapMilestones(user.id),
    getUserProfile(user.id),
    listApplications(user.id),
    getAllEnrichedPrograms(),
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
      />
    </AppShell>
  );
}
