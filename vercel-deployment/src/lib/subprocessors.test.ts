import { describe, expect, it } from "vitest";
import { GAPS_NOTICE, SUBPROCESSORS } from "./subprocessors";

describe("subprocessor list", () => {
  it("has unique ids and fills in every field", () => {
    const ids = SUBPROCESSORS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of SUBPROCESSORS) {
      for (const field of [s.name, s.purpose, s.receives, s.control, s.source]) expect(field.trim()).not.toBe("");
    }
  });

  it("names the four production model providers and the core services", () => {
    const names = SUBPROCESSORS.map((s) => s.name).join(" | ");
    for (const expected of ["Supabase", "Vercel", "Sentry", "Resend", "Upstash", "OpenRouter", "Gemini", "Mistral", "Groq"]) {
      expect(names).toContain(expected);
    }
  });

  it("says Redis holds only counters, no prompts or answers", () => {
    const upstash = SUBPROCESSORS.find((s) => s.id === "upstash")!;
    expect(upstash.receives).toMatch(/counters/i);
    expect(upstash.receives).toMatch(/no prompt or answer/i);
  });

  it("does not claim to know processing regions or provider retention terms", () => {
    expect(GAPS_NOTICE).toMatch(/not yet recorded/i);
    for (const s of SUBPROCESSORS) expect(s.receives + s.control).not.toMatch(/\b(EU|US|Frankfurt|Ireland|zero[- ]retention|does not train)\b/i);
  });
});
