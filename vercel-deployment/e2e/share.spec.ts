import { test, expect, type Page } from "@playwright/test";

// Share links on the History page. Runs in demo mode (see history.spec.ts) with
// the share API mocked. The database-backed behaviour (ownership filters, the
// race guard, revocation, the public page's content) is checked separately
// against a fake PostgREST; see the notes in the migration file.
//
// Sharing ships dark, so the controls only exist when the app was started with
// NEXT_PUBLIC_SHARE_LINKS=1. Pass the same variable to this run to test either state.

test.skip(!process.env.E2E_DEMO_MODE, "Set E2E_DEMO_MODE=1 with the app running in demo mode to run the share spec");

const SHARING_ON = process.env.NEXT_PUBLIC_SHARE_LINKS === "1";
const ID = "00000000-0000-4000-8000-000000000001";
const TOKEN = "abcDEF123-_abcDEF123-_";

async function setup(page: Page, opts: { shared?: boolean; postStatus?: number } = {}) {
  const calls: string[] = [];
  let shared = opts.shared ?? false;
  await page.route(/\/api\/queries(\?|$)/, (r) =>
    r.fulfill({
      json: {
        queries: [{ id: ID, prompt: "Compare REST and gRPC", top_provider: "Google Gemini", confidence_score: 0.8, latency_ms: 1500, estimated_cost_usd: 0.0004, created_at: "2026-11-22T10:00:00Z" }],
        has_more: false,
      },
    })
  );
  await page.route(/\/api\/queries\/[0-9a-f-]{36}$/, (r) =>
    r.fulfill({
      json: { id: ID, prompt: "Compare REST and gRPC", answer: "REST at the edge.", candidates: [], ...(SHARING_ON ? { share_token: shared ? TOKEN : null } : {}) },
    })
  );
  await page.route(/\/api\/queries\/[0-9a-f-]{36}\/share$/, (r) => {
    calls.push(r.request().method());
    if (r.request().method() === "POST") {
      if (opts.postStatus && opts.postStatus !== 200) return r.fulfill({ status: opts.postStatus, json: { error: "x", code: "SHARING_UNAVAILABLE" } });
      shared = true;
      return r.fulfill({ json: { token: TOKEN, path: `/share/${TOKEN}` } });
    }
    shared = false;
    return r.fulfill({ json: { shared: false } });
  });
  await page.goto("/login");
  await page.locator("#email").fill("share-tester@example.com");
  await page.locator("#password").fill("password123");
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.waitForURL(/\/dashboard/);
  await page.goto("/dashboard/history");
  await page.getByRole("button", { name: /Compare REST and gRPC/ }).click();
  await expect(page.getByText("REST at the edge.")).toBeVisible();
  return calls;
}

test.describe("share is switched off", () => {
  test.skip(SHARING_ON, "Only applies when NEXT_PUBLIC_SHARE_LINKS is not 1");

  test("no share controls are offered", async ({ page }) => {
    await setup(page);
    await expect(page.getByRole("button", { name: "Copy answer" })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Share$|Copy share link|Stop sharing/ })).toHaveCount(0);
  });

  test("the public page is a 404 even for a well-formed token", async ({ page }) => {
    const res = await page.goto(`/share/${TOKEN}`);
    expect(res?.status()).toBe(404);
  });
});

test.describe("share is switched on", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] });
  test.skip(!SHARING_ON, "Needs the app started with NEXT_PUBLIC_SHARE_LINKS=1");

  test("asks before publishing, then creates and copies the link", async ({ page }) => {
    const calls = await setup(page);
    let message = "";
    page.once("dialog", (d) => {
      message = d.message();
      void d.accept();
    });
    await page.getByRole("button", { name: "Share", exact: true }).click();

    await expect(page.getByRole("button", { name: "Copy share link" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Stop sharing" })).toBeVisible();
    // The warning names what becomes public.
    expect(message).toMatch(/prompt and its answer/);
    expect(message).toMatch(/without signing in/);
    expect(calls).toEqual(["POST"]);
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toMatch(new RegExp(`/share/${TOKEN}$`));
  });

  test("declining the warning shares nothing", async ({ page }) => {
    const calls = await setup(page);
    page.once("dialog", (d) => void d.dismiss());
    await page.getByRole("button", { name: "Share", exact: true }).click();
    await expect(page.getByRole("button", { name: "Share", exact: true })).toBeVisible();
    expect(calls).toEqual([]);
  });

  test("an already-shared query shows the link controls and can be un-shared", async ({ page }) => {
    const calls = await setup(page, { shared: true });
    await expect(page.getByRole("button", { name: "Copy share link" })).toBeVisible();
    await page.getByRole("button", { name: "Stop sharing" }).click();
    await expect(page.getByRole("button", { name: "Share", exact: true })).toBeVisible();
    expect(calls).toEqual(["DELETE"]);
  });

  test("tells the user when sharing is not available yet, and does not pretend it worked", async ({ page }) => {
    await setup(page, { postStatus: 503 });
    page.once("dialog", (d) => void d.accept());
    await page.getByRole("button", { name: "Share", exact: true }).click();
    await expect(page.getByText("Sharing isn't available yet.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Copy share link" })).toHaveCount(0);
  });

  test("an unknown token is a 404 (demo mode has no database)", async ({ page }) => {
    const res = await page.goto(`/share/${TOKEN}`);
    expect(res?.status()).toBe(404);
  });

  test("a malformed token is a 404", async ({ page }) => {
    const res = await page.goto("/share/not-a-token");
    expect(res?.status()).toBe(404);
  });
});
