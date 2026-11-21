// The one list of documentation pages. The sidebar, the sitemap and the
// "every nav entry has a page" test (docsNav.test.ts) all read from here, so
// adding a page means adding it in exactly one place.

export interface DocsNavItem {
  href: string;
  title: string;
  summary: string;
}

export const DOCS_NAV: DocsNavItem[] = [
  {
    href: "/docs",
    title: "Quickstart",
    summary: "Make your first request in under two minutes.",
  },
  {
    href: "/docs/openai-compat",
    title: "OpenAI compatibility",
    summary: "Use existing OpenAI SDKs and tools by changing the baseURL.",
  },
  {
    href: "/docs/authentication",
    title: "Authentication",
    summary: "API keys, who gets billed, and what an unknown key does.",
  },
  {
    href: "/docs/api",
    title: "Query API",
    summary: "Every request field and response field of POST /api/query.",
  },
  {
    href: "/docs/streaming",
    title: "Streaming",
    summary: "Receive the answer token by token over server-sent events.",
  },
  {
    href: "/docs/history",
    title: "History & traces",
    summary: "Look up a saved query by id and list your query history.",
  },
  {
    href: "/docs/errors",
    title: "Errors & limits",
    summary: "Status codes, rate limits and how credits are spent.",
  },
  {
    href: "/docs/guides",
    title: "Guides",
    summary: "Fast vs Deep, privacy, local-only mode, projects and teams.",
  },
];
