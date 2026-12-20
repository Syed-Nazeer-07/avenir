"use client";

import type { ImageLoaderProps } from "next/image";

const WIDTHS = [256, 384, 640, 960, 1200] as const;

/** Static responsive WebP variants, generated before dev and production builds. */
export default function campusLoader({ src, width }: ImageLoaderProps): string {
  if (!/^\/images\/(editorial|destinations|universities)\/[a-z0-9-]+\.jpg$/i.test(src)) {
    return src;
  }
  const variant = WIDTHS.find((candidate) => candidate >= width) ?? WIDTHS[WIDTHS.length - 1];
  return src.replace(/^\/images\//, "/images/optimized-v1/").replace(/\.jpg$/i, `-${variant}.webp`);
}
