#!/usr/bin/env node
/**
 * Restore missing local photos using the exact reviewed Wikimedia Commons files
 * in media-manifest.json. Never select a replacement by search relevance.
 * To add or change a photo, review its subject, license and composition first.
 */
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
const root = process.cwd();
const manifest = JSON.parse(await fs.readFile(path.join(root, "src/data/media-manifest.json"), "utf8"));
const userAgent = "AvenirEduPlatform/1.0 (open-license academic catalogue)";
async function get(url) {
  const response = await fetch(url, { headers: { "User-Agent": userAgent }, signal: AbortSignal.timeout(25000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${url}`);
  return response;
}
function plainText(value) { return String(value ?? "").replace(/<[^>]+>/g, "").trim(); }
const failed = [];
for (const [key, entry] of Object.entries(manifest)) {
  const destination = path.join(root, "public", entry.src.replace(/^\//, ""));
  const exists = await fs.stat(destination).catch(() => null);
  if (exists?.size) { console.log("[KEEP]", key); continue; }
  try {
    if (!entry.title.startsWith("File:") || !entry.commonsUrl.startsWith("https://commons.wikimedia.org/")) throw new Error("No reviewed Commons file");
    const params = new URLSearchParams({ action: "query", titles: entry.title, prop: "imageinfo", iiprop: "url|size|mime|extmetadata", iiurlwidth: "1280", format: "json" });
    const payload = await (await get(`https://commons.wikimedia.org/w/api.php?${params}`)).json();
    const info = Object.values(payload?.query?.pages ?? {})[0]?.imageinfo?.[0];
    if (!info) throw new Error("Missing source metadata");
    const license = plainText(info.extmetadata?.LicenseShortName?.value);
    if (license !== entry.license) throw new Error(`License changed (${entry.license} → ${license}); review manually`);
    let restored = false;
    for (const url of [info.thumburl, info.size <= 24000000 ? info.url : null].filter(Boolean)) {
      try {
        const image = Buffer.from(await (await get(url)).arrayBuffer());
        const metadata = await sharp(image).metadata();
        if ((metadata.width ?? 0) < 750 || (metadata.height ?? 0) < 450) throw new Error("Photo is too small");
        await fs.mkdir(path.dirname(destination), { recursive: true });
        await sharp(image).rotate().resize({ width: 1600, height: 1300, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 86, progressive: true }).toFile(destination);
        restored = true;
        break;
      } catch (error) { console.warn("[RETRY]", key, error.message); }
    }
    if (!restored) throw new Error("No usable original photo response");
    console.log("[RESTORED]", key);
  } catch (error) { failed.push(key); console.error("[FAIL]", key, error.message); }
}
console.log(`Reviewed manifest: ${Object.keys(manifest).length} photos; ${failed.length} failed.`);
if (failed.length) process.exitCode = 1;
