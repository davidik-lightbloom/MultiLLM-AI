import { test, expect, type Page } from "@playwright/test";

// Drives the History page against a mocked /api/queries. The app must be
// running in demo mode (no Supabase env), where any email plus a 6+ character
// password signs in locally -- so no real account or database is needed:
//
//   NEXT_PUBLIC_SUPABASE_URL= NEXT_PUBLIC_SUPABASE_ANON_KEY= npx next dev -p 3123
//   E2E_DEMO_MODE=1 E2E_BASE_URL=http://localhost:3123 npx playwright test e2e/history.spec.ts

test.skip(
  !process.env.E2E_DEMO_MODE,
  "Set E2E_DEMO_MODE=1 with the app running without Supabase env (demo mode) to run the history spec"
);

const PAGE_SIZE = 20;

function uuid(n: number): string {
  return `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
}

// 25 queries, newest first, so there is a second page. Every fifth one
// mentions "gRPC" so search has something to narrow to.
const ALL = Array.from({ length: 25 }, (_, i) => ({
  id: uuid(i + 1),
  prompt: i % 5 === 0 ? `Compare REST and gRPC (${i})` : `Question number ${i}`,
  top_provider: "Google Gemini",
  confidence_score: 0.8,
  latency_ms: 1500,
  estimated_cost_usd: 0.0004,
  created_at: new Date(Date.UTC(2026, 10, 21, 12, 0) - i * 60_000).toISOString(),
}));

const DETAIL = {
  prompt: "Compare REST and gRPC (0)",
  answer: "REST is resource oriented; gRPC is contract first.",
  candidates: [
    {
      bot_name: "Factual Analyst",
      provider_name: "Google Gemini",
      source_score: 0.6,
      bias_score: 0.9,
      clarity_score: 0.8,
      total_score: 0.8,
      text: "Gemini's own answer.",
    },
  ],
  sources: [],
};

async function mockHistory(page: Page, opts: { listStatus?: number } = {}) {
  const requests: string[] = [];
  await page.route(/\/api\/queries(\?|$)/, async (route) => {
    const url = new URL(route.request().url());
    requests.push(url.search);
    if (opts.listStatus && opts.listStatus !== 200) {
      return route.fulfill({ status: opts.listStatus, json: { error: "boom" } });
    }
    const q = (url.searchParams.get("q") ?? "").toLowerCase();
    const offset = Number(url.searchParams.get("offset") ?? 0);
    const limit = Number(url.searchParams.get("limit") ?? PAGE_SIZE);
    const matching = ALL.filter((x) => x.prompt.toLowerCase().includes(q));
    return route.fulfill({
      json: { queries: matching.slice(offset, offset + limit), has_more: offset + limit < matching.length },
    });
  });
  await page.route(/\/api\/queries\/[0-9a-f-]{36}$/, (route) =>
    route.fulfill({ json: { id: ALL[0].id, ...DETAIL } })
  );
  return requests;
}

async function signIn(page: Page) {
  await page.goto("/login");
  await page.locator("#email").fill("history-tester@example.com");
  await page.locator("#password").fill("password123");
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.waitForURL(/\/dashboard/);
}

test.describe("history page", () => {
  test("lists saved queries with their provider, score and cost, newest first", async ({ page }) => {
    await mockHistory(page);
    await signIn(page);
    await page.goto("/dashboard/history");

    await expect(page.getByRole("heading", { name: "History" })).toBeVisible();
    const rows = page.getByRole("listitem").filter({ hasText: "Google Gemini" });
    await expect(rows).toHaveCount(PAGE_SIZE);
    await expect(rows.first()).toContainText("Compare REST and gRPC (0)");
    await expect(rows.first()).toContainText("80%");
    await expect(rows.first()).toContainText("1.5s");
    await expect(rows.first()).toContainText("$0.0004");
  });

  test("is reachable from the dashboard nav", async ({ page }) => {
    await mockHistory(page);
    await signIn(page);
    // Two navs exist (desktop and a phone-width row); only one is displayed.
    await page.getByRole("link", { name: "History", exact: true }).locator("visible=true").click();
    await expect(page).toHaveURL(/\/dashboard\/history/);
  });

  test("opens a query to show its answer and each model's candidate", async ({ page }) => {
    await mockHistory(page);
    await signIn(page);
    await page.goto("/dashboard/history");

    const first = page.getByRole("button", { name: /Compare REST and gRPC \(0\)/ });
    await expect(first).toHaveAttribute("aria-expanded", "false");
    await first.click();
    await expect(first).toHaveAttribute("aria-expanded", "true");

    await expect(page.getByText("REST is resource oriented; gRPC is contract first.")).toBeVisible();
    await page.getByRole("button", { name: /See all model answers/ }).click();
    await expect(page.getByText("Gemini's own answer.")).toBeVisible();

    await first.click();
    await expect(first).toHaveAttribute("aria-expanded", "false");
  });

  test("searches by prompt, sending the term to the API, and reports no matches", async ({ page }) => {
    const requests = await mockHistory(page);
    await signIn(page);
    await page.goto("/dashboard/history");
    await expect(page.getByRole("listitem").first()).toBeVisible();

    await page.getByLabel("Search your prompts").fill("grpc");
    // 25 items, every fifth mentions gRPC -> 5 matches.
    await expect(page.getByRole("listitem").filter({ hasText: "gRPC" })).toHaveCount(5);
    expect(requests.some((r) => r.includes("q=grpc"))).toBe(true);

    await page.getByLabel("Search your prompts").fill("zzz-no-such-thing");
    await expect(page.getByText("No queries match “zzz-no-such-thing”.")).toBeVisible();
  });

  test("loads a second page and hides the button once everything is shown", async ({ page }) => {
    await mockHistory(page);
    await signIn(page);
    await page.goto("/dashboard/history");

    const rows = page.getByRole("listitem").filter({ hasText: "Google Gemini" });
    await expect(rows).toHaveCount(PAGE_SIZE);
    await page.getByRole("button", { name: "Load more" }).click();
    await expect(rows).toHaveCount(25);
    await expect(page.getByRole("button", { name: "Load more" })).toHaveCount(0);
  });

  test("shows a friendly empty state and an error state", async ({ page }) => {
    await page.route(/\/api\/queries(\?|$)/, (route) => route.fulfill({ json: { queries: [], has_more: false } }));
    await signIn(page);
    await page.goto("/dashboard/history");
    await expect(page.getByText("No saved queries yet.")).toBeVisible();

    await page.unroute(/\/api\/queries(\?|$)/);
    await mockHistory(page, { listStatus: 500 });
    await page.reload();
    // Filtered by text: Next's route announcer is also role="alert".
    await expect(page.getByRole("alert").filter({ hasText: "Couldn't load history" })).toContainText("(500)");
  });
});
