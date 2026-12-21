import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getUserProfile } from "@/lib/db/repositories/users";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  const headers = { "Cache-Control": "private, no-store" };
  if (!user) {
    return NextResponse.json({ user: null }, { status: 200, headers });
  }
  if (new URL(request.url).searchParams.get("summary") === "1") {
    return NextResponse.json({ user }, { headers });
  }
  const profile = await getUserProfile(user.id);
  return NextResponse.json({ user, profile }, { headers });
}
