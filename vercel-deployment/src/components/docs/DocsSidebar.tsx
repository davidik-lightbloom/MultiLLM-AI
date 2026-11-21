"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { DOCS_NAV } from "@/lib/docsNav";

export default function DocsSidebar() {
  const pathname = usePathname();

  return (
    <nav aria-label="Documentation" className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible pb-2 lg:pb-0">
      <p className="hidden lg:block text-xs font-semibold uppercase tracking-wider text-ink-400 mb-2 px-3">
        Documentation
      </p>
      {DOCS_NAV.map((item) => {
        const active = item.href === "/docs" ? pathname === "/docs" : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm transition-colors ${
              active
                ? "bg-ink-100 text-ink-700 font-medium"
                : "text-ink-500 hover:bg-ink-50 hover:text-ink-700"
            }`}
          >
            {item.title}
          </Link>
        );
      })}
    </nav>
  );
}
