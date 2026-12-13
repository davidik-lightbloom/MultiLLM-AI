import { test, expect, type Page } from "@playwright/test";

// Drives the real home page against a mocked /api/query, so it needs a
// running app (E2E_BASE_URL, default http://localhost:3000) but no provider
// keys, no Python ensemble and no test account. It covers the result UI only:
// the "see all model answers" panel and the "Copy as code" menu.

const LONG_ANSWER = "Long candidate answer. ".repeat(40).trim();

function sse(events: object[]): string {
  return events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join("");
}

const DONE_EVENT = {
  event: "done",
  answer: "REST is resource oriented; gRPC is contract first.",
  candidates: [
    {
      bot_name: "Factual Analyst",
      provider_name: "Google Gemini",
      source_score: 0.62,
      bias_score: 0.91,
      clarity_score: 0.8,
      total_score: 0.81,
      text: LONG_ANSWER,
    },
    {
      bot_name: "Skeptic",
      provider_name: "Mistral",
      source_score: 0.4,
      bias_score: 0.7,
      clarity_score: 0.6,
      total_score: 0.62,
      text: "A short answer.",
    },
  ],
  sources: [],
  metrics: { top_score: 0.81, latency_ms: 1500, carbon_saved_g: 0, emissions_g: 0.001 },
  providers_used: ["Google Gemini", "Mistral"],
  routing: { category: "analysis", confidence: 0.5, mode: "fast" },
  confidence_score: null,
  provider_failures: [{ provider_name: "Groq (OpenAI API)", bot_name: "Analyst", reason: "timeout" }],
  request_id: "req-e2e",
};

async function mockEnsemble(page: Page) {
  await page.route("**/api/query", async (route) => {
    if (route.request().method() === "GET") {
      return route.fulfill({ json: { models: ["- Google Gemini: model=gemini, keys=1"] } });
    }
    return route.fulfill({
      status: 200,
      headers: { "content-type": "text/event-stream", "x-request-id": "req-e2e" },
      body: sse([
        { event: "status", stage: "querying_models" },
        { event: "token", text: "REST is resource oriented; " },
        { event: "token", text: "gRPC is contract first." },
        DONE_EVENT,
      ]),
    });
  });
}

async function ask(page: Page, prompt: string) {
  await page.goto("/");
  await page.getByLabel("Your prompt").fill(prompt);
  await page.getByRole("button", { name: /^Ask/ }).click();
  await expect(page.getByRole("heading", { name: "Answer", exact: true })).toBeVisible();
}

test.describe("consensus panel", () => {
  test("summarizes the ensemble, then reveals each model's answer and the failure", async ({ page }) => {
    await mockEnsemble(page);
    await ask(page, "Compare REST and gRPC");

    // The label demo-flow.spec.ts looks for: the top candidate's score, shown
    // as "Top score" because it is not a measure of correctness.
    await expect(page.getByText("Top score", { exact: true })).toBeVisible();

    const toggle = page.getByRole("button", { name: /See all model answers/ });
    // Open by default so every model's answer and score sits under the merged answer.
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    // Headline and score range are computed from the candidates, not invented.
    await expect(toggle).toContainText("2 answers from 2 providers · 1 failed");
    await expect(toggle).toContainText("scores 62%–81%");

    await expect(page.getByText("Google Gemini", { exact: false }).first()).toBeVisible();
    await expect(page.getByText("Mistral").first()).toBeVisible();
    await expect(page.getByText("mode: fast · category: analysis")).toBeVisible();
    await expect(page.getByText("1 model didn't answer, so this is a partial ensemble.")).toBeVisible();
    await expect(page.getByText("Groq (OpenAI API) timed out")).toBeVisible();

    // The long candidate is truncated until expanded; the short one has no toggle.
    const showFull = page.getByRole("button", { name: "Show full answer" });
    await expect(showFull).toHaveCount(1);
    await showFull.click();
    await expect(page.getByRole("button", { name: "Show less" })).toBeVisible();
    await expect(page.getByText(LONG_ANSWER)).toBeVisible();

    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
  });

  test("the score meters expose their values to assistive tech", async ({ page }) => {
    await mockEnsemble(page);
    await ask(page, "Compare REST and gRPC");

    const sources = page.getByRole("meter", { name: "Sources score" }).first();
    await expect(sources).toHaveAttribute("aria-valuenow", "62");
  });
});

test.describe("copy as code", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] });

  test("copies a cURL request that reproduces the query, without a secret", async ({ page }) => {
    await mockEnsemble(page);
    await ask(page, "Compare REST and gRPC");

    await page.getByRole("button", { name: "Copy as code" }).click();
    await page.getByRole("menuitem", { name: "cURL" }).click();

    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain("/api/query");
    expect(copied).toContain("Compare REST and gRPC");
    expect(copied).toContain("$MULTILLM_API_KEY");
    expect(copied).not.toMatch(/mllm_/);
  });

  test("offers all three languages and closes on Escape", async ({ page }) => {
    await mockEnsemble(page);
    await ask(page, "Compare REST and gRPC");

    await page.getByRole("button", { name: "Copy as code" }).click();
    for (const name of ["cURL", "TypeScript", "Python"]) {
      await expect(page.getByRole("menuitem", { name })).toBeVisible();
    }
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);
  });

  test("snippet keeps the settings the result was produced with", async ({ page }) => {
    await mockEnsemble(page);
    await page.goto("/");
    await page.getByRole("button", { name: "deep", exact: true }).click();
    await page.getByLabel("Your prompt").fill("Compare REST and gRPC");
    await page.getByRole("button", { name: /^Ask/ }).click();
    await expect(page.getByRole("heading", { name: "Answer", exact: true })).toBeVisible();

    // Flip back to fast after the fact: the snippet must still say deep.
    await page.getByRole("button", { name: "fast", exact: true }).click();
    await page.getByRole("button", { name: "Copy as code" }).click();
    await page.getByRole("menuitem", { name: "Python" }).click();

    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain(`"mode": "deep"`);
  });
});

test.describe("home page load", () => {
  test("hydrates without console errors or warnings", async ({ page }) => {
    const problems: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error" || m.type() === "warning") problems.push(`${m.type()}: ${m.text()}`);
    });
    page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
    await mockEnsemble(page);

    await page.goto("/");
    // Wait for hydration to finish so a mismatch has had the chance to log.
    await page.waitForLoadState("networkidle");
    await expect(page.getByLabel("Your prompt")).toBeEnabled();

    expect(problems).toEqual([]);
  });

  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });

    test("the headline is visible in the server-rendered HTML, not hidden at opacity 0", async ({ page }) => {
      await page.goto("/");
      const heading = page.getByRole("heading", { level: 1 });
      await expect(heading).toContainText("One answer from several models.");
      // Playwright counts opacity:0 as "visible", so check the computed value
      // of the heading and every ancestor.
      const effectiveOpacity = await heading.evaluate((el) => {
        let o = 1;
        for (let n: Element | null = el; n; n = n.parentElement) o *= Number(getComputedStyle(n).opacity);
        return o;
      });
      expect(effectiveOpacity).toBe(1);
    });

    test("the sections below the fold are also in the HTML at full opacity", async ({ page }) => {
      await page.goto("/");
      // Scroll-triggered fade-ins render at opacity 0 until JavaScript runs.
      const card = page.getByRole("heading", { name: "Disagreement is the product." });
      await expect(card).toHaveCount(1);
      const effectiveOpacity = await card.evaluate((el) => {
        let o = 1;
        for (let n: Element | null = el; n; n = n.parentElement) o *= Number(getComputedStyle(n).opacity);
        return o;
      });
      expect(effectiveOpacity).toBe(1);
    });
  });
});
