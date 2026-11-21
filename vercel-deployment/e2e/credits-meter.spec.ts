import { test, expect, type Page } from "@playwright/test";

// The credits meter in the headers. Runs in demo mode (see history.spec.ts for
// how to start the app that way), where the signed-in demo user is on the pro
// plan with 10,000 credits.
//
// Not covered here: the meter updating after a query. That depends on the real
// profile being re-read from Supabase (demo mode's user is static), so it
// needs a real account to check by hand.

test.skip(
  !process.env.E2E_DEMO_MODE,
  "Set E2E_DEMO_MODE=1 with the app running without Supabase env (demo mode) to run the credits-meter spec"
);

async function signIn(page: Page) {
  await page.goto("/login");
  await page.locator("#email").fill("credits-tester@example.com");
  await page.locator("#password").fill("password123");
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.waitForURL(/\/dashboard/);
}

test("a visitor who is not signed in sees no meter", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText(/credits? left/)).toHaveCount(0);
});

test("shows the balance in the dashboard header and links to billing", async ({ page }) => {
  await signIn(page);
  const meter = page.getByRole("link", { name: /10,000 credits left/ });
  await expect(meter).toBeVisible();
  await expect(meter).toHaveAttribute("href", "/dashboard/billing");
  await expect(meter).toHaveAttribute("title", /costs one credit/);
});

test("shows the balance in the public header too once signed in", async ({ page }) => {
  await signIn(page);
  await page.goto("/tools");
  await expect(page.getByRole("link", { name: /10,000 credits left/ })).toBeVisible();
});
