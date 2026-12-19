import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getUserProfile } from "@/lib/db/repositories/users";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ user: null }, { status: 200 });
  }
  const profile = await getUserProfile(user.id);
  return NextResponse.json({ user, profile });
}
