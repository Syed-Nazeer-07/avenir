import type { ProgramRecord, UniversityRecord } from "@/types/domain";
import { LEGACY_VERIFIED_PROGRAMS } from "./programs-core";
import { EXPANSION_PROGRAMS_AMERICAS_UK } from "./programs-expansion-americas-uk";
import { EXPANSION_PROGRAMS_EUR_APAC } from "./programs-expansion-eur-apac";
import { EXPANSION_PROGRAMS_POSTGRAD } from "./programs-expansion-postgrad";
import { EXPANSION_PROGRAMS_GLOBAL } from "./programs-expansion-global";
import type { SeedProgramInput } from "./program-types";
import { VERIFIED_UNIVERSITIES } from "./universities";

const UNIVERSITY_BY_ID = new Map<string, UniversityRecord>(
  VERIFIED_UNIVERSITIES.map((u) => [u.id, u]),
);

const INSTITUTIONAL_DEPARTMENT_MAP: Record<string, string> = {
  "uni-mit": "Department of Electrical Engineering and Computer Science (EECS)",
  "uni-stanford": "Computer Science Department, School of Engineering",
  "uni-cmu": "School of Computer Science (SCS)",
  "uni-berkeley": "Department of Electrical Engineering and Computer Sciences (EECS)",
  "uni-cornell": "Department of Computer Science / Cornell Tech",
  "uni-princeton": "Department of Computer Science",
  "uni-uiuc": "Siebel School of Computing and Data Science",
  "uni-gatech": "College of Computing",
  "uni-umich": "Computer Science and Engineering (CSE)",
  "uni-uw": "Paul G. Allen School of Computer Science & Engineering",
  "uni-utaustin": "Department of Computer Science",
  "uni-columbia": "Fu Foundation School of Engineering and Applied Science",
  "uni-oxford": "Department of Computer Science",
  "uni-cambridge": "Department of Computer Science and Technology",
  "uni-imperial": "Department of Computing",
  "uni-ucl": "Department of Computer Science",
  "uni-edinburgh": "School of Informatics",
  "uni-manchester": "Department of Computer Science",
  "uni-kcl": "Department of Informatics",
  "uni-utoronto": "Department of Computer Science",
  "uni-ubc": "Department of Computer Science",
  "uni-waterloo": "David R. Cheriton School of Computer Science",
  "uni-mcgill": "School of Computer Science",
  "uni-alberta": "Department of Computing Science",
  "uni-udem": "Département d'informatique et de recherche opérationnelle (DIRO)",
  "uni-tum": "TUM School of Computation, Information and Technology (CIT)",
  "uni-rwth": "Department of Computer Science (Informatik)",
  "uni-kit": "KIT Department of Informatics",
  "uni-lmu": "Institute for Informatics",
  "uni-tuberlin": "Faculty IV — Electrical Engineering and Computer Science",
  "uni-saarland": "Saarland Informatics Campus",
  "uni-eth": "Department of Computer Science (D-INFK)",
  "uni-epfl": "School of Computer and Communication Sciences (IC)",
  "uni-uzh": "Department of Informatics (IfI)",
  "uni-basel": "Department of Mathematics and Computer Science",
  "uni-delft": "Faculty of Electrical Engineering, Mathematics & Computer Science (EEMCS)",
  "uni-uva": "Informatics Institute, Faculty of Science",
  "uni-tue": "Department of Mathematics and Computer Science",
  "uni-melbourne": "School of Computing and Information Systems",
  "uni-sydney": "School of Computer Science",
  "uni-unsw": "School of Computer Science and Engineering",
  "uni-nus": "NUS School of Computing",
  "uni-ntu": "College of Computing and Data Science (CCDS)",
  "uni-kth": "School of Electrical Engineering and Computer Science (EECS)",
  "uni-chalmers": "Department of Computer Science and Engineering",
  "uni-polytechnique": "Department of Computer Science (DIX) / IP Paris",
  "uni-sorbonne": "Faculty of Science & Engineering (UFR d'Ingénierie)",
  "uni-utokyo": "Graduate School of Information Science and Technology",
  "uni-kyoto": "Graduate School of Informatics",
  "uni-trinity-dublin": "School of Computer Science and Statistics",
};

function deriveDepartment(input: SeedProgramInput): string {
  if (input.department && input.department.trim().length > 0) {
    return input.department;
  }
  const nameLower = input.name.toLowerCase();
  if (nameLower.includes("architecture")) return "School of Architecture & Planning";
  if (nameLower.includes("public policy")) return "Blavatnik School of Government";
  if (nameLower.includes("financial economics")) return "Saïd Business School & Department of Economics";
  if (nameLower.includes("bioengineering")) return "Department of Bioengineering";
  if (nameLower.includes("physics")) return "Department of Physics";
  if (input.subject === "Electrical and Computer Engineering") {
    if (input.universityId === "uni-eth") return "Department of Information Technology and Electrical Engineering (D-ITET)";
    return "Department of Electrical and Computer Engineering";
  }
  return INSTITUTIONAL_DEPARTMENT_MAP[input.universityId] ?? `Department of ${input.subject}`;
}

function deriveAdmissionsCycle(input: SeedProgramInput): string {
  if (input.admissionsCycle) return input.admissionsCycle;
  if (input.intakeTerms.some((t) => t.includes("2027"))) return "2026-2027";
  return input.academicYear.replace("–", "-");
}

function enrichProgram(input: SeedProgramInput): ProgramRecord {
  const uni = UNIVERSITY_BY_ID.get(input.universityId);
  return {
    ...input,
    department: deriveDepartment(input),
    admissionsCycle: deriveAdmissionsCycle(input),
    fieldSources: {
      tuition: input.fieldSources?.tuition ?? uni?.tuitionScheduleUrl ?? input.sourceUrl,
      admissions: input.fieldSources?.admissions ?? uni?.admissionsPortalUrl ?? input.sourceUrl,
      deadlines: input.fieldSources?.deadlines ?? input.sourceUrl,
      language: input.fieldSources?.language ?? uni?.admissionsPortalUrl ?? input.sourceUrl,
    },
  };
}

const RAW_PROGRAMS: SeedProgramInput[] = [
  ...LEGACY_VERIFIED_PROGRAMS,
  ...EXPANSION_PROGRAMS_AMERICAS_UK,
  ...EXPANSION_PROGRAMS_EUR_APAC,
  ...EXPANSION_PROGRAMS_POSTGRAD,
  ...EXPANSION_PROGRAMS_GLOBAL,
];

export const VERIFIED_PROGRAMS: ProgramRecord[] = RAW_PROGRAMS.map(enrichProgram);
