/**
 * The canonical public origin of this deployment.
 *
 * This used to be a string literal copy-pasted into three files
 * (layout.tsx's metadataBase, sitemap.ts, robots.ts), all pinned to
 * https://multillm-three.vercel.app while the customer-facing domain in
 * scripts/pilot-account.mjs was multillm.link. That combination quietly
 * breaks search indexing in two ways:
 *
 *   1. A sitemap served from multillm.link that lists multillm-three.vercel.app
 *      URLs is cross-host, and Google discards cross-host entries -- the
 *      sitemap reports zero usable URLs.
 *   2. metadataBase resolves every canonical/OpenGraph URL to the vercel.app
 *      origin, so the throwaway preview domain is advertised as canonical and
 *      competes with the real domain for the same content.
 *
 * Resolution order:
 *   1. NEXT_PUBLIC_SITE_URL -- set this per-environment in Vercel. Production
 *      should be the apex/www domain you actually verify in Search Console.
 *   2. VERCEL_PROJECT_PRODUCTION_URL -- injected by Vercel, the project's
 *      stable production domain (no scheme), so a deploy that forgets the
 *      explicit var still points somewhere real rather than at a hardcoded
 *      literal that may be years stale.
 *   3. The production domain below, as a last resort for local dev.
 *
 * Deliberately NOT VERCEL_URL: that is the per-deployment immutable URL
 * (unique per build), which would make canonicals and sitemap entries churn
 * on every single deploy.
 */
const FALLBACK_SITE_URL = "https://www.multillm.link";

function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");

  const vercelProduction = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProduction) {
    const withScheme = /^https?:\/\//.test(vercelProduction)
      ? vercelProduction
      : `https://${vercelProduction}`;
    return withScheme.replace(/\/+$/, "");
  }

  return FALLBACK_SITE_URL;
}

export const SITE_URL = resolveSiteUrl();

/**
 * Google Search Console's HTML-tag verification token (the `content` value of
 * its <meta name="google-site-verification">), if one is configured. Returning
 * undefined omits the tag entirely rather than rendering an empty one, which
 * Google treats as a failed verification.
 */
export const GOOGLE_SITE_VERIFICATION =
  process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim() || undefined;
