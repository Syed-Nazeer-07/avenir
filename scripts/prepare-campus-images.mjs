import { mkdir, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
// Next installs sharp as its native image optimizer (pinned in the lockfile).
import sharp from "sharp";
const root = fileURLToPath(new URL("../public/images/", import.meta.url));
const widths = [256, 384, 640, 960, 1200];
const groups = ["editorial", "destinations", "universities"];
let generated = 0;
let totalBytes = 0;

for (const group of groups) {
  const sourceDir = path.join(root, group);
  const outputDir = path.join(root, "optimized-v2", group);
  await mkdir(outputDir, { recursive: true });
  const filenames = (await readdir(sourceDir)).filter((name) => /\.jpg$/i.test(name));
  for (const filename of filenames) {
    const source = path.join(sourceDir, filename);
    const original = await stat(source);
    for (const width of widths) {
      const out = path.join(outputDir, filename.replace(/\.jpg$/i, `-${width}.webp`));
      // Reuse variants during local development unless the source has changed.
      const existing = await stat(out).catch(() => null);
      if (!existing || existing.mtimeMs < original.mtimeMs || existing.size === 0) {
        await sharp(source)
          .rotate()
          .resize({ width, withoutEnlargement: true })
          .webp({ quality: width >= 960 ? 78 : 73, effort: 3 })
          .toFile(out);
        generated++;
      }
      totalBytes += (await stat(out)).size;
    }
  }
}

console.log(`Campus images: ${generated} generated, ${(totalBytes / 1024 / 1024).toFixed(2)} MB responsive WebP assets ready.`);
