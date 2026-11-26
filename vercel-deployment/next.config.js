// NEXT_PUBLIC_CONTACT_EMAIL backs every billing/pricing mailto CTA and the
// footer -- there is no payment processor, so this address is the entire
// upgrade/downgrade/cancellation/support path. Shipping a real production
// deploy without it set (previously silently falling back to
// "sales@example.com") means those links go nowhere real. Only a genuine
// Vercel production build is blocked here -- CI, local dev, and preview
// deploys don't set VERCEL_ENV=production, so they're unaffected.
if (process.env.VERCEL_ENV === "production" && !process.env.NEXT_PUBLIC_CONTACT_EMAIL) {
  throw new Error(
    "NEXT_PUBLIC_CONTACT_EMAIL must be set for a production build -- it's the only contact path for billing (no payment processor). Set it in the Vercel project's production environment variables."
  );
}

// There is no demo mode. A production build without a real backend would
// serve a site that cannot sign anyone in (and previously would have faked it),
// so refuse to build one. Preview/dev/CI builds are unaffected (CI builds with
// placeholder values); anything that touches the database throws
// BackendNotConfiguredError at runtime if a variable is missing. Set
// MULTILLM_REQUIRE_BACKEND=1 to apply the same check to any build.
const MISSING_BACKEND_ENV = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"].filter(
  (name) => !process.env[name],
);
if ((process.env.VERCEL_ENV === "production" || process.env.MULTILLM_REQUIRE_BACKEND === "1") && MISSING_BACKEND_ENV.length) {
  throw new Error(
    `Backend not configured: ${MISSING_BACKEND_ENV.join(", ")} must be set for a production build. MultiLLM has no demo mode.`,
  );
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Turbopack (default since Next 16) walks up for the nearest lockfile to
  // infer the workspace root, and picks up an unrelated package-lock.json
  // higher up this machine's directory tree outside the git repo -- pin it
  // explicitly instead.
  turbopack: {
    root: __dirname,
  },
  // OpenAI SDKs are pointed at a base URL and append /chat/completions and
  // /models to it, so the public API must live at /v1/*. App Router claims
  // /api/* for route handlers, hence the real files are under /api/v1/.
  async rewrites() {
    return [{ source: "/v1/:path*", destination: "/api/v1/:path*" }];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
          },
        ],
      },
    ];
  },
};

// @sentry/nextjs v11 moved the build-time config helper to this subpath --
// it's no longer re-exported from the package root.
const { withSentryConfig } = require("@sentry/nextjs/config");

// org/project/authToken are read from SENTRY_ORG/SENTRY_PROJECT/
// SENTRY_AUTH_TOKEN env vars automatically (set by the Vercel Marketplace
// Sentry integration) -- no need to pass them here. Source map upload is a
// webpack-only feature of this plugin; under Turbopack (Next 16's default
// bundler) it no-ops, so errors still report without mapped stack traces
// until Sentry's Turbopack support lands -- see src/instrumentation.ts and
// src/instrumentation-client.ts for the actual error-capture wiring.
module.exports = withSentryConfig(nextConfig, {
  silent: !process.env.CI,
  widenClientFileUpload: true,
});
