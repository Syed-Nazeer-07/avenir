export type DeadlineUrgency =
  | "urgent"
  | "upcoming"
  | "planned"
  | "passed"
  | "rolling"
  | "unverified";

export interface DeadlineCalculation {
  deadlineIso: string | null;
  daysRemaining: number | null;
  urgency: DeadlineUrgency;
  formattedDate: string;
  label: string;
}

export function computeDeadlineState(
  deadlineIso: string | null,
  applicationStatus?: string,
  referenceDate: Date = new Date(),
): DeadlineCalculation {
  if (!deadlineIso) {
    if (applicationStatus === "rolling") {
      return {
        deadlineIso: null,
        daysRemaining: null,
        urgency: "rolling",
        formattedDate: "Rolling review",
        label: "Rolling admissions — check official portal for cohort cutoffs",
      };
    }
    return {
      deadlineIso: null,
      daysRemaining: null,
      urgency: "unverified",
      formattedDate: "Not published",
      label: "Verify current intake dates on official portal",
    };
  }

  const parsed = new Date(`${deadlineIso}T23:59:59Z`);
  if (Number.isNaN(parsed.getTime())) {
    return {
      deadlineIso,
      daysRemaining: null,
      urgency: "unverified",
      formattedDate: "Invalid date",
      label: "Verify deadline on official portal",
    };
  }

  const refUtc = Date.UTC(
    referenceDate.getUTCFullYear(),
    referenceDate.getUTCMonth(),
    referenceDate.getUTCDate(),
  );
  const targetUtc = Date.UTC(
    parsed.getUTCFullYear(),
    parsed.getUTCMonth(),
    parsed.getUTCDate(),
  );
  const daysRemaining = Math.round((targetUtc - refUtc) / (1000 * 60 * 60 * 24));

  const formattedDate = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(parsed);

  if (daysRemaining < 0) {
    return {
      deadlineIso,
      daysRemaining,
      urgency: "passed",
      formattedDate,
      label: `${Math.abs(daysRemaining)}d past published date`,
    };
  }
  if (daysRemaining === 0) {
    return {
      deadlineIso,
      daysRemaining: 0,
      urgency: "urgent",
      formattedDate,
      label: "Due today",
    };
  }
  if (daysRemaining <= 30) {
    return {
      deadlineIso,
      daysRemaining,
      urgency: "urgent",
      formattedDate,
      label: `${daysRemaining} days left`,
    };
  }
  if (daysRemaining <= 90) {
    return {
      deadlineIso,
      daysRemaining,
      urgency: "upcoming",
      formattedDate,
      label: `${daysRemaining} days left`,
    };
  }
  return {
    deadlineIso,
    daysRemaining,
    urgency: "planned",
    formattedDate,
    label: `${daysRemaining} days left`,
  };
}
