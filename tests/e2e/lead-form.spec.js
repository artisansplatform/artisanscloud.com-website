import { expect, test } from "@playwright/test";

// Skip HTML validation and set the fields the handler cares about.
async function fillAndSubmit(page) {
  await page.goto("/request-demo", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => {
    const form = document.querySelector("form[data-crm-form]");
    form.noValidate = true;
    form.elements.first_name.value = "Ada";
    form.elements.email.value = "ada@example.com";
    form.elements.privacy_consent.checked = true;
    form.requestSubmit();
  });
}

test.describe("CRM lead form", () => {
  test("posts to /api/lead and redirects on success", async ({ page }) => {
    let payload;
    await page.route("**/api/lead", (route) => {
      payload = route.request().postDataJSON();
      route.fulfill({ status: 200, json: { ok: true } });
    });
    await fillAndSubmit(page);
    await page.waitForURL("**/thank-you**");
    expect(payload.first_name).toBe("Ada");
    expect(payload.privacy_consent).toBeTruthy();
  });

  test("falls back to Web3Forms when /api/lead fails", async ({ page }) => {
    await page.route("**/api/lead", (route) =>
      route.fulfill({ status: 500, json: { error: "x" } }),
    );
    const fallback = page.waitForRequest(
      (r) => r.url().includes("api.web3forms.com") && r.method() === "POST",
    );
    await page.route("**/api.web3forms.com/**", (route) =>
      route.fulfill({ status: 200, body: "ok" }),
    );
    await fillAndSubmit(page);
    const req = await fallback;
    expect(req.postData()).toContain("Ada");
  });
});
