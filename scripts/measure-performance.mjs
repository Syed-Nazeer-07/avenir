#!/usr/bin/env node
/**
 * Measures real browser loading, JS bundle transfer, and Web Vitals metrics
 * across key Avenir routes (Cold first-visit in clean context + median of 3 Warm runs) under:
 *   1. Desktop (1440x900, unthrottled)
 *   2. Throttled Mobile (390x844, CDP Fast 3G + 4x CPU slowdown)
 * against a live Next.js production server (`npm run start`).
 */
import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { chromium } from "playwright";

const PORT = 3105;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const WARM_RUNS = 3;

const localChromium1255 = process.env.LOCALAPPDATA
  ? path.join(
      process.env.LOCALAPPDATA,
      "ms-playwright",
      "chromium-1255",
      "chrome-win64",
      "chrome.exe",
    )
  : null;
const executablePath =
  localChromium1255 && fs.existsSync(localChromium1255) ? localChromium1255 : undefined;

async function waitForReady(url, timeoutMs = 45000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 350));
  }
  throw new Error(`Server did not respond on ${url}`);
}

function attachPerfObserverScript(context) {
  return context.addInitScript(() => {
    window.__perfMetrics = { lcp: 0, cls: 0 };
    try {
      new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const last = entries[entries.length - 1];
        if (last) window.__perfMetrics.lcp = Math.round(last.startTime);
      }).observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) {
            window.__perfMetrics.cls += entry.value;
          }
        }
      }).observe({ type: "layout-shift", buffered: true });
    } catch {
      // ignore unsupported observer entries
    }
  });
}

async function measureRouteOnce(context, route, { throttled = false } = {}) {
  const page = await context.newPage();
  if (throttled) {
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: 150,
      downloadThroughput: (1.6 * 1024 * 1024) / 8,
      uploadThroughput: (750 * 1024) / 8,
    });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  }

  const jsBytes = { total: 0 };
  const listener = async (res) => {
    try {
      const url = res.url();
      const ct = res.headers()["content-type"] || "";
      if ((ct.includes("javascript") || url.endsWith(".js")) && url.startsWith(BASE_URL)) {
        const buf = await res.body().catch(() => null);
        if (buf) jsBytes.total += buf.length;
      }
    } catch {
      // ignore
    }
  };
  page.on("response", listener);

  const t0 = Date.now();
  await page.goto(`${BASE_URL}${route}`, { waitUntil: "load", timeout: 45000 });
  await page.waitForLoadState("networkidle", { timeout: 6000 }).catch(() => {});
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );
  await page
    .waitForFunction(() => (window.__perfMetrics?.lcp ?? 0) > 0, { timeout: 1500 })
    .catch(() => {});
  const wallMs = Date.now() - t0;

  const navMetrics = await page.evaluate(() => {
    const nav = performance.getEntriesByType("navigation")[0];
    const paint = performance.getEntriesByName("first-contentful-paint")[0];
    const perf = window.__perfMetrics || { lcp: 0, cls: 0 };
    return {
      ttfbMs: nav ? Math.round(nav.responseStart - nav.requestStart) : 0,
      domContentLoadedMs: nav ? Math.round(nav.domContentLoadedEventEnd) : 0,
      loadEventMs: nav ? Math.round(nav.loadEventEnd) : 0,
      fcpMs: paint ? Math.round(paint.startTime) : 0,
      lcpMs: perf.lcp || 0,
      cls: Number((perf.cls || 0).toFixed(4)),
    };
  });

  page.off("response", listener);
  await page.close();

  return {
    route,
    wallLoadMs: wallMs,
    jsTransferKb: Number((jsBytes.total / 1024).toFixed(1)),
    ...navMetrics,
  };
}

function medianNumber(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1] + sorted[mid]) / 2;
  }
  return sorted[mid];
}

function aggregateRuns(route, coldSample, warmSamples) {
  return {
    route,
    cold: coldSample,
    warmMedian: {
      route,
      wallLoadMs: Math.round(medianNumber(warmSamples.map((s) => s.wallLoadMs))),
      jsTransferKb: Number(medianNumber(warmSamples.map((s) => s.jsTransferKb)).toFixed(1)),
      ttfbMs: Math.round(medianNumber(warmSamples.map((s) => s.ttfbMs))),
      domContentLoadedMs: Math.round(medianNumber(warmSamples.map((s) => s.domContentLoadedMs))),
      loadEventMs: Math.round(medianNumber(warmSamples.map((s) => s.loadEventMs))),
      fcpMs: Math.round(medianNumber(warmSamples.map((s) => s.fcpMs))),
      lcpMs: Math.round(medianNumber(warmSamples.map((s) => s.lcpMs))),
      cls: Number(medianNumber(warmSamples.map((s) => s.cls)).toFixed(4)),
    },
    warmRuns: warmSamples,
  };
}

async function signInContext(context) {
  const page = await context.newPage();
  await page.goto(`${BASE_URL}/auth`, { waitUntil: "networkidle" });
  await page.getByLabel("Email address").fill("student@avenir.edu");
  await page.getByLabel("Password").fill("AvenirStudent2026!");
  await page.getByRole("button", { name: /Sign in to workspace/i }).click();
  await page.waitForURL("**/dashboard");
  await page.close();
}

async function benchmarkSuite(browser, { viewport, throttled, publicRoutes, authRoutes }) {
  const entries = [];

  for (const route of publicRoutes) {
    // True cold browser cache in an isolated context
    const coldCtx = await browser.newContext({ viewport });
    await attachPerfObserverScript(coldCtx);
    const cold = await measureRouteOnce(coldCtx, route, { throttled });
    await coldCtx.close();

    // 3 warm runs sharing one browser context cache
    const warmCtx = await browser.newContext({ viewport });
    await attachPerfObserverScript(warmCtx);
    await measureRouteOnce(warmCtx, route, { throttled }); // warm cache primer
    const warmSamples = [];
    for (let i = 0; i < WARM_RUNS; i++) {
      warmSamples.push(await measureRouteOnce(warmCtx, route, { throttled }));
    }
    await warmCtx.close();

    entries.push(aggregateRuns(route, cold, warmSamples));
  }

  for (const route of authRoutes) {
    const coldAuthCtx = await browser.newContext({ viewport });
    await attachPerfObserverScript(coldAuthCtx);
    await signInContext(coldAuthCtx);
    const cold = await measureRouteOnce(coldAuthCtx, route, { throttled });
    await coldAuthCtx.close();

    const warmAuthCtx = await browser.newContext({ viewport });
    await attachPerfObserverScript(warmAuthCtx);
    await signInContext(warmAuthCtx);
    await measureRouteOnce(warmAuthCtx, route, { throttled }); // warm cache primer
    const warmSamples = [];
    for (let i = 0; i < WARM_RUNS; i++) {
      warmSamples.push(await measureRouteOnce(warmAuthCtx, route, { throttled }));
    }
    await warmAuthCtx.close();

    entries.push(aggregateRuns(route, cold, warmSamples));
  }

  return entries;
}

function cleanupPerfDbFiles() {
  try {
    for (const suffix of ["", "-wal", "-shm"]) {
      const p = path.join(process.cwd(), "data", `perf-test.db${suffix}`);
      if (fs.existsSync(p)) fs.unlinkSync(p);
    }
  } catch {
    // ignore cleanup errors
  }
}

async function main() {
  const outFile = process.argv[2] || path.join(process.cwd(), "docs", "perf-phase4-after.json");
  cleanupPerfDbFiles();

  const server = spawn("npx", ["next", "start", "-p", String(PORT)], {
    cwd: process.cwd(),
    shell: true,
    env: {
      ...process.env,
      PLAYWRIGHT_TEST: "1",
      AVENIR_ENABLE_DEMO_ACCOUNTS: "true",
      AVENIR_DB_DRIVER: "sqlite",
      AVENIR_ALLOW_SQLITE_IN_PRODUCTION: "true",
      AVENIR_DB_PATH: "./data/perf-test.db",
    },
    stdio: "ignore",
  });

  try {
    await waitForReady(`${BASE_URL}/api/health`);
    const browser = await chromium.launch({
      ...(executablePath ? { executablePath } : {}),
    });

    // Warm Chromium renderer/GPU before measuring cold page metrics
    const blankPage = await browser.newPage();
    await blankPage.goto("about:blank");
    await blankPage.close();

    const desktop = await benchmarkSuite(browser, {
      viewport: { width: 1440, height: 900 },
      throttled: false,
      publicRoutes: ["/", "/discover", "/explore", "/compare", "/programs/eth-msc-computer-science"],
      authRoutes: ["/dashboard", "/match"],
    });

    const throttledMobile = await benchmarkSuite(browser, {
      viewport: { width: 390, height: 844 },
      throttled: true,
      publicRoutes: ["/", "/discover", "/programs/eth-msc-computer-science"],
      authRoutes: ["/dashboard"],
    });

    await browser.close();

    const payload = {
      measuredAt: new Date().toISOString(),
      environment: "Windows local production build (next start)",
      methodology: `True cold first visit in isolated context + median of ${WARM_RUNS} warm runs`,
      desktopProfile: "1440x900 unthrottled",
      mobileProfile:
        "390x844 CDP Fast 3G (150ms RTT, 1.6 Mbps down / 750 Kbps up) + 4x CPU slowdown",
      desktop,
      throttledMobile,
      results: desktop.map((entry) => entry.cold),
      warmMedianResults: desktop.map((entry) => entry.warmMedian),
    };

    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, JSON.stringify(payload, null, 2) + "\n", "utf8");
    console.log(JSON.stringify(payload, null, 2));
  } finally {
    if (process.platform === "win32" && server.pid) {
      spawnSync("taskkill", ["/PID", String(server.pid), "/T", "/F"], { stdio: "ignore" });
    } else {
      server.kill("SIGTERM");
    }
    cleanupPerfDbFiles();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
