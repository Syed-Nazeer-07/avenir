import { NextResponse, type NextRequest } from "next/server";
import { verifySameOriginRequest } from "@/lib/security/csrf";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/match",
  "/shortlist",
  "/eligibility",
  "/applications",
  "/documents",
  "/roadmap",
  "/financial-planner",
  "/profile",
  "/onboarding",
  "/admin",
];

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname.startsWith("/api/")) {
    const csrfCheck = verifySameOriginRequest(request);
    if (!csrfCheck.ok) {
      return NextResponse.json(
        { error: csrfCheck.reason ?? "Cross-origin request rejected." },
        { status: 403 },
      );
    }
    return NextResponse.next();
  }

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  if (!isProtected) {
    return NextResponse.next();
  }

  const hasLocalSession = Boolean(request.cookies.get("avenir_session")?.value);
  const hasSupabaseSession = request.cookies
    .getAll()
    .some((cookie) => cookie.name.startsWith("sb-") && cookie.name.includes("auth-token"));

  if (!hasLocalSession && !hasSupabaseSession) {
    const loginUrl = new URL("/auth", request.url);
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/api/:path*",
    "/dashboard/:path*",
    "/match/:path*",
    "/shortlist/:path*",
    "/eligibility/:path*",
    "/applications/:path*",
    "/documents/:path*",
    "/roadmap/:path*",
    "/financial-planner/:path*",
    "/profile/:path*",
    "/onboarding/:path*",
    "/admin/:path*",
  ],
};
