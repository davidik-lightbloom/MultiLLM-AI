import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/siteUrl";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/dashboard",
          "/api",
          // Single-use invite tokens live in this page's query string --
          // a crawler following one would consume a real invite.
          "/team/accept",
          // Auth flows: no search value, and reset links are tokenised.
          "/reset-password",
          "/forgot-password",
        ],
      },
    ],
    // Must be on the same host this robots.txt is served from, or Search
    // Console reports the sitemap as unreachable/invalid. See lib/siteUrl.ts.
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
