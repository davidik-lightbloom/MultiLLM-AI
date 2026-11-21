"use client";

import Link from "next/link";
import { useAuth } from "@/components/auth/AuthProvider";
import { describeCredits } from "@/lib/credits";

// How many credits the signed-in account has left. Renders nothing for a
// visitor with no profile, so it can sit in a header unconditionally.
export default function CreditsMeter() {
  const { user } = useAuth();
  const profile = user?.profile;
  if (!profile) return null;

  const status = describeCredits(profile.credits, profile.plan);
  const tone = status.empty ? "text-red-600" : status.low ? "text-amber-700" : "text-ink-500";
  const dot = status.empty ? "bg-red-500" : status.low ? "bg-amber-500" : "bg-emerald-500";

  return (
    <Link
      href="/dashboard/billing"
      title="Each query costs one credit. Credits reset every 30 days."
      className={`hidden items-center gap-1.5 whitespace-nowrap text-sm hover:text-ink-700 sm:inline-flex ${tone}`}
    >
      <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {status.label}
    </Link>
  );
}
