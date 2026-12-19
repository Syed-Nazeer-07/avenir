import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/api/http";
import { regenerateUserRoadmap } from "@/lib/db/repositories/workspace";

export async function POST() {
  const auth = await requireApiUser();
  if (auth.errorResponse) return auth.errorResponse;

  const items = await regenerateUserRoadmap(auth.user.id);
  return NextResponse.json({ items });
}
