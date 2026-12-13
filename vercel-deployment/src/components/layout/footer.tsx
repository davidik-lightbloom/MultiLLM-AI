"use client";

import Link from "next/link";
import { CONTACT_EMAIL } from "@/lib/contact";

const COLUMNS: { title: string; links: { href: string; label: string; external?: boolean }[] }[] = [
  {
    title: "Product",
    links: [
      { href: "/#try-it", label: "Try it" },
      { href: "/tools", label: "Tools" },
      { href: "/pricing", label: "Pricing" },
      { href: "/dashboard", label: "Dashboard" },
    ],
  },
  {
    title: "Developers",
    links: [
      { href: "/docs", label: "Quickstart" },
      { href: "/docs/api", label: "Query API" },
      { href: "/docs/streaming", label: "Streaming" },
      { href: "/docs/errors", label: "Errors & limits" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: `mailto:${CONTACT_EMAIL}`, label: "Contact", external: true },
      { href: "/terms", label: "Terms" },
      { href: "/privacy", label: "Privacy" },
      { href: "/legal/subprocessors", label: "Subprocessors" },
      { href: "/legal/dpa", label: "Draft DPA" },
      { href: "/test-results", label: "Test results" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="border-t border-ink-200 bg-ink-50">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div>
            <p className="flex items-center gap-2 font-semibold tracking-tight text-ink-700">
              <span
                aria-hidden
                className="flex h-6 w-6 items-center justify-center rounded-md bg-ink-700 font-mono text-[11px] font-bold text-white"
              >
                M
              </span>
              MultiLLM
            </p>
            <p className="mt-3 max-w-xs text-sm text-ink-500">
              One answer from several models. If one provider goes down, the rest keep answering.
            </p>
          </div>
          {COLUMNS.map((column) => (
            <div key={column.title}>
              <p className="eyebrow mb-3">{column.title}</p>
              <ul className="space-y-2 text-sm">
                {column.links.map((link) => (
                  <li key={link.label}>
                    {link.external ? (
                      <a href={link.href} className="text-ink-500 transition-colors hover:text-ink-700">
                        {link.label}
                      </a>
                    ) : (
                      <Link href={link.href} className="text-ink-500 transition-colors hover:text-ink-700">
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-10 border-t border-ink-200 pt-6 text-xs text-ink-500">
          © {new Date().getFullYear()} MultiLLM. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
