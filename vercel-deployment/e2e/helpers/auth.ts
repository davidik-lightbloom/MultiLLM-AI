import type { Page } from "@playwright/test";

// Specs that need a signed-in session use a real test account on a real
// backend (your staging Supabase project, see docs/STAGING.md): MultiLLM has no
// demo mode, so there is no local fake login to fall back on.
//
//   E2E_BASE_URL=https://<staging> E2E_TEST_EMAIL=... E2E_TEST_PASSWORD=... \
//     npx playwright test e2e/history.spec.ts
//
// The account only needs to exist; these specs mock the API responses they
// assert on, so they do not depend on the account's data.
export const E2E_EMAIL = process.env.E2E_TEST_EMAIL;
export const E2E_PASSWORD = process.env.E2E_TEST_PASSWORD;
export const hasE2eAccount = Boolean(E2E_EMAIL && E2E_PASSWORD);
export const SKIP_REASON = "Set E2E_TEST_EMAIL and E2E_TEST_PASSWORD (a real account on a real backend) to run this spec";

export async function signIn(page: Page) {
  await page.goto("/login");
  await page.locator("#email").fill(E2E_EMAIL!);
  await page.locator("#password").fill(E2E_PASSWORD!);
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.waitForURL(/\/dashboard/);
}
