import { NextResponse } from "next/server";
import { filterScholarships } from "@/lib/db/repositories/catalogue";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const items = await filterScholarships({
    q: searchParams.get("q") ?? undefined,
    country: searchParams.get("country") ?? undefined,
    coverage: searchParams.get("coverage") ?? undefined,
    degree: searchParams.get("degree") ?? undefined,
  });
  return NextResponse.json({ items, total: items.length });
}
