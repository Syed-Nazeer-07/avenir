import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

export const OAUTH_STATE_COOKIE = "avenir_oauth_state";
export const OAUTH_NEXT_COOKIE = "avenir_oauth_next";
export const OAUTH_VERIFIER_COOKIE = "avenir_oauth_verifier";
export const OAUTH_LINK_COOKIE = "avenir_oauth_link";

export function createPkcePair(): {
  codeVerifier: string;
  codeChallenge: string;
  method: "S256";
} {
  const codeVerifier = randomBytes(32).toString("base64url");
  const codeChallenge = createHash("sha256").update(codeVerifier).digest("base64url");
  return { codeVerifier, codeChallenge, method: "S256" };
}

export function verifyOAuthStateEqual(
  received: string | null | undefined,
  expected: string | null | undefined,
): boolean {
  if (!received || !expected) return false;
  const a = Buffer.from(received, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length || a.length === 0) return false;
  return timingSafeEqual(a, b);
}
