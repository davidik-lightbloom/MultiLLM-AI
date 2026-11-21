import { describe, it, expect } from "vitest";
import {
  isUuid,
  escapeLike,
  parseLimit,
  parseOffset,
  parseSearch,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  MAX_SEARCH_LENGTH,
} from "./queryHistory";

describe("isUuid", () => {
  it("accepts canonical UUIDs in either case", () => {
    expect(isUuid("ecc2e42d-c781-4da5-9e54-343da4527a2b")).toBe(true);
    expect(isUuid("ECC2E42D-C781-4DA5-9E54-343DA4527A2B")).toBe(true);
  });

  it("rejects everything else, including injection-shaped strings", () => {
    for (const bad of ["", "abc", "ecc2e42d-c781-4da5-9e54-343da4527a2", "x' or '1'='1", "1; drop table queries", null, undefined, 42, {}]) {
      expect(isUuid(bad)).toBe(false);
    }
  });
});

describe("escapeLike", () => {
  it("escapes % _ and backslash so they match literally", () => {
    expect(escapeLike("50%")).toBe("50\\%");
    expect(escapeLike("a_b")).toBe("a\\_b");
    expect(escapeLike("c:\\path")).toBe("c:\\\\path");
  });

  it("escapes the backslash first, so it does not double-escape its own escapes", () => {
    expect(escapeLike("%_")).toBe("\\%\\_");
    expect(escapeLike("\\%")).toBe("\\\\\\%");
  });

  it("leaves ordinary text alone", () => {
    expect(escapeLike("compare rest and grpc")).toBe("compare rest and grpc");
  });
});

describe("parseLimit", () => {
  it("defaults for missing, blank, non-numeric, zero or negative values", () => {
    for (const raw of [undefined, null, "", "abc", "0", "-5", "2.5"]) {
      expect(parseLimit(raw)).toBe(DEFAULT_PAGE_SIZE);
    }
  });

  it("honours a valid value and caps it at the maximum", () => {
    expect(parseLimit("10")).toBe(10);
    expect(parseLimit("500")).toBe(MAX_PAGE_SIZE);
  });
});

describe("parseOffset", () => {
  it("is zero unless given a positive integer", () => {
    for (const raw of [undefined, "", "abc", "-1", "0", "1.5"]) {
      expect(parseOffset(raw)).toBe(0);
    }
    expect(parseOffset("40")).toBe(40);
  });
});

describe("parseSearch", () => {
  it("trims, and returns null when empty or not a string", () => {
    expect(parseSearch("  rest  ")).toBe("rest");
    expect(parseSearch("   ")).toBeNull();
    expect(parseSearch(undefined)).toBeNull();
    expect(parseSearch(["a"])).toBeNull();
  });

  it("caps the length instead of rejecting", () => {
    expect(parseSearch("x".repeat(500))).toHaveLength(MAX_SEARCH_LENGTH);
  });
});
