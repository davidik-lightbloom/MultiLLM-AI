// Guards the invariant that promptRouting.ts (the client-side cost estimate's
// classifier) agrees with prompt_router.py (the real server-side routing
// decision). These two drifted apart once already -- the TS keyword lists fell
// behind, so a prompt containing "traceback" was estimated as a 4-provider
// "general" query and then actually run as a 2-bot "code" query, overcharging
// the figure shown to the user by 2x.
//
// Rather than compare table literals (brittle, and it would force the TS
// module to export its internals), this parses the Python source and
// reimplements classify_prompt's exact hit-counting + tie-breaking against the
// parsed tables, then asserts classifyPromptClient() returns the same thing.
// That way keyword overlap between categories can never produce a false
// failure: both sides are scored by the same rules.
import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import path from "path";
import { classifyPromptClient } from "./promptRouting";

const here = path.dirname(fileURLToPath(import.meta.url));
// The copy that actually runs in production. api/query-ensemble/ is a vendored
// copy of the repo-root module (Vercel's Root Directory is vercel-deployment/,
// so a deployed function can't import from above it) -- parity between those
// two is asserted separately below.
const DEPLOYED_ROUTER = path.resolve(here, "../../api/query-ensemble/prompt_router.py");
const ROOT_ROUTER = path.resolve(here, "../../../prompt_router.py");

type Keywords = Record<string, string[]>;

/** Pulls `CATEGORY_KEYWORDS = { "cat": ("kw", ...), ... }` out of the Python source. */
function parseKeywords(source: string): Keywords {
  const block = source.match(/CATEGORY_KEYWORDS[^=]*=\s*\{([\s\S]*?)\n\}/);
  if (!block) throw new Error("Could not locate CATEGORY_KEYWORDS in prompt_router.py");
  const out: Keywords = {};
  for (const m of block[1].matchAll(/"(\w+)":\s*\(([\s\S]*?)\)/g)) {
    out[m[1]] = [...m[2].matchAll(/"([^"]+)"/g)].map((k) => k[1]);
  }
  if (!Object.keys(out).length) throw new Error("Parsed zero categories from CATEGORY_KEYWORDS");
  return out;
}

/** Pulls each `"cat": RoutingRule(... max_bots=N ...)` out of the Python source. */
function parseMaxBots(source: string): Record<string, number> {
  const block = source.match(/ROUTING_RULES[^=]*=\s*\{([\s\S]*?)\n\}/);
  if (!block) throw new Error("Could not locate ROUTING_RULES in prompt_router.py");
  const out: Record<string, number> = {};
  for (const m of block[1].matchAll(/"(\w+)":\s*RoutingRule\(([\s\S]*?)\n    \)/g)) {
    const maxBots = m[2].match(/max_bots=(\d+)/);
    if (maxBots) out[m[1]] = Number(maxBots[1]);
  }
  if (!Object.keys(out).length) throw new Error("Parsed zero rules from ROUTING_RULES");
  return out;
}

/** Reimplements prompt_router.classify_prompt's category selection exactly. */
function pythonCategory(prompt: string, keywords: Keywords): string {
  const text = prompt.toLowerCase();
  if (!text.trim()) return "general";
  const hits: [string, number][] = [];
  for (const [category, kws] of Object.entries(keywords)) {
    const matched = kws.filter((kw) => text.includes(kw)).length;
    if (matched) hits.push([category, matched]);
  }
  if (!hits.length) return "general";
  hits.sort((a, b) => b[1] - a[1]);
  // A tie for the top spot is ambiguous -> "general", rather than picking one.
  if (hits.length > 1 && hits[1][1] === hits[0][1]) return "general";
  return hits[0][0];
}

const deployedSource = readFileSync(DEPLOYED_ROUTER, "utf8");
const keywords = parseKeywords(deployedSource);
const maxBots = parseMaxBots(deployedSource);

describe("prompt_router.py <-> promptRouting.ts parity", () => {
  it("parses a sane set of categories out of the Python source", () => {
    // Guards the parser itself: a regex that silently matched nothing would
    // make every test below vacuously pass.
    expect(Object.keys(keywords).sort()).toEqual(["code", "creative", "factual", "math", "opinion"]);
    expect(Object.keys(maxBots).sort()).toEqual(["code", "creative", "factual", "math", "opinion"]);
  });

  it("classifies every Python keyword the same way Python would", () => {
    const mismatches: string[] = [];
    for (const kws of Object.values(keywords)) {
      for (const kw of kws) {
        const expected = pythonCategory(kw, keywords);
        const actual = classifyPromptClient(kw).category;
        if (actual !== expected) mismatches.push(`"${kw}": python=${expected} ts=${actual}`);
      }
    }
    expect(mismatches).toEqual([]);
  });

  it("agrees on realistic prompts, including the ones that regressed before", () => {
    const prompts = [
      "why am I getting this traceback",
      "optimise this sql query",
      "write a unit test for this",
      "fix the compiler error in my build",
      "what is the capital of France",
      "explain the difference between TCP and UDP",
      "write a poem about the sea",
      "should i use postgres or mysql",
      "calculate the sum of the first 100 primes",
      "hello there",
      "",
    ];
    for (const prompt of prompts) {
      expect(classifyPromptClient(prompt).category, `prompt: ${prompt}`).toBe(
        pythonCategory(prompt, keywords)
      );
    }
  });

  it("mirrors each category's max_bots cap, and leaves general uncapped", () => {
    for (const [category, cap] of Object.entries(maxBots)) {
      // Pick a keyword that unambiguously lands in its own category, so the
      // lookup below is actually exercising this category's rule.
      const probe = keywords[category].find((kw) => pythonCategory(kw, keywords) === category);
      expect(probe, `no unambiguous probe keyword for ${category}`).toBeDefined();
      expect(classifyPromptClient(probe!).maxBots, `max_bots for ${category}`).toBe(cap);
    }
    // ROUTING_RULES has no "general" entry: prompt_router returns routed=False
    // and fans out to the full requested bot_count rather than a cap.
    expect(maxBots.general).toBeUndefined();
    expect(classifyPromptClient("hello there").maxBots).toBeNull();
  });
});

describe("vendored prompt_router.py stays in sync with the repo-root copy", () => {
  it("has identical routing tables in both copies", () => {
    // api/query-ensemble/prompt_router.py is maintained as a manual copy, and
    // nothing enforced that until now. Comments//docstrings are allowed to
    // differ (the vendored copy carries a "VENDORED COPY" header); the tables
    // that decide routing are not.
    const rootSource = readFileSync(ROOT_ROUTER, "utf8");
    expect(parseKeywords(rootSource)).toEqual(keywords);
    expect(parseMaxBots(rootSource)).toEqual(maxBots);
  });
});
