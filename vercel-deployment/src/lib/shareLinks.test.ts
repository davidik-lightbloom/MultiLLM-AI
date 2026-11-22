import { describe, it, expect, afterEach, vi } from "vitest";
import { generateShareToken, isShareToken, sharePath, shareLinksEnabled } from "./shareLinks";

afterEach(() => vi.unstubAllEnvs());

describe("generateShareToken", () => {
  it("is 22 URL-safe characters and passes its own validator", () => {
    for (let i = 0; i < 50; i++) {
      const token = generateShareToken();
      expect(token).toMatch(/^[A-Za-z0-9_-]{22}$/);
      expect(isShareToken(token)).toBe(true);
    }
  });

  it("does not repeat (128 bits of randomness)", () => {
    const tokens = new Set(Array.from({ length: 2000 }, generateShareToken));
    expect(tokens.size).toBe(2000);
  });
});

describe("isShareToken", () => {
  it("rejects anything not exactly 22 URL-safe characters", () => {
    const bad = [
      "",
      "short",
      "a".repeat(21),
      "a".repeat(23),
      "a".repeat(21) + "!",
      "a".repeat(21) + "/",
      "a".repeat(21) + " ",
      "../../etc/passwd" + "a".repeat(10),
      "'; drop table queries;--",
      "a".repeat(21) + "\n",
      null,
      undefined,
      42,
      {},
    ];
    for (const value of bad) expect(isShareToken(value), String(value)).toBe(false);
  });

  it("accepts a well-formed token including - and _", () => {
    const token = "abcDEF123-_abcDEF123-_";
    expect(token).toHaveLength(22);
    expect(isShareToken(token)).toBe(true);
  });

  it("does not accept a query's own uuid, which is a different, guessable-by-id thing", () => {
    expect(isShareToken("ecc2e42d-c781-4da5-9e54-343da4527a2b")).toBe(false);
  });
});

describe("sharePath", () => {
  it("builds the public path", () => {
    expect(sharePath("abc")).toBe("/share/abc");
  });
});

describe("shareLinksEnabled", () => {
  it("is off unless explicitly set to 1", () => {
    expect(shareLinksEnabled()).toBe(false);
    for (const v of ["0", "true", "yes", "", "on"]) {
      vi.stubEnv("NEXT_PUBLIC_SHARE_LINKS", v);
      expect(shareLinksEnabled(), v).toBe(false);
    }
    vi.stubEnv("NEXT_PUBLIC_SHARE_LINKS", "1");
    expect(shareLinksEnabled()).toBe(true);
  });
});
