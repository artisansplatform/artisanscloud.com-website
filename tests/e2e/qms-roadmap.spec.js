import { test, expect } from "@playwright/test";

// Roadmap flip cards on the QMS page (assets/script/modules/forge-roadmap.js).
test.describe("QMS roadmap cards", () => {
  test("the Internal audit card renders and flips", async ({ page }) => {
    // Reduced motion turns the auto flip off, so only the click flips it.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/quality-management-system");
    await expect(page.locator(".rd .grp")).toHaveText([
      "Available now",
      "Coming next",
    ]);
    await expect(page.locator(".rd .grid").nth(0).locator(".fc")).toHaveCount(
      4,
    );
    await expect(page.locator(".rd .grid").nth(1).locator(".fc")).toHaveCount(
      7,
    );
    const card = page.locator(".rd article.fc", {
      has: page.locator("h4", { hasText: "Internal audit" }),
    });
    await expect(card.locator("#c13")).toBeVisible();
    const toggle = card.locator(".fc-toggle");
    await toggle.click();
    await expect(card).toHaveClass(/flip/);
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(card.locator(".back li")).toHaveText([
      "Audit Planning",
      "Scheduling",
      "Checklists",
    ]);
  });
});
