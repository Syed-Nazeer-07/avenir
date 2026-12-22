import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("landing tool icons are neutral and program photos are not repeated", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const feature = page.getByRole("link", { name: /Compare universities Understand tuition/ });
  await expect(feature).toBeVisible();
  await expect(feature.locator("svg").first()).toHaveClass(/text-ink-secondary/);
  await expect(feature.locator(".bg-forest-soft")).toHaveCount(0);

  await page.goto("/discover?country=austria", { waitUntil: "domcontentloaded" });
  const cards = page.getByTestId("discover-program-card");
  await expect(cards).toHaveCount(8);
  const photos = page.locator("[data-campus-photo]");
  await expect(photos).toHaveCount(2);
  const sources = await photos.evaluateAll(elements => elements.map(el => el.getAttribute("data-campus-photo")));
  expect(new Set(sources).size).toBe(sources.length);
  await expect(cards.first().getByRole("button", { name: "Shortlist" })).toBeVisible();
});

test("nearby campuses can be selected without precise aiming on both maps", async ({ page }) => {
  // Return a local transparent pixel instead of depending on external tile uptime.
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jWQAAAABJRU5ErkJggg==", "base64");
  await page.route("**/tile.openstreetmap.org/**", route => route.fulfill({ contentType: "image/png", body: png }));
  await page.goto("/explore", { waitUntil: "domcontentloaded" });
  const leaflet = page.getByTestId("leaflet-explore-map");
  await expect(leaflet).toBeVisible();
  const marker = leaflet.locator('[data-map-target="cluster"]').first();
  await expect(marker).toBeAttached();
  await marker.focus();
  await expect(marker).toBeFocused();
  const bounds = await marker.boundingBox();
  expect(bounds?.width).toBeGreaterThanOrEqual(44);
  expect(bounds?.height).toBeGreaterThanOrEqual(44);
  await marker.press("Space");
  const option = leaflet.locator(".avenir-map-option").first();
  await expect(option).toBeVisible();
  const name = await option.locator("span").innerText();
  await option.click();
  await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();

  await page.getByRole("button", { name: /Switch to zero-tile vector map/i }).click();
  const fallback = page.getByTestId("svg-explore-fallback");
  const group = fallback.locator('[data-map-target="cluster"]').first();
  await expect(group).toBeVisible();
  const target = await group.boundingBox();
  expect(target?.width).toBeGreaterThanOrEqual(43);
  await group.focus();
  await page.keyboard.press("Enter");
  const chooser = fallback.getByRole("group", { name: "Choose a nearby university" });
  await expect(chooser).toBeVisible();
  const choice = chooser.locator(".avenir-map-option").first();
  const nextName = await choice.locator("span").innerText();
  await choice.click();
  await expect(chooser).toHaveCount(0);
  await expect(page.getByRole("heading", { name: nextName, exact: true })).toBeVisible();
});

test("signed-in workspace uses the same crisp white and graphite theme on every route", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/auth", { waitUntil: "domcontentloaded" });
  await page.getByLabel("Email address").fill("student@avenir.edu");
  await page.getByLabel("Password").fill("AvenirStudent2026!");
  await page.getByRole("button", { name: /Sign in to workspace/i }).click();
  await expect(page).toHaveURL(/\/dashboard/);

  const sidebar = page.getByTestId("workspace-sidebar");
  await expect(sidebar).toBeVisible();
  const routes = ["/dashboard", "/match", "/shortlist", "/eligibility", "/discover", "/explore", "/destinations",
    "/compare", "/scholarships", "/applications", "/financial-planner", "/documents", "/roadmap", "/profile"];
  // Keep map tests deterministic and independent of OSM tile availability.
  await page.route("**/tile.openstreetmap.org/**", route => route.abort());
  for (const route of routes) {
    await page.goto(route, { waitUntil: "domcontentloaded" });
    await expect(sidebar).toHaveCSS("background-color", "rgb(255, 255, 255)");
    await expect(sidebar.locator(`a[href="${route}"]`)).toHaveAttribute("aria-current", "page");
    await expect(sidebar.locator(`a[href="${route}"]`)).toHaveCSS("background-color", "rgb(37, 42, 49)");
    await expect(sidebar.locator(`a[href="${route}"] svg`)).toHaveCSS("color", "rgb(255, 255, 255)");
    await expect(sidebar.getByRole("button", { name: "Sign out" })).toBeVisible();
    await expect(page.locator("main")).toBeVisible();
    if (route === "/dashboard" || route === "/profile") {
      const contrast = await new AxeBuilder({ page }).withRules(["color-contrast"]).analyze();
      expect(contrast.violations).toEqual([]);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dashboard", { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Open workspace navigation" }).click();
  const mobileSidebar = page.getByTestId("workspace-mobile-sidebar");
  await expect(mobileSidebar).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await expect(mobileSidebar.getByRole("button", { name: "Sign out" })).toBeVisible();
  await mobileSidebar.getByRole("button", { name: "Close sidebar" }).click();
  await expect(mobileSidebar).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
