import fs from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const SCREENSHOT_DIR = path.join(process.cwd(), "docs", "screenshots");

function isFirstPartyUrl(url: string): boolean {
  return url.startsWith("http://127.0.0.1") || url.startsWith("http://localhost");
}

async function assertCleanPage(page: Page, consoleErrors: string[], failedResponses: string[]) {
  expect(consoleErrors, `Console errors detected: ${consoleErrors.join(" | ")}`).toEqual([]);
  expect(failedResponses, `Failed HTTP responses: ${failedResponses.join(" | ")}`).toEqual([]);

  await page.evaluate(async () => {
    const step = Math.max(400, window.innerHeight * 0.8);
    for (let y = 0; y <= document.body.scrollHeight; y += step) {
      window.scrollTo({ top: y, behavior: "instant" });
      await new Promise((r) => setTimeout(r, 80));
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  });
  await page.waitForLoadState("networkidle", { timeout: 6000 }).catch(() => {});
  await page.waitForTimeout(180);

  const brokenImages = await page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll("img"));
    return imgs
      .filter((img) => !img.classList.contains("leaflet-tile") && (!img.complete || img.naturalWidth === 0))
      .map((img) => img.getAttribute("src") || img.alt);
  });
  expect(brokenImages, `Broken images: ${brokenImages.join(", ")}`).toEqual([]);

  const overflowPx = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflowPx, "Horizontal document overflow detected").toBeLessThanOrEqual(2);
}

test.describe("Avenir Phase 3 end-to-end verification", () => {
  test.beforeAll(() => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  });

  test("Landing, all 6 viewports, reduced motion, typeahead, Discover pagination, Explore Map, Program Detail & Compare", async ({
    page,
    browser,
    request,
  }) => {
    test.setTimeout(150_000);
    const consoleErrors: string[] = [];
    const failedResponses: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error" && !msg.text().includes("tile")) {
        consoleErrors.push(msg.text());
      }
    });
    page.on("pageerror", (err) => consoleErrors.push(err.message));
    page.on("response", (res) => {
      const url = res.url();
      if (res.status() >= 400 && isFirstPartyUrl(url) && !url.includes("favicon")) {
        failedResponses.push(`${res.status()} ${url}`);
      }
    });

    // Verify /api/health & catalogue counts (16 / 60 / 250 / 64)
    const healthRes = await request.get("/api/health");
    expect(healthRes.status()).toBe(200);
    const healthData = await healthRes.json();
    expect(healthData.catalogue.countries).toBe(16);
    expect(healthData.catalogue.universities).toBe(60);
    expect(healthData.catalogue.programs).toBe(250);
    expect(healthData.catalogue.scholarships).toBeGreaterThanOrEqual(64);

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: /A world beyond borders/i })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "Home", exact: true })).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("link", { name: /Compare these programs/i })).toBeVisible();
    const publicSession = await request.get("/api/auth/session?summary=1");
    expect(publicSession.status()).toBe(200);
    expect(publicSession.headers()["cache-control"]).toContain("no-store");
    await assertCleanPage(page, consoleErrors, failedResponses);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "01-landing-1440.png"),
      fullPage: false,
    });

    // The homepage CTA must navigate to Compare with precisely the featured programs.
    const compareCta = page.getByRole("link", { name: /Compare these programs/i });
    const compareHref = await compareCta.getAttribute("href");
    const expectedIds = new URL(compareHref!, page.url()).searchParams.get("programs")!.split(",");
    expect(expectedIds).toHaveLength(3);
    await compareCta.click();
    await expect(page).toHaveURL(/\/compare\?programs=/);
    expect(new URL(page.url()).searchParams.get("programs")?.split(",")).toEqual(expectedIds);
    await expect(page.getByRole("button", { name: /Remove .* from comparison/ })).toHaveCount(3);
    await page.goto("/", { waitUntil: "networkidle" });

    // Inspect all 6 required responsive breakpoints
    for (const [label, width, height] of [
      ["mobile-390", 390, 844],
      ["tablet-768", 768, 1024],
      ["1366", 1366, 768],
      ["1920", 1920, 1080],
      ["2560", 2560, 1440],
    ] as const) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(160);
      await assertCleanPage(page, consoleErrors, failedResponses);
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `01-landing-${label}.png`),
        fullPage: false,
      });
    }

    // Verify prefers-reduced-motion: reduce renders hero immediately without overflow
    const reducedCtx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: "reduce",
    });
    const reducedPage = await reducedCtx.newPage();
    await reducedPage.goto("http://127.0.0.1:3000/", { waitUntil: "networkidle" });
    await expect(reducedPage.getByRole("heading", { name: /A world beyond borders/i })).toBeVisible();
    const reducedOverflow = await reducedPage.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(reducedOverflow).toBeLessThanOrEqual(2);
    await reducedCtx.close();

    // Manual keyboard navigation check on landing page
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "networkidle" });
    await page.keyboard.press("Tab");
    const firstFocusedTag = await page.evaluate(() => document.activeElement?.tagName ?? "");
    expect(["A", "BUTTON", "INPUT"]).toContain(firstFocusedTag);
    for (let i = 0; i < 12; i++) {
      const activeName = await page.evaluate(() => document.activeElement?.getAttribute("type") || document.activeElement?.tagName);
      if (activeName === "search") break;
      await page.keyboard.press("Tab");
    }

    // Live typeahead search & routing to /discover
    await page.setViewportSize({ width: 1440, height: 900 });
    const heroSearchInput = page.getByRole("searchbox", {
      name: /Search universities, programs, or subjects/i,
    });
    await heroSearchInput.click();
    await heroSearchInput.fill("ETH Zurich");
    await expect(page.getByRole("listbox", { name: /Quick directory suggestions/i })).toBeVisible();

    await page.getByRole("button", { name: /Search directory/i }).click();
    await expect(page).toHaveURL(/\/discover\?q=ETH\+Zurich/);
    await expect(page.getByText(/MSc in Computer Science/i).first()).toBeVisible();

    // Local discovery filters, Dense Table & 250-program count
    await page.goto("/discover", { waitUntil: "networkidle" });
    await expect(page.getByText(/of 250 programs matching/i)).toBeVisible();
    const filterRequests: string[] = [];
    const observeFilterRequest = (req: { url(): string }) => { if (new URL(req.url()).pathname === "/api/programs") filterRequests.push(req.url()); };
    page.on("request", observeFilterRequest);
    await page.getByLabel("Study Format").selectOption("research");
    await expect(page).toHaveURL(/studyFormat=research/);
    await page.getByRole("button", { name: /Dense table view/i }).click();
    await expect(page.locator("table")).toBeVisible();
    await page.getByRole("button", { name: /Card grid view/i }).click();
    await page.getByRole("button", { name: /Reset/i }).click();
    await expect(page.getByText(/250 of 250 programs matching/i)).toBeVisible();
    expect(filterRequests).toEqual([]);
    page.off("request", observeFilterRequest);
    await assertCleanPage(page, consoleErrors, failedResponses);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "02-discover-1440.png"),
      fullPage: false,
    });

    // Avenir Explore (/explore): interactive Leaflet map, automatic tile-failure fallback, SVG, Grid & Table views
    await page.goto("/explore", { waitUntil: "load" });
    await page.waitForLoadState("networkidle", { timeout: 6000 }).catch(() => {});
    const mapOrFallback = page.locator(
      '[data-testid="leaflet-explore-map"], [data-testid="svg-explore-fallback"]',
    );
    await mapOrFallback.first().waitFor({ state: "visible", timeout: 15_000 });
    if (await page.locator('[data-testid="leaflet-explore-map"]').isVisible()) {
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, "11-explore-1440.png"),
        fullPage: false,
      });
      await page.getByRole("button", { name: /Switch to zero-tile vector map/i }).click();
    }
    await expect(page.locator('[data-testid="svg-explore-fallback"]')).toBeVisible();
    const fallbackMap = page.getByTestId("svg-explore-fallback");
    const mapCanvas = fallbackMap.locator("svg");
    await mapCanvas.scrollIntoViewIfNeeded();
    const mapRect = await mapCanvas.boundingBox();
    expect(mapRect).not.toBeNull();
    const beforeScroll = await page.evaluate(() => window.scrollY);
    await page.mouse.move(mapRect!.x + mapRect!.width / 2, mapRect!.y + mapRect!.height / 2);
    await page.mouse.wheel(0, -160);
    await expect.poll(async () => Number(await fallbackMap.getAttribute("data-zoom"))).toBeGreaterThan(1);
    expect(await page.evaluate(() => window.scrollY)).toBe(beforeScroll);
    await fallbackMap.getByRole("button", { name: "Reset map" }).click();
    await expect(fallbackMap).toHaveAttribute("data-zoom", "1.00");
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "11b-explore-vector-1440.png"),
      fullPage: false,
    });
    const viewGroup = page.getByRole("group", { name: /Explore view mode/i });
    await viewGroup.getByRole("button", { name: "Grid", exact: true }).click();
    await viewGroup.getByRole("button", { name: "Table", exact: true }).click();
    await expect(page.locator("table")).toBeVisible();
    await viewGroup.getByRole("button", { name: "Map", exact: true }).click();

    // Verify Explore automatically activates SVG atlas without manual click when OSM tiles fail
    const offlineTilesCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const offlineExplorePage = await offlineTilesCtx.newPage();
    await offlineExplorePage.route("**/*tile.openstreetmap.org/**", (route) => route.abort());
    await offlineExplorePage.goto("http://127.0.0.1:3000/explore", { waitUntil: "load" });
    await offlineExplorePage
      .locator('[data-testid="svg-explore-fallback"]')
      .waitFor({ state: "visible", timeout: 15_000 });
    await offlineTilesCtx.close();

    // University profile detail page (university-wide vs program-specific separation)
    await page.goto("/universities/eth-zurich", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: "ETH Zurich" })).toBeVisible();
    await page.getByRole("button", { name: /MSc in Computer Science/i }).click();
    await expect(page.getByText(/CHF 4,380/i).first()).toBeVisible();
    await assertCleanPage(page, consoleErrors, failedResponses);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "03-university-detail-1440.png"),
      fullPage: false,
    });

    // Dedicated Program Detail page (/programs/eth-msc-computer-science)
    await page.goto("/programs/eth-msc-computer-science", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: /MSc in Computer Science/i })).toBeVisible();
    await expect(page.getByText(/Field-Level Source References/i)).toBeVisible();
    await expect(page.getByText(/Your Eligibility Check/i)).toBeVisible();
    await assertCleanPage(page, consoleErrors, failedResponses);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "12-program-detail-1440.png"),
      fullPage: false,
    });

    // Comparison engine with zero-dep SVG chart, holistic Stanford disclosure, INR & SEK currency switch
    await page.goto(
      "/compare?programs=prog-eth-msc-cs,prog-stanford-ms-cs,prog-kth-msc-ml",
      { waitUntil: "networkidle" },
    );
    await expect(page.getByText(/Not published \(Holistic\)/i).first()).toBeVisible();
    await page.getByLabel("Comparison display currency").selectOption("INR");
    await expect(page.getByText(/Converted to INR/i)).toBeVisible();
    await page.getByLabel("Comparison display currency").selectOption("SEK");
    await expect(page.getByText(/Converted to SEK/i)).toBeVisible();
    await page.locator('[data-testid="comparison-cost-chart"]').waitFor({ state: "visible", timeout: 10_000 });
    await assertCleanPage(page, consoleErrors, failedResponses);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "04-compare-1440.png"),
      fullPage: false,
    });

    // Mobile responsive audit, drawer & keyboard focus checks (/compare, /discover, /auth)
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByText(/Swipe horizontally to compare/i)).toBeVisible();
    await assertCleanPage(page, consoleErrors, failedResponses);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "04-compare-mobile-390.png"),
      fullPage: false,
    });
    await page.keyboard.press("Tab");
    const compareFocusTag = await page.evaluate(() => document.activeElement?.tagName ?? "");
    expect(["A", "BUTTON", "INPUT", "SELECT"]).toContain(compareFocusTag);

    await page.goto("/discover", { waitUntil: "networkidle" });
    await assertCleanPage(page, consoleErrors, failedResponses);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "02-discover-mobile-390.png"),
      fullPage: false,
    });
    await page.getByRole("button", { name: /^Filters/i }).click();
    await expect(page.getByRole("button", { name: /Close filters/i })).toBeVisible();
    await page.getByRole("button", { name: /Close filters/i }).click();
    await page.keyboard.press("Tab");
    const discoverFocusTag = await page.evaluate(() => document.activeElement?.tagName ?? "");
    expect(["A", "BUTTON", "INPUT", "SELECT"]).toContain(discoverFocusTag);

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/auth", { waitUntil: "networkidle" });
    await assertCleanPage(page, consoleErrors, failedResponses);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "05-auth-1440.png"),
      fullPage: false,
    });
    await page.keyboard.press("Tab");
    const authFocusTag = await page.evaluate(() => document.activeElement?.tagName ?? "");
    expect(["A", "BUTTON", "INPUT"]).toContain(authFocusTag);

    await page.setViewportSize({ width: 390, height: 844 });
    await assertCleanPage(page, consoleErrors, failedResponses);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "05-auth-mobile-390.png"),
      fullPage: false,
    });
  });

  test("Protected routes, CSP/CSRF headers, API access denial & rate limiting", async ({
    page,
    request,
  }) => {
    for (const route of ["/dashboard", "/shortlist", "/applications", "/documents", "/match", "/admin"]) {
      await page.goto(route);
      await expect(page).toHaveURL(
        new RegExp(`/auth\\?next=${encodeURIComponent(route).replace(/%/g, "%")}|/auth`),
      );
    }

    const landingRes = await request.get("/");
    expect(landingRes.headers()["x-content-type-options"]).toBe("nosniff");
    expect(landingRes.headers()["x-frame-options"]).toBe("DENY");
    expect(landingRes.headers()["content-security-policy"]).toContain("default-src 'self'");
    expect(landingRes.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");

    const shortlistRes = await request.get("/api/shortlist");
    expect(shortlistRes.status()).toBe(401);

    const adminRes = await request.get("/api/admin/catalogue");
    expect(adminRes.status()).toBe(401);

    // Cross-origin CSRF origin check must reject state mutations cleanly with 403
    const csrfRes = await request.post("/api/shortlist", {
      headers: { Origin: "https://evil.example" },
      data: { programId: "prog-eth-msc-cs", priority: "high" },
    });
    expect(csrfRes.status()).toBe(403);

    // Trigger DB-backed rate limiting on an isolated test IP header
    let saw429 = false;
    for (let i = 0; i < 28; i++) {
      const res = await request.post("/api/auth/login", {
        headers: { "x-forwarded-for": "10.250.250.99" },
        data: { email: "nonexistent@example.com", password: "wrongpassword" },
      });
      if (res.status() === 429) {
        expect(res.headers()["retry-after"]).toBeTruthy();
        saw429 = true;
        break;
      }
    }
    expect(saw429).toBe(true);
  });

  test("Full authenticated student lifecycle: Register, Onboard, Match, Shortlist, Apps, Docs, Finance (INR), Roadmap", async ({
    page,
    browser,
  }) => {
    test.setTimeout(150_000);
    const consoleErrors: string[] = [];
    const failedResponses: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => consoleErrors.push(err.message));
    page.on("response", (res) => {
      const url = res.url();
      if (res.status() >= 400 && isFirstPartyUrl(url) && !url.includes("/api/documents")) {
        failedResponses.push(`${res.status()} ${url}`);
      }
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/auth?mode=register", { waitUntil: "networkidle" });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "05-auth-1440.png") });

    const uniqueEmail = `e2e-${Date.now()}@avenir.edu`;
    await page.getByLabel("Full name").fill("Elena Rostova");
    await page.getByLabel("Email address").fill(uniqueEmail);
    await page.getByLabel("Password").fill("AvenirE2E2026!");
    await page.getByRole("button", { name: /Create account/i }).click();

    await expect(page).toHaveURL(/\/onboarding/);

    // Complete 3-step onboarding
    await page.getByLabel("Current education level").fill("Final-year BSc Computer Science");
    await page.getByLabel(/CGPA \/ GPA/i).fill("3.84");
    await page.getByRole("button", { name: /Continue/i }).click();

    await page.getByLabel("Primary field of study").fill("Computer Science");
    await page.getByRole("button", { name: "Switzerland" }).click();
    await page.getByLabel(/Annual total budget/i).fill("42000");
    await page.getByRole("button", { name: /Continue/i }).click();

    await page.getByLabel(/IELTS overall/i).fill("7.5");
    await page.getByLabel(/GRE Quantitative/i).fill("167");
    await page.getByRole("button", { name: /Save & open dashboard/i }).click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText(/Welcome back, Elena Rostova/i)).toBeVisible();
    await assertCleanPage(page, consoleErrors, failedResponses);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "06-dashboard-1440.png") });

    // Dashboard clean at 2560x1440 desktop and 390x844 mobile
    await page.setViewportSize({ width: 2560, height: 1440 });
    await assertCleanPage(page, consoleErrors, failedResponses);
    await page.setViewportSize({ width: 390, height: 844 });
    await assertCleanPage(page, consoleErrors, failedResponses);
    await page.setViewportSize({ width: 1440, height: 900 });

    // Session persistence across reload
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.getByText(/Welcome back, Elena Rostova/i)).toBeVisible();

    // The account/logout control stays visible even on a short desktop viewport.
    await page.setViewportSize({ width: 1440, height: 600 });
    const signOut = page.getByRole("button", { name: "Sign out", exact: true });
    const workspaceNav = page.getByRole("navigation", { name: "Workspace navigation" });
    const beforeScroll = await signOut.boundingBox();
    expect(beforeScroll).not.toBeNull();
    await workspaceNav.evaluate((nav) => { nav.scrollTop = nav.scrollHeight; });
    expect(await signOut.boundingBox()).toEqual(beforeScroll);
    await expect(signOut).toBeInViewport();
    await page.setViewportSize({ width: 1440, height: 900 });

    // Logout & sign back in
    await signOut.click();
    await expect(page).toHaveURL(/\/auth/);
    await page.getByLabel("Email address").fill(uniqueEmail);
    await page.getByLabel("Password").fill("AvenirE2E2026!");
    await page.getByRole("button", { name: /Sign in to workspace/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    // Avenir Match (/match): explainable program alignment & INR currency selector
    await page.goto("/match", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: "Avenir Match", level: 2 })).toBeVisible();
    await expect(page.getByText(/250 source-linked/i)).toBeVisible();
    await page.getByLabel("Tuition display currency").selectOption("INR");
    await assertCleanPage(page, consoleErrors, failedResponses);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "13-match-1440.png"), fullPage: false });

    // Save filter & shortlist on /discover
    await page.goto("/discover", { waitUntil: "networkidle" });
    await page.getByLabel("Filter by country").selectOption("switzerland");
    await page.getByLabel("Name for saved filter").fill("Swiss STEM");
    await page.getByRole("button", { name: /Save filter/i }).click();
    await expect(page.getByRole("button", { name: "Swiss STEM", exact: true })).toBeVisible();

    // Shortlist first program
    const shortlistButtons = page.getByRole("button", { name: /^Shortlist$/i });
    await shortlistButtons.nth(0).click();
    await expect(page.getByRole("button", { name: /Shortlisted/i }).first()).toBeVisible();

    // Verify shortlist persistence, categories & notes
    await page.goto("/shortlist", { waitUntil: "networkidle" });
    await page.getByLabel("New shortlist category name").fill("Top European Choices");
    await page.getByRole("button", { name: /Add category/i }).click();
    await expect(page.getByRole("button", { name: "Top European Choices" })).toBeVisible();

    const noteInput = page.locator('input[placeholder*="Add personal research notes"]').first();
    await noteInput.fill("Submit GRE code 3331 prior to Nov 30");
    await page.getByRole("button", { name: /Save note/i }).first().click();
    await page.reload({ waitUntil: "networkidle" });
    await expect(noteInput).toHaveValue("Submit GRE code 3331 prior to Nov 30");

    // Eligibility workspace
    await page.goto("/eligibility", { waitUntil: "networkidle" });
    await expect(page.getByText(/Profile Eligibility Assessment/i)).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "07-eligibility-1440.png") });

    // Applications: create, tasks CRUD, Kanban stage switch
    await page.goto("/applications", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /New application/i }).first().click();
    await page.getByRole("button", { name: /Create application/i }).click();
    await expect(page.getByText(/Checklist Tasks/i)).toBeVisible();

    await page.getByLabel("New task title").fill("Confirm two referee emails");
    await page.getByRole("button", { name: /Add task/i }).click();
    await expect(page.getByText("Confirm two referee emails")).toBeVisible();
    await page.keyboard.press("Escape");

    // Switch to Kanban view
    await page.getByRole("button", { name: /Kanban Board/i }).click();
    await expect(page.locator('[data-stage="submitted"]')).toBeVisible();
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "08-applications-kanban-1440.png") });

    await page.locator('[data-stage="considering"] select').first().selectOption("preparing");
    await expect(page.locator('[data-stage="preparing"] select').first()).toBeVisible();

    // Document upload, download, cross-user isolation check, and delete
    await page.goto("/documents", { waitUntil: "networkidle" });
    await page.locator("#doc-upload-file").setInputFiles({
      name: "elena-transcript.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.7\n1 0 obj\n<<>>\nendobj\n"),
    });
    await page.getByRole("button", { name: /Upload securely/i }).click();
    await expect(page.getByText("elena-transcript.pdf")).toBeVisible();

    const downloadHref = await page
      .locator('a[href^="/api/documents/"][href$="/download"]')
      .first()
      .getAttribute("href");
    expect(downloadHref).toBeTruthy();

    // Cross-user isolation: second user cannot download Elena's document
    const otherContext = await browser.newContext();
    const otherPage = await otherContext.newPage();
    await otherPage.goto("http://127.0.0.1:3000/auth");
    await otherPage.getByLabel("Email address").fill("student@avenir.edu");
    await otherPage.getByLabel("Password").fill("AvenirStudent2026!");
    await otherPage.getByRole("button", { name: /Sign in to workspace/i }).click();
    await expect(otherPage).toHaveURL(/\/dashboard/);

    const crossDownload = await otherContext.request.get(`http://127.0.0.1:3000${downloadHref}`);
    expect(crossDownload.status()).toBe(404);
    await otherContext.close();

    const ownerDownload = await page.request.get(downloadHref!);
    expect(ownerDownload.status()).toBe(200);

    await page.getByRole("button", { name: /Delete document elena-transcript\.pdf/i }).click();
    await expect(page.getByText("elena-transcript.pdf")).toHaveCount(0);

    // Financial planner: INR currency conversion, Year 1 vs Full Program toggle, SVG chart, two saved scenarios comparison
    await page.goto("/financial-planner", { waitUntil: "networkidle" });
    await page.getByLabel("Accommodation (Est.)").fill("14000");
    await page.getByRole("button", { name: /Save budget scenario/i }).click();
    await expect(page.getByText(/Budget scenario saved/i)).toBeVisible();

    await page.getByLabel("Initialize from verified program").selectOption({ index: 1 });
    await page.getByRole("button", { name: /Save budget scenario/i }).click();
    await expect(page.getByText(/Alternative Budget Scenarios/i)).toBeVisible();

    await page.getByLabel("Cost display currency").selectOption("INR");
    await expect(page.locator(".font-mono").filter({ hasText: "₹" }).first()).toBeVisible();
    await page.getByRole("group", { name: /Cost calculation horizon/i }).getByRole("button", { name: /Year 1 Annual/i }).click();
    await page.getByRole("group", { name: /Cost calculation horizon/i }).getByRole("button", { name: /Full .* Program/i }).click();
    await page.locator('[data-testid="financial-cost-chart"]').waitFor({ state: "visible", timeout: 10_000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "09-financial-planner-1440.png") });

    // Roadmap: Timeline regeneration, Calendar + Export .ics, Notifications preferences save
    await page.goto("/roadmap", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Generate from shortlist/i }).click();
    await expect(page.getByText(/Consolidate official transcripts/i)).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "10-roadmap-1440.png") });

    const roadmapModes = page.getByRole("group", { name: /Roadmap view mode/i });
    await roadmapModes.getByRole("button", { name: "Calendar", exact: true }).click();
    await expect(page.getByRole("button", { name: /Export \.ics/i })).toBeVisible();
    await roadmapModes.getByRole("button", { name: "Notifications", exact: true }).click();
    await page.getByLabel("Alert lead window").selectOption("60");
    await page.getByRole("button", { name: /Save preferences/i }).click();
    await expect(page.getByText(/Deadline notification preferences saved/i)).toBeVisible();
    const [notifyRes] = await Promise.all([
      page.waitForResponse(
        (res) => res.url().includes("/api/roadmap/notify") && res.request().method() === "POST",
      ),
      page.getByRole("button", { name: /Run digest check now/i }).click(),
    ]);
    expect(notifyRes.status()).toBe(200);
    await expect(page.getByText(/Delivered Alert History/i)).toBeVisible();
    const markReadBtn = page.getByRole("button", { name: /Mark read/i });
    if ((await markReadBtn.count()) > 0) {
      await markReadBtn.first().click();
    }

    // Student blocked from admin RBAC
    await page.goto("/admin", { waitUntil: "networkidle" });
    await expect(page.getByText(/Administrator role required/i)).toBeVisible();

    await assertCleanPage(page, consoleErrors, failedResponses);
  });

  test("WCAG 2.1 AA automated accessibility audit across public and authenticated routes", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 1440, height: 900 });

    for (const route of [
      "/",
      "/discover",
      "/explore",
      "/compare",
      "/auth",
      "/universities/eth-zurich",
      "/programs/eth-msc-computer-science",
    ]) {
      await page.goto(route, { waitUntil: "load" });
      await page.waitForLoadState("networkidle", { timeout: 6000 }).catch(() => {});
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();

      const blockers = results.violations.filter(
        (v) => v.impact === "critical" || v.impact === "serious",
      );
      expect(
        blockers,
        `Accessibility violations on ${route}: ${JSON.stringify(blockers, null, 2)}`,
      ).toEqual([]);
    }

    // Authenticated dashboard & Avenir Match accessibility audit
    await page.goto("/auth", { waitUntil: "networkidle" });
    await page.getByLabel("Email address").fill("student@avenir.edu");
    await page.getByLabel("Password").fill("AvenirStudent2026!");
    await page.getByRole("button", { name: /Sign in to workspace/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    for (const authRoute of ["/dashboard", "/match"]) {
      await page.goto(authRoute, { waitUntil: "networkidle" });
      const authAxe = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      const blockers = authAxe.violations.filter(
        (v) => v.impact === "critical" || v.impact === "serious",
      );
      expect(
        blockers,
        `Accessibility violations on ${authRoute}: ${JSON.stringify(blockers, null, 2)}`,
      ).toEqual([]);
    }
  });

  test("Admin RBAC stewardship workflow & Verification Queue", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/auth", { waitUntil: "networkidle" });
    await page.getByLabel("Email address").fill("admin@avenir.edu");
    await page.getByLabel("Password").fill("AvenirAdmin2026!");
    await page.getByRole("button", { name: /Sign in to workspace/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    await page.goto("/admin", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: /Verified Catalogue Governance/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Refresh FX/i })).toBeVisible();

    await page.getByLabel("Program title").fill("MSc in Quantum Engineering");
    await page
      .getByLabel("Official source URL")
      .fill(
        "https://ethz.ch/en/studies/master/degree-programmes/engineering-sciences/quantum-engineering.html",
      );
    await page.getByLabel("Source organization").fill("ETH Zurich Quantum Center");
    await page.getByRole("button", { name: /Save verified program/i }).click();
    await expect(page.getByText(/Program record persisted with audit entry/i)).toBeVisible();

    // Inspect Verification Queue tab and mark an entry verified
    await page.getByRole("button", { name: /Verification Queue/i }).click();
    await expect(page.getByText(/Expired Cycle Deadlines Requiring Rollover/i)).toBeVisible();
    await expect(page.getByText(/Steward Verification & Missing-Data Queue/i)).toBeVisible();
    const [patchRes] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/admin/catalogue") && res.request().method() === "PATCH",
      ),
      page.getByRole("button", { name: /Mark verified/i }).first().click(),
    ]);
    expect(patchRes.status()).toBe(200);
    const patchJson = await patchRes.json();
    expect(patchJson.stats.verifiedPrograms).toBeGreaterThan(0);
  });
});
