"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import CreditsMeter from "@/components/layout/CreditsMeter";

const NAV_LINKS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/dashboard/history", label: "History" },
  { href: "/dashboard/projects", label: "Client Projects" },
  { href: "/dashboard/api-keys", label: "API Keys" },
  { href: "/dashboard/analytics", label: "Analytics" },
  { href: "/dashboard/team", label: "Team" },
  // Training isn't linked here -- there's no working training backend in
  // production (see vercel-deployment/training-job-disabled/DISABLED.md).
  // The page itself still exists at /dashboard/training with an honest
  // "coming soon" state, for anyone who navigates there directly.
  { href: "/dashboard/billing", label: "Billing" },
  { href: "/dashboard/settings", label: "Settings" },
];

export default function DashboardHeader() {
  const { user, logout, demoMode } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    await logout();
    router.push("/");
    router.refresh();
  };

  const isActive = (href: string) => (href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(href));
  const linkClass = (href: string) =>
    `whitespace-nowrap rounded-md px-2.5 py-1.5 text-sm transition-colors ${
      isActive(href) ? "bg-ink-100 font-medium text-ink-700" : "text-ink-500 hover:text-ink-700"
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-ink-200 bg-white/80 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-14 items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-6">
            <Link href="/dashboard" className="flex shrink-0 items-center gap-2 font-semibold tracking-tight text-ink-700">
              <span
                aria-hidden
                className="flex h-6 w-6 items-center justify-center rounded-md bg-ink-700 font-mono text-[11px] font-bold text-white"
              >
                M
              </span>
              MultiLLM
            </Link>
            {/* min-w-0 + overflow-x-auto: with this many links the nav can be
                wider than the space between the logo and the user block on a
                mid-size desktop. Without them flexbox squeezes the gap to 0
                and the last link runs into the badge; with them it scrolls. */}
            <nav aria-label="Dashboard" className="hidden min-w-0 items-center gap-0.5 overflow-x-auto md:flex">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={isActive(link.href) ? "page" : undefined}
                  className={linkClass(link.href)}
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {demoMode && (
              <span className="hidden items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700 sm:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                Demo
              </span>
            )}
            <span className="hidden text-sm capitalize text-ink-500 sm:inline">{user?.profile?.plan || "Free"}</span>
            <CreditsMeter />
            <div
              aria-hidden
              className="flex h-8 w-8 items-center justify-center rounded-full bg-ink-100 text-sm font-medium text-ink-700"
            >
              {user?.user_metadata?.name?.charAt(0).toUpperCase() || "U"}
            </div>
            <button
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out"
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-ink-500 transition-colors hover:bg-ink-100 hover:text-ink-700"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </div>

      {/* Below md the main nav above is hidden, which used to leave a phone
          with no way to move around the dashboard. A scrollable row fixes that
          without a menu's open/close state. */}
      <nav aria-label="Dashboard" className="overflow-x-auto border-t border-ink-200 md:hidden">
        <div className="flex gap-0.5 px-4 py-1.5">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive(link.href) ? "page" : undefined}
              className={linkClass(link.href)}
            >
              {link.label}
            </Link>
          ))}
        </div>
      </nav>
    </header>
  );
}
