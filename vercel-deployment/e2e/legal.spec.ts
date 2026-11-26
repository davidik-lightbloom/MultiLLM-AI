import { test, expect } from "@playwright/test";

// The legal pages need no account or backend data, so these run against any
// deployment: E2E_BASE_URL=https://... npx playwright test e2e/legal.spec.ts

test("the subprocessor list names every service and says what is not recorded", async ({ page }) => {
  await page.goto("/legal/subprocessors");
  await expect(page.getByRole("heading", { name: "Subprocessors", level: 1 })).toBeVisible();
  for (const name of ["Supabase", "Vercel", "Sentry", "Resend", "Upstash", "OpenRouter", "Groq", "Mistral"]) {
    await expect(page.getByRole("cell", { name: new RegExp(`^${name}`) }).first()).toBeVisible();
  }
  await expect(page.getByText("not yet recorded")).toBeVisible();
});

test("the DPA is marked as a draft, not indexable, and shows its open terms", async ({ page }) => {
  await page.goto("/legal/dpa");
  await expect(page.getByRole("note")).toContainText("Draft. Not for signature.");
  await expect(page.getByRole("note")).toContainText("not been reviewed by a lawyer");
  expect(await page.locator('meta[name="robots"]').getAttribute("content")).toContain("noindex");
  // Open terms stay visible as placeholders rather than invented values.
  expect(await page.locator("mark").count()).toBeGreaterThan(8);
  await expect(page.getByRole("link", { name: "subprocessors page" })).toHaveAttribute("href", "/legal/subprocessors");
});

test("the footer links to both legal pages", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("contentinfo").getByRole("link", { name: "Subprocessors" })).toBeVisible();
  await expect(page.getByRole("contentinfo").getByRole("link", { name: "Draft DPA" })).toBeVisible();
});

test("the tools index offers Check a draft", async ({ page }) => {
  await page.goto("/tools");
  await page.getByRole("link", { name: /Check a draft/ }).click();
  await expect(page).toHaveURL(/\/tools\/check$/);
  await expect(page.getByRole("button", { name: "Check this draft" })).toBeVisible();
});
