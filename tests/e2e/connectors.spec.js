import { expect, test } from "@playwright/test";

test.describe("Connectors filter", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/connectors", { waitUntil: "domcontentloaded" });
  });

  const visible = (page) => page.locator("#connectorsGrid > li:not(.hidden)");

  test("filters by search text and shows empty state", async ({ page }) => {
    await page.fill("#connectorsSearch", "slack");
    await expect(visible(page)).toHaveCount(1);

    await page.fill("#connectorsSearch", "zzzz");
    await expect(visible(page)).toHaveCount(0);
    await expect(page.locator("#connectorsEmpty")).toBeVisible();
  });
});

test.describe("Vault connectors", () => {
  test("shows 3 rows until More is clicked", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/knowledge-management/vault", {
      waitUntil: "domcontentloaded",
    });
    const cards = page.locator("#connectorsGrid > li:visible");
    await expect(cards).toHaveCount(9);
    await page.click("#connectorsMore");
    await expect(cards).toHaveCount(35);
    await expect(page.locator("#connectorsMore")).toBeHidden();
  });
});
