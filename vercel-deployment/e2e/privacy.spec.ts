import { test, expect } from "@playwright/test";

// The privacy page is static, so this needs only a running app.

test("the privacy page loads and covers the topics people ask about", async ({ page }) => {
  const res = await page.goto("/privacy");
  expect(res?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1, name: "Privacy" })).toBeVisible();
  for (const heading of [
    "Your prompts go to model providers",
    "What MultiLLM stores",
    "Who else handles data",
    "What your browser stores",
    "Deleting your data",
  ]) {
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
  }
});

test("it says what is stripped from error reports", async ({ page }) => {
  await page.goto("/privacy");
  const sentry = page.locator("article li", { hasText: "Sentry" });
  await expect(sentry).toContainText("request bodies, cookies");
  await expect(sentry).toContainText("cannot promise");
});

test("it names the providers a prompt can reach", async ({ page }) => {
  await page.goto("/privacy");
  const body = page.locator("article");
  for (const provider of ["OpenRouter", "Google Gemini", "Mistral", "Groq"]) {
    await expect(body).toContainText(provider);
  }
});

test("it links to the redaction guide", async ({ page }) => {
  await page.goto("/privacy");
  await expect(page.getByRole("link", { name: "the guide" })).toHaveAttribute("href", "/docs/guides#privacy");
});

// A production build refuses to start without NEXT_PUBLIC_CONTACT_EMAIL, so a
// real deployment always has a contact address. A local dev server only does if
// you set it, so this check needs the same value in the environment of both the
// app and this test run (NEXT_PUBLIC_CONTACT_EMAIL=you@example.com).
test("it shows the contact address as a mailto link", async ({ page }) => {
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  test.skip(!email, "Set NEXT_PUBLIC_CONTACT_EMAIL (for the app and for this run) to check the contact link");
  await page.goto("/privacy");
  await expect(page.locator("article").getByRole("link", { name: email! })).toHaveAttribute("href", `mailto:${email}`);
});

test("it points to the footer for contact when no address is configured", async ({ page }) => {
  test.skip(!!process.env.NEXT_PUBLIC_CONTACT_EMAIL, "Only applies when no contact address is configured");
  await page.goto("/privacy");
  await expect(page.locator("article")).toContainText("Use the contact link in the footer.");
  await expect(page.locator('article a[href="mailto:"]')).toHaveCount(0);
});

test("it is reachable from the footer", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("contentinfo").getByRole("link", { name: "Privacy" }).click();
  await expect(page).toHaveURL(/\/privacy$/);
});
