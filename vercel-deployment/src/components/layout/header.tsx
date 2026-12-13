"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import ThemeToggle from "@/components/layout/ThemeToggle";

const NAV_LINKS = [
  { href: "/tools", label: "Tools" },
  { href: "/docs", label: "Docs" },
  { href: "/pricing", label: "Pricing" },
];

export default function Header() {
  const pathname = usePathname();
  const { user } = useAuth();

  if (pathname.startsWith("/dashboard")) {
    return null;
  }

  return (
    <header className="sticky top-0 z-40 border-b border-ink-200 bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-8">
          <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight text-ink-700">
            <span
              aria-hidden
              className="flex h-6 w-6 items-center justify-center rounded-md bg-ink-700 font-mono text-[11px] font-bold text-white"
            >
              M
            </span>
            MultiLLM
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-1 sm:flex">
            {NAV_LINKS.map((link) => {
              const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
                    active ? "text-ink-700" : "text-ink-500 hover:text-ink-700"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          {/* Tools/Docs stay reachable on phones, where the nav above is hidden.
              Docs drops out below 360px so the row never outgrows the screen. */}
          <Link href="/tools" className="px-2 py-1.5 text-sm text-ink-500 hover:text-ink-700 sm:hidden">
            Tools
          </Link>
          <Link href="/docs" className="hidden px-2 py-1.5 text-sm text-ink-500 hover:text-ink-700 min-[360px]:inline-block sm:hidden">
            Docs
          </Link>
          <ThemeToggle />
          {user ? (
            <>
              <Link href="/dashboard" className="btn-primary">
                Dashboard
              </Link>
            </>
          ) : (
            <>
              <Link href="/login" className="hidden px-3 py-1.5 text-sm text-ink-500 hover:text-ink-700 sm:inline-block">
                Sign in
              </Link>
              <Link href="/#try-it" className="btn-primary">
                Try with your keys
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
