import { describe, it, expect } from "vitest";
import { buildSnippet } from "./codeSnippets";

const base = { prompt: "Compare REST and gRPC", mode: "fast" as const, baseUrl: "https://example.test" };

describe("buildSnippet", () => {
  it("builds a cURL command with an env-var key, never an inlined secret", () => {
    const s = buildSnippet("curl", base);
    expect(s).toContain("curl 'https://example.test/api/query'");
    expect(s).toContain("Authorization: Bearer $MULTILLM_API_KEY");
    expect(s).toContain(`{"prompt":"Compare REST and gRPC","mode":"fast"}`);
    expect(s).not.toMatch(/mllm_/);
  });

  it("escapes single quotes in a prompt so the shell command stays one argument", () => {
    const s = buildSnippet("curl", { ...base, prompt: "what's the diff?" });
    // ' closes, \' emits a literal quote, ' reopens.
    expect(s).toContain(`what'\\''s the diff?`);
  });

  it("trims a trailing slash from the base URL", () => {
    expect(buildSnippet("curl", { ...base, baseUrl: "https://example.test///" })).toContain(
      "'https://example.test/api/query'"
    );
  });

  it("includes local_only only when requested", () => {
    expect(buildSnippet("curl", base)).not.toContain("local_only");
    expect(buildSnippet("curl", { ...base, localOnly: true })).toContain(`"local_only":true`);
  });

  it("carries the chosen mode through to every language", () => {
    for (const lang of ["curl", "typescript", "python"] as const) {
      expect(buildSnippet(lang, { ...base, mode: "deep" })).toContain("deep");
    }
  });

  it("builds TypeScript that reads the key from process.env and quotes the prompt safely", () => {
    const s = buildSnippet("typescript", { ...base, prompt: 'say "hi"\nthen stop' });
    expect(s).toContain("process.env.MULTILLM_API_KEY");
    expect(s).toContain("AbortSignal.timeout(90_000)");
    // JSON escaping keeps the newline and quotes from breaking the literal.
    expect(s).toContain(`say \\"hi\\"\\nthen stop`);
  });

  it("builds Python with Python booleans, not JSON ones", () => {
    const s = buildSnippet("python", { ...base, localOnly: true });
    expect(s).toContain(`os.environ['MULTILLM_API_KEY']`);
    expect(s).toContain(`"local_only": True`);
    expect(s).not.toContain("true");
  });

  it("builds a Python request with the prompt and mode", () => {
    const s = buildSnippet("python", base);
    expect(s).toContain(`"prompt": "Compare REST and gRPC"`);
    expect(s).toContain(`"mode": "fast"`);
    expect(s).toContain(`print(resp.json()["answer"])`);
  });
});
