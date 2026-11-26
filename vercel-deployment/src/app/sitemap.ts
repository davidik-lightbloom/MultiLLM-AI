import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/siteUrl";
import { DOCS_NAV } from "@/lib/docsNav";
import { TOOLS } from "@/lib/tools";

// Only publicly useful, indexable pages belong here. Notably absent:
//   /login, /forgot-password, /reset-password -- auth forms with no search
//     value, and ones you actively don't want ranking for brand queries.
//   /team/accept -- carries a single-use invite token in the query string;
//     crawling it would burn real invites.
//   /dashboard/*, /api/* -- already disallowed in robots.ts.
// A sitemap listing URLs on a different host than the one serving it is
// discarded wholesale by Google, which is why these are built from SITE_URL
// rather than a hardcoded origin (see lib/siteUrl.ts).
const ROUTES: { path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"] }[] = [
  { path: "", priority: 1.0, changeFrequency: "weekly" },
  { path: "/pricing", priority: 0.8, changeFrequency: "weekly" },
  ...DOCS_NAV.map((item) => ({
    path: item.href,
    priority: item.href === "/docs" ? 0.7 : 0.6,
    changeFrequency: "monthly" as const,
  })),
  { path: "/tools", priority: 0.7, changeFrequency: "monthly" },
  ...TOOLS.map((tool) => ({
    path: `/tools/${tool.slug}`,
    priority: 0.6,
    changeFrequency: "monthly" as const,
  })),
  { path: "/tools/check", priority: 0.6, changeFrequency: "monthly" },
  { path: "/privacy", priority: 0.4, changeFrequency: "monthly" },
  { path: "/legal/subprocessors", priority: 0.3, changeFrequency: "monthly" },
  { path: "/test-results", priority: 0.3, changeFrequency: "monthly" },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return ROUTES.map(({ path, priority, changeFrequency }) => ({
    url: `${SITE_URL}${path}`,
    lastModified,
    changeFrequency,
    priority,
  }));
}
