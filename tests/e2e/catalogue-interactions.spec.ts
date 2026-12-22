import { test, expect } from "@playwright/test";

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
