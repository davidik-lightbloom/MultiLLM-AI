import { test, expect, type Page } from "@playwright/test";

// Drives the guided tools against a mocked /api/query: no provider keys,
// Python ensemble or account needed, just a running app (E2E_BASE_URL,
// default http://localhost:3000).

function sse(events: object[]): string {
  return events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join("");
}

const DONE = {
  event: "done",
  answer: "**Not supported.** The 10% figure is a myth.",
  candidates: [
    {
      bot_name: "Factual Analyst",
      provider_name: "Google Gemini",
      source_score: 0.6,
      bias_score: 0.9,
      clarity_score: 0.8,
      total_score: 0.8,
      text: "Gemini says it is a myth.",
    },
  ],
  sources: [],
  metrics: { top_score: 0.8, latency_ms: 900, carbon_saved_g: 0, emissions_g: 0 },
  routing: { category: "general", confidence: 0, mode: "fast" },
  provider_failures: [],
  request_id: "r",
};

/** Mocks the endpoint and records every request body it receives. */
async function mockEnsemble(page: Page, opts: { status?: number; error?: string } = {}) {
  const bodies: Record<string, unknown>[] = [];
  await page.route("**/api/query", async (route) => {
    if (route.request().method() === "GET") return route.fulfill({ json: { models: [] } });
    bodies.push(route.request().postDataJSON());
    if (opts.status && opts.status !== 200) {
      return route.fulfill({ status: opts.status, json: { error: opts.error ?? "nope" } });
    }
    return route.fulfill({
      status: 200,
      headers: { "content-type": "text/event-stream" },
      body: sse([{ event: "token", text: "Not supported." }, DONE]),
    });
  });
  return bodies;
}

test.describe("tools index", () => {
  test("lists every tool and links to it", async ({ page }) => {
    await page.goto("/tools");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Start with a task");
    for (const title of ["Fact-check", "Rewrite", "Compare and decide"]) {
      await expect(page.getByRole("heading", { name: title })).toBeVisible();
    }
    await page.getByRole("link", { name: /Fact-check/ }).click();
    await expect(page).toHaveURL(/\/tools\/fact-check$/);
  });

  test("an unknown tool is a 404, not a blank page", async ({ page }) => {
    const res = await page.goto("/tools/not-a-tool");
    expect(res?.status()).toBe(404);
  });
});

test.describe("fact-check", () => {
  test("refuses an empty submission without calling the API, and clears the error on typing", async ({ page }) => {
    const bodies = await mockEnsemble(page);
    await page.goto("/tools/fact-check");

    await page.getByRole("button", { name: "Check this claim" }).click();
    const field = page.getByLabel("Claim or passage");
    await expect(page.getByText("Claim or passage is required.")).toBeVisible();
    await expect(field).toHaveAttribute("aria-invalid", "true");
    expect(bodies).toHaveLength(0);

    await field.fill("x");
    await expect(page.getByText("Claim or passage is required.")).toHaveCount(0);
  });

  test("sends a well-formed prompt and shows the result with every model's answer", async ({ page }) => {
    const bodies = await mockEnsemble(page);
    await page.goto("/tools/fact-check");

    await page.getByLabel("Claim or passage").fill("  Humans only use 10% of their brains.  ");
    await page.getByRole("button", { name: "Check this claim" }).click();

    const result = page.getByRole("region", { name: "Result" });
    await expect(result.getByText("Not supported.", { exact: false }).first()).toBeVisible();
    await expect(result.getByRole("button", { name: /See all model answers/ })).toBeVisible();
    await expect(result.getByText(/Models can be wrong/)).toBeVisible();

    expect(bodies).toHaveLength(1);
    const prompt = String(bodies[0].prompt);
    // Trimmed, framed, and asking for a verdict.
    expect(prompt).toContain("Claim:\nHumans only use 10% of their brains.");
    expect(prompt).toContain("Supported, Partly supported, Not supported, or Can't tell");
    expect(bodies[0].stream).toBe(true);
    expect(bodies[0].mode).toBe("fast");
  });

  test("shows the server's message when the request is rejected", async ({ page }) => {
    await mockEnsemble(page, { status: 429, error: "Rate limit exceeded. Please slow down." });
    await page.goto("/tools/fact-check");

    await page.getByLabel("Claim or passage").fill("Some claim");
    await page.getByRole("button", { name: "Check this claim" }).click();

    await expect(page.getByRole("alert").filter({ hasText: "Rate limit exceeded" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Result" })).toHaveCount(0);
  });

  test("enforces the length limit and shows a live counter", async ({ page }) => {
    const bodies = await mockEnsemble(page);
    await page.goto("/tools/fact-check");

    await page.getByLabel("Claim or passage").fill("x".repeat(4001));
    await expect(page.getByText("4,001 / 4,000")).toBeVisible();
    await page.getByRole("button", { name: "Check this claim" }).click();
    await expect(page.getByText("must be 4,000 characters or fewer")).toBeVisible();
    expect(bodies).toHaveLength(0);
  });
});

test.describe("rewrite", () => {
  test("puts the chosen tone into the prompt and offers a copy button", async ({ page }) => {
    const bodies = await mockEnsemble(page);
    await page.goto("/tools/rewrite");

    await page.getByLabel("Your text").fill("hey, send me the file asap");
    await page.getByLabel("Tone").selectOption("Plain English");
    await page.getByRole("button", { name: "Rewrite", exact: true }).click();

    await expect(page.getByRole("region", { name: "Result" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Result" }).getByRole("button", { name: "Copy" })).toBeVisible();
    const prompt = String(bodies[0].prompt);
    expect(prompt).toContain("in a plain english tone");
    expect(prompt).toContain("Text:\nhey, send me the file asap");
  });
});

test.describe("compare", () => {
  test("works without the optional criteria and names it when given", async ({ page }) => {
    const bodies = await mockEnsemble(page);
    await page.goto("/tools/compare");

    await page.getByLabel("Option A").fill("Take the new job");
    await page.getByLabel("Option B").fill("Stay put");
    await page.getByRole("button", { name: "Compare", exact: true }).click();
    await expect(page.getByRole("region", { name: "Result" })).toBeVisible();
    expect(String(bodies[0].prompt)).toContain("state the criteria you used");

    await page.getByLabel("What matters most to you").fill("time with family");
    await page.getByRole("button", { name: "Compare", exact: true }).click();
    await expect.poll(() => bodies.length).toBe(2);
    expect(String(bodies[1].prompt)).toContain("what matters to the user: time with family");
  });

  test("requires both options", async ({ page }) => {
    const bodies = await mockEnsemble(page);
    await page.goto("/tools/compare");

    await page.getByRole("button", { name: "Compare", exact: true }).click();
    await expect(page.getByText("Option A is required.")).toBeVisible();
    await expect(page.getByText("Option B is required.")).toBeVisible();
    expect(bodies).toHaveLength(0);
  });
});
