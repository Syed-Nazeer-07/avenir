import { NextResponse } from "next/server";
import {
  getExchangeRates,
  searchProgramsPaginated,
} from "@/lib/db/repositories/catalogue";

function parseOptionalNumber(raw: string | null): number | undefined {
  if (!raw || raw.trim() === "") return undefined;
  const parsed = Number(raw);
  return Number.isNaN(parsed) ? undefined : parsed;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const page = Math.max(1, Number(searchParams.get("page") ?? 1) || 1);
  const pageSize = Math.min(200, Math.max(1, Number(searchParams.get("pageSize") ?? 24) || 24));

  const [result, rates] = await Promise.all([
    searchProgramsPaginated(
      {
        q: searchParams.get("q") ?? undefined,
        country: searchParams.get("country") ?? undefined,
        city: searchParams.get("city") ?? undefined,
        degree: searchParams.get("degree") ?? undefined,
        subject: searchParams.get("subject") ?? undefined,
        specialization: searchParams.get("specialization") ?? undefined,
        studyFormat: searchParams.get("studyFormat") ?? undefined,
        intake: searchParams.get("intake") ?? undefined,
        status: searchParams.get("status") ?? undefined,
        grePolicy: searchParams.get("gre") ?? undefined,
        hasScholarship: searchParams.get("scholarship") === "true",
        minDurationMonths: parseOptionalNumber(searchParams.get("minDurationMonths")),
        maxDurationMonths: parseOptionalNumber(searchParams.get("maxDurationMonths")),
        minTuitionUsd: parseOptionalNumber(searchParams.get("minTuitionUsd")),
        maxTuitionUsd: parseOptionalNumber(searchParams.get("maxTuitionUsd")),
        maxMinGpa: parseOptionalNumber(searchParams.get("maxMinGpa")),
        maxIelts: parseOptionalNumber(searchParams.get("maxIelts")),
        maxToefl: parseOptionalNumber(searchParams.get("maxToefl")),
        maxDeadlineDate: searchParams.get("maxDeadlineDate") ?? undefined,
        sort:
          (searchParams.get("sort") as
            | "tuition_asc"
            | "tuition_desc"
            | "deadline_asc"
            | "duration_asc"
            | "name_asc") ?? "deadline_asc",
      },
      page,
      pageSize,
    ),
    getExchangeRates(),
  ]);

  return NextResponse.json({
    items: result.items,
    total: result.total,
    page: result.page,
    pageSize: result.pageSize,
    totalPages: result.totalPages,
    rates,
  });
}
