import { existsSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";
import { DOCS_NAV } from "./docsNav";
import sitemap from "../app/sitemap";

const APP_DIR = join(__dirname, "..", "app");

describe("docs navigation", () => {
  it("has a page for every nav entry", () => {
    for (const item of DOCS_NAV) {
      expect(existsSync(join(APP_DIR, item.href, "page.tsx")), `${item.href} has no page.tsx`).toBe(true);
    }
  });

  it("lists each page once", () => {
    const hrefs = DOCS_NAV.map((item) => item.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });

  it("puts every docs page in the sitemap", () => {
    const urls = sitemap().map((entry) => entry.url);
    for (const item of DOCS_NAV) {
      expect(urls.some((url) => url.endsWith(item.href))).toBe(true);
    }
  });
});
