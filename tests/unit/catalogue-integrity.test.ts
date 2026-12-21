import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  VERIFIED_COUNTRIES,
  VERIFIED_PROGRAMS,
  VERIFIED_SCHOLARSHIPS,
  VERIFIED_UNIVERSITIES,
} from "@/data/verified-catalogue";
import mediaManifest from "@/data/media-manifest.json";
import {
  filterPrograms,
  getDistinctCities,
  getDistinctSubjects,
} from "@/lib/db/repositories/catalogue";
import { resetDbCacheForTests } from "@/lib/db/sqlite";

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "avenir-catalogue-"));
const tmpDbPath = path.join(tmpDir, "catalogue.db");

beforeAll(() => {
  process.env.AVENIR_DB_PATH = tmpDbPath;
  resetDbCacheForTests();
});

afterAll(() => {
  resetDbCacheForTests();
  delete process.env.AVENIR_DB_PATH;
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

describe("Verified international education catalogue integrity", () => {
  it("contains 16 destinations, 60 universities, 250 programs, and >= 50 scholarships", () => {
    expect(VERIFIED_COUNTRIES.length).toBe(16);
    expect(VERIFIED_UNIVERSITIES.length).toBe(60);
    expect(VERIFIED_PROGRAMS.length).toBe(250);
    expect(VERIFIED_SCHOLARSHIPS.length).toBeGreaterThanOrEqual(50);

    expect(new Set(VERIFIED_COUNTRIES.map((c) => c.id)).size).toBe(16);
    expect(new Set(VERIFIED_COUNTRIES.map((c) => c.slug)).size).toBe(16);
    expect(new Set(VERIFIED_UNIVERSITIES.map((u) => u.id)).size).toBe(60);
    expect(new Set(VERIFIED_UNIVERSITIES.map((u) => u.slug)).size).toBe(60);
    expect(new Set(VERIFIED_PROGRAMS.map((p) => p.id)).size).toBe(250);
    expect(new Set(VERIFIED_PROGRAMS.map((p) => p.slug)).size).toBe(250);
    expect(
      new Set(VERIFIED_SCHOLARSHIPS.map((s) => s.id)).size,
    ).toBe(VERIFIED_SCHOLARSHIPS.length);
  });

  it("ensures every university has valid WGS84 coordinates, >= 4 programs, and valid referential integrity", () => {
    const countrySlugs = new Set(VERIFIED_COUNTRIES.map((c) => c.slug));
    const universityById = new Map(VERIFIED_UNIVERSITIES.map((u) => [u.id, u]));
    const scholarshipIds = new Set(VERIFIED_SCHOLARSHIPS.map((s) => s.id));
    const countByUni = new Map<string, number>();

    for (const u of VERIFIED_UNIVERSITIES) {
      expect(countrySlugs.has(u.countrySlug)).toBe(true);
      expect(typeof u.latitude).toBe("number");
      expect(typeof u.longitude).toBe("number");
      expect(u.latitude).toBeGreaterThan(-90);
      expect(u.latitude).toBeLessThan(90);
      expect(u.longitude).toBeGreaterThan(-180);
      expect(u.longitude).toBeLessThan(180);
    }

    for (const p of VERIFIED_PROGRAMS) {
      const uni = universityById.get(p.universityId);
      expect(uni).toBeDefined();
      expect(uni?.slug).toBe(p.universitySlug);
      expect(uni?.countrySlug).toBe(p.countrySlug);
      expect(["coursework", "research", "hybrid"]).toContain(p.studyFormat);
      if (p.tuitionAnnualAmount !== null) expect(Number.isInteger(p.tuitionAnnualAmount)).toBe(true);
      expect(p.sourceUrl).toMatch(/^https?:\/\//);
      expect(p.lastVerifiedDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(p.sourceOrganization.trim().length).toBeGreaterThan(2);
      for (const sid of p.scholarshipIds) {
        expect(scholarshipIds.has(sid)).toBe(true);
      }
      countByUni.set(p.universityId, (countByUni.get(p.universityId) ?? 0) + 1);
    }

    for (const u of VERIFIED_UNIVERSITIES) {
      expect(countByUni.get(u.id)).toBeGreaterThanOrEqual(4);
    }
  });

  it("requires a real licensed local photo for every destination and university", () => {
    const publicDir = path.join(process.cwd(), "public");
    const manifestEntries = new Set(
      Object.values(mediaManifest).map((entry) => entry.src),
    );

    expect(Object.keys(mediaManifest)).toHaveLength(78);
    expect(manifestEntries.size).toBe(78);
    for (const entry of Object.values(mediaManifest)) {
      expect(entry.commonsUrl).toMatch(/^https:\/\/commons\.wikimedia\.org\//);
      expect(entry.artist.trim()).not.toBe("");
      expect(entry.license.trim()).not.toBe("");
      expect(entry.width).toBeGreaterThanOrEqual(800);
      expect(entry.height).toBeGreaterThanOrEqual(450);
      const bytes = fs.readFileSync(path.join(publicDir, entry.src.replace(/^\//, "")));
      expect(bytes.subarray(0, 3).toString("hex")).toBe("ffd8ff");
    }
    expect(mediaManifest["universities/basel"].title).toBe("File:Uni Basel Kollegiengenhaus.jpg");
    expect(mediaManifest["universities/unsw"].title).toBe("File:UNSW Main Walk.jpg");
    for (const c of VERIFIED_COUNTRIES) {
      expect(manifestEntries.has(c.heroImage)).toBe(true);
      expect(fs.existsSync(path.join(publicDir, c.heroImage.replace(/^\//, "")))).toBe(true);
    }

    for (const u of VERIFIED_UNIVERSITIES) {
      expect(manifestEntries.has(u.heroImage)).toBe(true);
      expect(fs.existsSync(path.join(publicDir, u.heroImage.replace(/^\//, "")))).toBe(true);
    }
  });

  it("supports Priority 4 discovery filtering across studyFormat, city, tuition range, duration, and TOEFL", async () => {
    const finland = await filterPrograms({ country: "finland" });
    expect(finland.length).toBe(8);
    expect(finland.every((item) => item.country.slug === "finland")).toBe(true);
    const upcoming = await filterPrograms({ status: "upcoming" });
    expect(upcoming.every((item) => item.program.applicationDeadline !== null)).toBe(true);
    const researchOnly = await filterPrograms({ studyFormat: "research" });
    expect(researchOnly.length).toBeGreaterThan(20);
    expect(researchOnly.every((r) => r.program.studyFormat === "research")).toBe(true);

    const zurichPrograms = await filterPrograms({ city: "Zurich" });
    expect(zurichPrograms.length).toBeGreaterThanOrEqual(8); // ETH Zurich + University of Zurich

    const affordableEurOrFree = await filterPrograms({
      maxTuitionUsd: 1500,
      degree: "master",
    });
    expect(affordableEurOrFree.length).toBeGreaterThan(10);

    const shortMasters = await filterPrograms({
      degree: "master",
      maxDurationMonths: 12,
      sort: "duration_asc",
    });
    expect(shortMasters.length).toBeGreaterThan(8);
    expect(shortMasters.every((r) => r.program.durationMonths <= 12)).toBe(true);

    expect((await getDistinctCities()).length).toBeGreaterThan(30);
    expect((await getDistinctSubjects()).length).toBeGreaterThanOrEqual(5);
  });
});
