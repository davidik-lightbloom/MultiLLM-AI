// SITE_URL is resolved once at module load, so each case re-imports the module
// with a different environment rather than calling a function.
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

async function loadSiteUrl(env: Record<string, string | undefined>) {
  vi.resetModules();
  for (const [key, value] of Object.entries(env)) {
    if (value === undefined) vi.stubEnv(key, "");
    else vi.stubEnv(key, value);
  }
  return import("./siteUrl");
}

describe("SITE_URL resolution", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "");
    vi.stubEnv("NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION", "");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("prefers an explicit NEXT_PUBLIC_SITE_URL", async () => {
    const { SITE_URL } = await loadSiteUrl({
      NEXT_PUBLIC_SITE_URL: "https://www.example.com",
      VERCEL_PROJECT_PRODUCTION_URL: "ignored.vercel.app",
    });
    expect(SITE_URL).toBe("https://www.example.com");
  });

  it("strips trailing slashes so joined paths never double up", async () => {
    // `${SITE_URL}/pricing` with a trailing slash would emit a //pricing URL,
    // which Google treats as a separate (404-ing) address.
    const { SITE_URL } = await loadSiteUrl({ NEXT_PUBLIC_SITE_URL: "https://www.example.com///" });
    expect(SITE_URL).toBe("https://www.example.com");
  });

  it("falls back to Vercel's production domain and adds a scheme", async () => {
    // VERCEL_PROJECT_PRODUCTION_URL is injected without a protocol.
    const { SITE_URL } = await loadSiteUrl({ VERCEL_PROJECT_PRODUCTION_URL: "multillm.vercel.app" });
    expect(SITE_URL).toBe("https://multillm.vercel.app");
  });

  it("falls back to the production domain when nothing is configured", async () => {
    const { SITE_URL } = await loadSiteUrl({});
    expect(SITE_URL).toBe("https://www.multillm.link");
  });

  it("produces an origin that new URL() accepts, since metadataBase requires one", async () => {
    const { SITE_URL } = await loadSiteUrl({});
    expect(() => new URL(SITE_URL)).not.toThrow();
  });
});

describe("GOOGLE_SITE_VERIFICATION", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION", "");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("is undefined when unset, so no empty meta tag is rendered", async () => {
    const { GOOGLE_SITE_VERIFICATION } = await loadSiteUrl({});
    expect(GOOGLE_SITE_VERIFICATION).toBeUndefined();
  });

  it("is undefined when set to whitespace only", async () => {
    // An empty content="" tag reads to Google as a failed verification rather
    // than an absent one.
    const { GOOGLE_SITE_VERIFICATION } = await loadSiteUrl({
      NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION: "   ",
    });
    expect(GOOGLE_SITE_VERIFICATION).toBeUndefined();
  });

  it("passes a configured token through", async () => {
    const { GOOGLE_SITE_VERIFICATION } = await loadSiteUrl({
      NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION: "abc123token",
    });
    expect(GOOGLE_SITE_VERIFICATION).toBe("abc123token");
  });
});
