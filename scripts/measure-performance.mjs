#!/usr/bin/env node
/**
 * Measures real browser loading, JS bundle transfer, and Web Vitals metrics
 * across key Avenir routes on Desktop (unthrottled) and Throttled (Fast 3G + 4x CPU)
 * against a live Next.js production server (`npm run start`).
 */
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { chromium } from "playwright";

const PORT = 3105;
const BASE_URL = `http://127.0.0.1:${PORT}`;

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

async function measureRoute(context, route, { throttled = false } = {}) {
  const page = await context.newPage();
  let cdp = null;
  if (throttled) {
    cdp = await context.newCDPSession(page);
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
  await page.waitForTimeout(300);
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

async function signInContext(context) {
  const page = await context.newPage();
  await page.goto(`${BASE_URL}/auth`, { waitUntil: "networkidle" });
  await page.getByLabel("Email address").fill("student@avenir.edu");
  await page.getByLabel("Password").fill("AvenirStudent2026!");
  await page.getByRole("button", { name: /Sign in to workspace/i }).click();
  await page.waitForURL("**/dashboard");
  await page.close();
}

async function main() {
  const outFile = process.argv[2] || path.join(process.cwd(), "docs", "perf-phase3-after.json");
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

    // 1. Desktop (Unthrottled, 1440x900)
    const desktopCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await attachPerfObserverScript(desktopCtx);
    const desktop = [];
    for (const route of ["/", "/discover", "/explore", "/compare", "/programs/eth-msc-computer-science"]) {
      desktop.push(await measureRoute(desktopCtx, route, { throttled: false }));
    }
    await signInContext(desktopCtx);
    for (const route of ["/dashboard", "/match"]) {
      desktop.push(await measureRoute(desktopCtx, route, { throttled: false }));
    }
    await desktopCtx.close();

    // 2. Throttled (Fast 3G Network + 4x CPU Slowdown, 1440x900)
    const throttledCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await attachPerfObserverScript(throttledCtx);
    const throttled = [];
    for (const route of ["/", "/discover", "/programs/eth-msc-computer-science"]) {
      throttled.push(await measureRoute(throttledCtx, route, { throttled: true }));
    }
    await signInContext(throttledCtx);
    throttled.push(await measureRoute(throttledCtx, "/dashboard", { throttled: true }));
    await throttledCtx.close();

    await browser.close();

    const payload = {
      measuredAt: new Date().toISOString(),
      environment: "Windows local production build (next start)",
      throttlingProfile: "CDP Fast 3G (150ms RTT, 1.6 Mbps down / 750 Kbps up) + 4x CPU slowdown",
      desktop,
      throttled,
      // Backward-compatible summary array mirroring docs/perf-after.json structure
      results: desktop,
    };

    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, JSON.stringify(payload, null, 2) + "\n", "utf8");
    console.log(JSON.stringify(payload, null, 2));
  } finally {
    server.kill();
    try {
      for (const suffix of ["", "-wal", "-shm"]) {
        const p = path.join(process.cwd(), "data", `perf-test.db${suffix}`);
        if (fs.existsSync(p)) fs.unlinkSync(p);
      }
    } catch {
      // ignore cleanup errors
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
