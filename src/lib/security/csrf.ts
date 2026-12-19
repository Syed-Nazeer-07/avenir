function safeOrigin(urlLike: string): string | null {
  try {
    return new URL(urlLike).origin;
  } catch {
    return null;
  }
}

/**
 * Verifies state-changing browser requests against Origin / Referer / Sec-Fetch-Site headers
 * to mitigate Cross-Site Request Forgery alongside SameSite=Lax HTTP-only cookies.
 */
export function verifySameOriginRequest(request: Request): {
  ok: boolean;
  reason?: string;
} {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return { ok: true };
  }

  const secFetchSite = request.headers.get("sec-fetch-site");
  if (secFetchSite && secFetchSite.toLowerCase() === "cross-site") {
    return { ok: false, reason: "Cross-site fetch rejected." };
  }

  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const configuredOrigin = process.env.NEXT_PUBLIC_APP_URL
    ? safeOrigin(process.env.NEXT_PUBLIC_APP_URL)
    : null;

  const originHeader = request.headers.get("origin");
  if (originHeader) {
    const parsedOrigin = safeOrigin(originHeader);
    if (!parsedOrigin) {
      return { ok: false, reason: "Malformed Origin header." };
    }
    const originHost = new URL(parsedOrigin).host;
    if (host && originHost === host) return { ok: true };
    if (configuredOrigin && parsedOrigin === configuredOrigin) return { ok: true };
    return { ok: false, reason: "Cross-origin state modification rejected." };
  }

  const refererHeader = request.headers.get("referer");
  if (refererHeader) {
    const parsedReferer = safeOrigin(refererHeader);
    if (!parsedReferer) {
      return { ok: false, reason: "Malformed Referer header." };
    }
    const refererHost = new URL(parsedReferer).host;
    if (host && refererHost === host) return { ok: true };
    if (configuredOrigin && parsedReferer === configuredOrigin) return { ok: true };
    return { ok: false, reason: "Cross-site Referer rejected." };
  }

  return { ok: true };
}
