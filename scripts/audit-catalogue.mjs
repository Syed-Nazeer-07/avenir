#!/usr/bin/env node
import dns from "node:dns";
import http from "node:http";
import https from "node:https";
import { auditCatalogueIntegrity } from "../src/lib/catalogue/integrity.ts";

dns.setDefaultResultOrder("ipv4first");

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36";

function requestNodeGet(urlStr, timeoutMs = 10000) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (resObj) => {
      if (!settled) {
        settled = true;
        clearTimeout(hardTimer);
        resolve(resObj);
      }
    };
    const hardTimer = setTimeout(
      () => finish({ url: urlStr, ok: false, error: "ETIMEDOUT" }),
      timeoutMs + 1000,
    );

    function hop(curr, redirectsLeft) {
      let parsed;
      try {
        parsed = new URL(curr);
      } catch {
        finish({ url: urlStr, ok: false, error: "INVALID_URL" });
        return;
      }
      const mod = parsed.protocol === "http:" ? http : https;
      const req = mod.request(
        parsed,
        {
          method: "GET",
          timeout: timeoutMs,
          headers: {
            "User-Agent": UA,
            Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.9",
            Connection: "close",
          },
        },
        (res) => {
          const status = res.statusCode ?? 0;
          const loc = res.headers.location;
          res.resume();
          if (status >= 300 && status < 400 && loc && redirectsLeft > 0) {
            try {
              const nextUrl = new URL(loc, curr).href;
              hop(nextUrl, redirectsLeft - 1);
              return;
            } catch {
              finish({ url: urlStr, ok: false, status, error: "BAD_REDIRECT" });
              return;
            }
          }
          finish({
            url: urlStr,
            ok: status >= 200 && status < 400,
            status,
          });
        },
      );
      req.on("timeout", () => req.destroy(new Error("ETIMEDOUT")));
      req.on("error", (err) => {
        const code = err && typeof err === "object" && "code" in err ? String(err.code) : "";
        finish({
          url: urlStr,
          ok: false,
          error: code || (err instanceof Error ? err.message : "Network error"),
        });
      });
      req.end();
    }

    hop(urlStr, 5);
  });
}

async function checkUrlReachability(url) {
  try {
    const res = await fetch(url, {
      method: "HEAD",
      redirect: "follow",
      signal: AbortSignal.timeout(10000),
      headers: {
        "User-Agent": UA,
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      },
    });
    if (res.ok) {
      return { url, ok: true, status: res.status };
    }
    if (![400, 403, 404, 405, 500, 501, 503].includes(res.status)) {
      return { url, ok: false, status: res.status };
    }
  } catch {
    // Fall back to GET over node:https/http (avoids Node 24 undici body-close assertion)
  }
  return requestNodeGet(url, 10000);
}

async function checkAllCatalogueLinks({ countries, universities, programs, scholarships }) {
  const urlRefs = new Map();
  const pushRef = (url, ref) => {
    if (!url || typeof url !== "string") return;
    const arr = urlRefs.get(url) ?? [];
    arr.push(ref);
    urlRefs.set(url, arr);
  };

  for (const c of countries) {
    pushRef(c.sourceUrl, `${c.id}.sourceUrl`);
    pushRef(c.officialStudyPortalUrl, `${c.id}.officialStudyPortalUrl`);
    pushRef(c.visaGuideUrl, `${c.id}.visaGuideUrl`);
  }
  for (const u of universities) {
    pushRef(u.officialWebsiteUrl, `${u.id}.officialWebsiteUrl`);
    pushRef(u.admissionsPortalUrl, `${u.id}.admissionsPortalUrl`);
    pushRef(u.tuitionScheduleUrl, `${u.id}.tuitionScheduleUrl`);
    pushRef(u.sourceUrl, `${u.id}.sourceUrl`);
  }
  for (const p of programs) {
    pushRef(p.sourceUrl, `${p.id}.sourceUrl`);
    if (p.fieldSources) {
      for (const [k, v] of Object.entries(p.fieldSources)) {
        pushRef(v, `${p.id}.fieldSources.${k}`);
      }
    }
  }
  for (const s of scholarships) {
    pushRef(s.sourceUrl, `${s.id}.sourceUrl`);
  }

  const urls = [...urlRefs.keys()];
  const results = new Array(urls.length);
  let cursor = 0;
  const concurrency = 16;

  await Promise.all(
    Array.from({ length: concurrency }, async () => {
      while (cursor < urls.length) {
        const i = cursor++;
        results[i] = await checkUrlReachability(urls[i]);
      }
    }),
  );

  let ok2xx = 0;
  let waf403 = 0;
  let broken404 = 0;
  let enotfound = 0;
  let otherErr = 0;
  const brokenList = [];
  const otherList = [];

  for (const r of results) {
    if (r.ok) {
      ok2xx++;
    } else if (r.status === 403 || r.status === 429) {
      waf403++;
    } else if (r.status === 404 || r.status === 410) {
      broken404++;
      brokenList.push({ status: r.status, url: r.url, refs: urlRefs.get(r.url) });
    } else if (r.error === "ENOTFOUND") {
      enotfound++;
      brokenList.push({ error: r.error, url: r.url, refs: urlRefs.get(r.url) });
    } else {
      otherErr++;
      otherList.push({
        ...(r.status ? { status: r.status } : {}),
        ...(r.error ? { error: r.error } : {}),
        url: r.url,
        refs: urlRefs.get(r.url),
      });
    }
  }

  return {
    total: urls.length,
    ok2xx,
    waf403,
    broken404,
    enotfound,
    otherErr,
    brokenList,
    otherList,
  };
}

async function main() {
  const checkLinks = process.argv.includes("--check-links");

  const { VERIFIED_COUNTRIES } = await import("../src/data/catalogue/countries.ts");
  const { VERIFIED_UNIVERSITIES } = await import("../src/data/catalogue/universities.ts");
  const { LEGACY_VERIFIED_PROGRAMS } = await import("../src/data/catalogue/programs-core.ts");
  const { EXPANSION_PROGRAMS_AMERICAS_UK } = await import(
    "../src/data/catalogue/programs-expansion-americas-uk.ts"
  );
  const { EXPANSION_PROGRAMS_EUR_APAC } = await import(
    "../src/data/catalogue/programs-expansion-eur-apac.ts"
  );
  const { EXPANSION_PROGRAMS_POSTGRAD } = await import(
    "../src/data/catalogue/programs-expansion-postgrad.ts"
  );
  const { EXPANSION_PROGRAMS_GLOBAL } = await import("../src/data/catalogue/programs-expansion-global.ts");
  const { VERIFIED_SCHOLARSHIPS } = await import("../src/data/catalogue/scholarships.ts");

  const rawPrograms = [
    ...LEGACY_VERIFIED_PROGRAMS,
    ...EXPANSION_PROGRAMS_AMERICAS_UK,
    ...EXPANSION_PROGRAMS_EUR_APAC,
    ...EXPANSION_PROGRAMS_POSTGRAD,
    ...EXPANSION_PROGRAMS_GLOBAL,
  ];
  const uniById = new Map(VERIFIED_UNIVERSITIES.map((u) => [u.id, u]));
  const programs = rawPrograms.map((p) => ({
    ...p,
    department: p.department || `Department of ${p.subject}`,
    admissionsCycle: p.admissionsCycle || "2026-2027",
    fieldSources: p.fieldSources ?? {
      tuition: uniById.get(p.universityId)?.tuitionScheduleUrl,
      deadlines: p.sourceUrl,
      eligibility: p.sourceUrl,
      language: uniById.get(p.universityId)?.admissionsPortalUrl,
    },
  }));

  const report = auditCatalogueIntegrity({
    universities: VERIFIED_UNIVERSITIES,
    programs,
    scholarships: VERIFIED_SCHOLARSHIPS,
  });

  const countryCur = new Map(VERIFIED_COUNTRIES.map((c) => [c.slug, c.currency]));
  const currencyMismatches = programs.filter((p) => p.currency !== countryCur.get(p.countrySlug));

  let linkCheck = null;
  if (checkLinks) {
    linkCheck = await checkAllCatalogueLinks({
      countries: VERIFIED_COUNTRIES,
      universities: VERIFIED_UNIVERSITIES,
      programs,
      scholarships: VERIFIED_SCHOLARSHIPS,
    });
  }

  console.log(
    JSON.stringify(
      {
        checkedAt: report.checkedAt,
        counts: {
          countries: VERIFIED_COUNTRIES.length,
          ...report.counts,
        },
        duplicates: report.duplicates.length,
        invalidLinks: report.invalidLinks.length,
        currencyMismatches: currencyMismatches.length,
        staleRecords: report.staleRecords.length,
        expiredDeadlines: report.expiredDeadlines.length,
        expiredBreakdown: {
          programs: report.expiredDeadlines.filter((e) => e.entityType === "program").length,
          scholarships: report.expiredDeadlines.filter((e) => e.entityType === "scholarship").length,
        },
        missingDataQueue: report.missingDataQueue.length,
        ...(linkCheck ? { linkCheck } : {}),
      },
      null,
      2,
    ),
  );

  if (
    report.duplicates.length > 0 ||
    report.invalidLinks.length > 0 ||
    (linkCheck && (linkCheck.broken404 > 0 || linkCheck.enotfound > 0))
  ) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
