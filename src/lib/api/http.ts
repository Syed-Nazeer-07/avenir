import { NextResponse } from "next/server";
import { getCurrentUser, type AuthenticatedUser } from "@/lib/auth/session";

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function requireApiUser(): Promise<
  { user: AuthenticatedUser; errorResponse: null } | { user: null; errorResponse: NextResponse }
> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      user: null,
      errorResponse: NextResponse.json({ error: "Authentication required." }, { status: 401 }),
    };
  }
  return { user, errorResponse: null };
}

export async function requireAdminApiUser(): Promise<
  { user: AuthenticatedUser; errorResponse: null } | { user: null; errorResponse: NextResponse }
> {
  const auth = await requireApiUser();
  if (auth.errorResponse) return auth;
  if (auth.user.role !== "admin") {
    return {
      user: null,
      errorResponse: NextResponse.json({ error: "Administrator permissions required." }, { status: 403 }),
    };
  }
  return auth;
}

export async function safeJson<T = unknown>(request: Request): Promise<T | null> {
  try {
    return (await request.json()) as T;
  } catch {
    return null;
  }
}
