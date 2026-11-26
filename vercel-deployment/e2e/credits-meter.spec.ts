import { test, expect } from "@playwright/test";
import { hasE2eAccount, SKIP_REASON, signIn } from "./helpers/auth";

// The credits meter in the headers, signed in as a real test account (see
// helpers/auth.ts). The balance depends on that account, so these check the
// meter's presence, wording and link, not a specific number.
//
// Not covered here: the meter dropping after a query. That needs a real query
// to spend a credit, so check it by hand.

test.skip(!hasE2eAccount, SKIP_REASON);

test("a visitor who is not signed in sees no meter", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText(/credits? left/)).toHaveCount(0);
});

test("shows the balance in the dashboard header and links to billing", async ({ page }) => {
  await signIn(page);
  const meter = page.getByRole("link", { name: /[\d,]+ credits? left/ });
  await expect(meter).toBeVisible();
  await expect(meter).toHaveAttribute("href", "/dashboard/billing");
  await expect(meter).toHaveAttribute("title", /costs one credit/);
});

test("shows the balance in the public header too once signed in", async ({ page }) => {
  await signIn(page);
  await page.goto("/tools");
  await expect(page.getByRole("link", { name: /[\d,]+ credits? left/ })).toBeVisible();
});
