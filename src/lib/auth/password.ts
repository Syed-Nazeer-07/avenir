import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const KEY_LENGTH = 64;

export function hashPassword(plainPassword: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(plainPassword, salt, KEY_LENGTH).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(plainPassword: string, storedHash: string | null): boolean {
  if (!storedHash || !storedHash.includes(":")) return false;
  const [salt, hexKey] = storedHash.split(":");
  if (!salt || !hexKey) return false;
  try {
    const keyBuffer = Buffer.from(hexKey, "hex");
    const derived = scryptSync(plainPassword, salt, KEY_LENGTH);
    if (keyBuffer.length !== derived.length) return false;
    return timingSafeEqual(keyBuffer, derived);
  } catch {
    return false;
  }
}
