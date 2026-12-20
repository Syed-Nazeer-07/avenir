import type { ProgramRecord, ScholarshipRecord, UniversityRecord } from "@/types/domain";

export interface DuplicateIssue {
  type: "duplicate_slug" | "duplicate_program_name";
  ids: string[];
  detail: string;
}

export interface StaleRecordIssue {
  entityType: "university" | "program" | "scholarship";
  id: string;
  name: string;
  lastVerifiedDate: string;
  daysSinceVerified: number;
}

export interface MissingFieldIssue {
  programId: string;
  universitySlug: string;
  name: string;
  verificationStatus: ProgramRecord["verificationStatus"];
  missingFields: string[];
  sourceUrl: string;
}

export interface LinkSyntaxIssue {
  entityType: "university" | "program" | "scholarship";
  id: string;
  field: string;
  url: string;
}

export interface ExpiredDeadlineIssue {
  entityType: "program" | "scholarship";
  id: string;
  name: string;
  deadline: string;
  academicYear: string;
  sourceUrl: string;
}

export interface CatalogueIntegrityReport {
  checkedAt: string;
  counts: {
    universities: number;
    programs: number;
    scholarships: number;
    verifiedPrograms: number;
    partialPrograms: number;
    unverifiedPrograms: number;
  };
  duplicates: DuplicateIssue[];
  staleRecords: StaleRecordIssue[];
  missingDataQueue: MissingFieldIssue[];
  expiredDeadlines: ExpiredDeadlineIssue[];
  invalidLinks: LinkSyntaxIssue[];
}

function isValidHttpUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

export function auditCatalogueIntegrity(params: {
  universities: UniversityRecord[];
  programs: ProgramRecord[];
  scholarships: ScholarshipRecord[];
  referenceDate?: Date;
  staleAfterDays?: number;
}): CatalogueIntegrityReport {
  const ref = params.referenceDate ?? new Date();
  const staleAfterDays = params.staleAfterDays ?? 180;

  const duplicates: DuplicateIssue[] = [];
  const slugMap = new Map<string, string[]>();
  const uniNameMap = new Map<string, string[]>();

  for (const p of params.programs) {
    const slugList = slugMap.get(p.slug) ?? [];
    slugList.push(p.id);
    slugMap.set(p.slug, slugList);

    const compositeKey = `${p.universityId}::${p.degreeLevel}::${p.name.trim().toLowerCase()}`;
    const nameList = uniNameMap.get(compositeKey) ?? [];
    nameList.push(p.id);
    uniNameMap.set(compositeKey, nameList);
  }

  for (const [slug, ids] of slugMap.entries()) {
    if (ids.length > 1) {
      duplicates.push({
        type: "duplicate_slug",
        ids,
        detail: `Duplicate program slug "${slug}" shared by ${ids.join(", ")}`,
      });
    }
  }

  for (const [key, ids] of uniNameMap.entries()) {
    if (ids.length > 1) {
      duplicates.push({
        type: "duplicate_program_name",
        ids,
        detail: `Duplicate university+degree+name entry (${key})`,
      });
    }
  }

  const staleRecords: StaleRecordIssue[] = [];
  const inspectStale = (
    entityType: StaleRecordIssue["entityType"],
    id: string,
    name: string,
    lastVerifiedDate: string,
  ) => {
    const parsed = new Date(`${lastVerifiedDate}T12:00:00Z`);
    if (Number.isNaN(parsed.getTime())) {
      staleRecords.push({
        entityType,
        id,
        name,
        lastVerifiedDate,
        daysSinceVerified: 9999,
      });
      return;
    }
    const diffDays = Math.floor((ref.getTime() - parsed.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays > staleAfterDays) {
      staleRecords.push({
        entityType,
        id,
        name,
        lastVerifiedDate,
        daysSinceVerified: diffDays,
      });
    }
  };

  for (const u of params.universities) inspectStale("university", u.id, u.name, u.lastVerifiedDate);
  for (const p of params.programs) inspectStale("program", p.id, p.name, p.lastVerifiedDate);
  for (const s of params.scholarships) inspectStale("scholarship", s.id, s.name, s.lastVerifiedDate);

  const missingDataQueue: MissingFieldIssue[] = [];
  for (const p of params.programs) {
    const missingFields: string[] = [];
    if (p.tuitionAnnualAmount === null) missingFields.push("Annual tuition");
    if (p.applicationDeadline === null && p.applicationStatus !== "rolling") {
      missingFields.push("Application deadline");
    }
    if (p.minGpa4Scale === null) missingFields.push("Numeric GPA cutoff (holistic)");
    if (p.ieltsMin === null && p.toeflMin === null) missingFields.push("Published IELTS/TOEFL min");
    if (p.grePolicy === "unverified") missingFields.push("GRE policy");

    if (p.verificationStatus !== "verified" || missingFields.length > 0) {
      missingDataQueue.push({
        programId: p.id,
        universitySlug: p.universitySlug,
        name: p.name,
        verificationStatus: p.verificationStatus,
        missingFields,
        sourceUrl: p.sourceUrl,
      });
    }
  }

  const invalidLinks: LinkSyntaxIssue[] = [];
  for (const u of params.universities) {
    if (!isValidHttpUrl(u.officialWebsiteUrl)) {
      invalidLinks.push({ entityType: "university", id: u.id, field: "officialWebsiteUrl", url: u.officialWebsiteUrl });
    }
    if (!isValidHttpUrl(u.sourceUrl)) {
      invalidLinks.push({ entityType: "university", id: u.id, field: "sourceUrl", url: u.sourceUrl });
    }
  }
  for (const p of params.programs) {
    if (!isValidHttpUrl(p.sourceUrl)) {
      invalidLinks.push({ entityType: "program", id: p.id, field: "sourceUrl", url: p.sourceUrl });
    }
  }
  for (const s of params.scholarships) {
    if (!isValidHttpUrl(s.sourceUrl)) {
      invalidLinks.push({ entityType: "scholarship", id: s.id, field: "sourceUrl", url: s.sourceUrl });
    }
  }

  const todayIso = ref.toISOString().slice(0, 10);
  const expiredDeadlines: ExpiredDeadlineIssue[] = [];
  for (const p of params.programs) {
    if (
      p.applicationDeadline &&
      p.applicationDeadline < todayIso &&
      p.applicationStatus !== "closed"
    ) {
      expiredDeadlines.push({
        entityType: "program",
        id: p.id,
        name: p.name,
        deadline: p.applicationDeadline,
        academicYear: p.academicYear,
        sourceUrl: p.sourceUrl,
      });
    }
  }
  for (const s of params.scholarships) {
    if (s.deadline && s.deadline < todayIso) {
      expiredDeadlines.push({
        entityType: "scholarship",
        id: s.id,
        name: s.name,
        deadline: s.deadline,
        academicYear: s.academicYear,
        sourceUrl: s.sourceUrl,
      });
    }
  }

  return {
    checkedAt: ref.toISOString(),
    counts: {
      universities: params.universities.length,
      programs: params.programs.length,
      scholarships: params.scholarships.length,
      verifiedPrograms: params.programs.filter((p) => p.verificationStatus === "verified").length,
      partialPrograms: params.programs.filter((p) => p.verificationStatus === "partial").length,
      unverifiedPrograms: params.programs.filter((p) => p.verificationStatus === "unverified").length,
    },
    duplicates,
    staleRecords,
    missingDataQueue,
    expiredDeadlines,
    invalidLinks,
  };
}

export function isPublicHttpsHostname(urlString: string): boolean {
  try {
    const parsed = new URL(urlString);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host.startsWith("127.") ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host === "::1" ||
      host.endsWith(".local") ||
      host.endsWith(".internal")
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}
