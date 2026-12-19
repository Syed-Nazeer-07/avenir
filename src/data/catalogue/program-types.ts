import type { ProgramRecord } from "@/types/domain";

export type SeedProgramInput = Omit<
  ProgramRecord,
  "department" | "admissionsCycle" | "fieldSources"
> &
  Partial<Pick<ProgramRecord, "department" | "admissionsCycle" | "fieldSources">>;
