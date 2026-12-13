"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Zap, BarChart2, Key, Briefcase, Shield, Clock, Sparkles, History, ExternalLink } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/components/auth/AuthProvider";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import DashboardHeader from "@/components/layout/dashboard-header";
import { TIERS as SUBSCRIPTION_TIERS, formatPrice, type PlanId } from "@/lib/pricing";
import { EmptyState } from "@/components/ui/empty-state";

const quickActions = [
  { label: "New Ensemble Query", href: "/", icon: Zap, color: "bg-ink-600 hover:bg-ink-700" },
  { label: "Generate API Key", href: "/dashboard/api-keys", icon: Key, color: "bg-blue-600 hover:bg-blue-700" },
  { label: "Client Projects", href: "/dashboard/projects", icon: Briefcase, color: "bg-emerald-600 hover:bg-emerald-700" },
  { label: "View Analytics", href: "/dashboard/analytics", icon: BarChart2, color: "bg-orange-600 hover:bg-orange-700" },
];

interface Totals {
  totalQueries: number;
  avgAccuracy: number;
  totalCarbonSaved: number;
  avgLatencyMs: number;
}

interface RecentQuery {
  id: string;
  prompt: string;
  top_provider: string | null;
  confidence_score: number | null;
  latency_ms: number | null;
  estimated_cost_usd: number | null;
  created_at: string;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const userId = user?.id || "";
  const [totals, setTotals] = useState<Totals>({ totalQueries: 0, avgAccuracy: 0, totalCarbonSaved: 0, avgLatencyMs: 0 });
  const [recentQueries, setRecentQueries] = useState<RecentQuery[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!userId) return;
    (async () => {
      try {
        const [analyticsRes, queriesRes] = await Promise.all([
          fetch("/api/analytics"),
          fetch("/api/queries?limit=5"),
        ]);
        const [analyticsJson, queriesJson] = await Promise.all([
          analyticsRes.json(),
          queriesRes.json(),
        ]);
        if (analyticsJson.totals) setTotals(analyticsJson.totals);
        if (queriesJson.queries) setRecentQueries(queriesJson.queries);
      } catch {
        // leave defaults
      } finally {
        setLoaded(true);
      }
    })();
  }, [userId]);

  const isNewUser = loaded && totals.totalQueries === 0;

  const stats = [
    { label: "Queries This Month", value: totals.totalQueries.toLocaleString(), icon: Zap, color: "text-ink-600", bg: "bg-ink-100" },
    { label: "Avg Latency", value: `${(totals.avgLatencyMs / 1000).toFixed(2)}s`, icon: Clock, color: "text-blue-600", bg: "bg-blue-100" },
    { label: "CO₂ Saved", value: `${totals.totalCarbonSaved}g`, icon: Shield, color: "text-emerald-600", bg: "bg-emerald-100" },
    { label: "Ensemble Accuracy", value: `${totals.avgAccuracy}%`, icon: BarChart2, color: "text-orange-600", bg: "bg-orange-100" },
  ];

  const userPlan = (user?.profile?.plan || "free") as PlanId;
  const userRank = SUBSCRIPTION_TIERS.findIndex((t) => t.id === userPlan);
  const currentFeatures = SUBSCRIPTION_TIERS[userRank]?.features ?? [];

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-slate-50">
        <DashboardHeader />

        {/* Main Content */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Welcome Section */}
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mb-8"
          >
            <div className="panel-dark rounded-2xl p-8">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                <div>
                  <h1 className="text-3xl font-bold mb-2">Welcome back, {user?.user_metadata?.name || user?.profile?.name || "Developer"}</h1>
                  <p className="text-[#a1a1a1] text-lg">
                    Your Multi-LLM ensemble is ready. What will you ask today?
                  </p>
                </div>
                <Link
                  href="/"
                  className="bg-white text-ink-600 hover:bg-ink-50 px-6 py-3 rounded-xl font-semibold transition-colors flex items-center gap-2"
                >
                  <Zap className="w-5 h-5" />
                  Run Ensemble Query
                </Link>
              </div>
            </div>
          </motion.section>

          {/* Stats Grid */}
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="mb-8"
          >
            {isNewUser ? (
              <div className="bg-white rounded-xl shadow-sm border border-slate-100">
                <EmptyState
                  icon={Sparkles}
                  title="No queries yet"
                  description="Ask your first question and MultiLLM will run it across every connected model, score the candidates, and show you the best answer."
                  actionHref="/#try-it"
                  actionLabel="Ask your first question"
                />
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {stats.map((stat, index) => (
                  <motion.div
                    key={stat.label}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.2 + index * 0.1 }}
                    className="bg-white rounded-xl shadow-sm p-6 border border-slate-100"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div className={`${stat.bg} p-3 rounded-xl`}>
                        <stat.icon className={`w-6 h-6 ${stat.color}`} />
                      </div>
                    </div>
                    <p className="text-3xl font-bold text-slate-900">{stat.value}</p>
                    <p className="text-sm text-slate-500 mt-1">{stat.label}</p>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.section>

          {/* Recent Queries */}
          {loaded && recentQueries.length > 0 && (
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.15 }}
              className="mb-8"
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-bold text-slate-900">Recent Queries</h2>
                <Link
                  href="/dashboard/history"
                  className="text-sm text-ink-600 hover:text-ink-700 flex items-center gap-1"
                >
                  View all <History className="h-4 w-4" />
                </Link>
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
                <ul className="divide-y divide-slate-100">
                  {recentQueries.map((q) => (
                    <li key={q.id} className="p-4 hover:bg-slate-50 transition-colors">
                      <div className="flex items-start gap-3">
                        <div className="flex-1 min-w-0">
                          <p className="text-slate-900 truncate font-medium">{q.prompt}</p>
                          <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                            <span className="font-mono">{q.top_provider || "—"}</span>
                            {q.confidence_score !== null && (
                              <span>Confidence: {(q.confidence_score * 100).toFixed(0)}%</span>
                            )}
                            {q.latency_ms !== null && <span>{(q.latency_ms / 1000).toFixed(2)}s</span>}
                            {q.estimated_cost_usd !== null && q.estimated_cost_usd > 0 && (
                              <span>${q.estimated_cost_usd.toFixed(4)}</span>
                            )}
                            <time dateTime={q.created_at} className="whitespace-nowrap">
                              {new Date(q.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                            </time>
                          </div>
                        </div>
                        <Link
                          href="/dashboard/history"
                          className="shrink-0 text-ink-500 hover:text-ink-700"
                          title="View details"
                        >
                          <ExternalLink className="h-5 w-5" />
                        </Link>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </motion.section>
          )}

          {/* Quick Actions */}
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mb-8"
          >
            <h2 className="text-2xl font-bold text-slate-900 mb-6">Quick Actions</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {quickActions.map((action, index) => (
                <motion.a
                  key={action.label}
                  href={action.href}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.3 + index * 0.1 }}
                  whileHover={{ scale: 1.02 }}
                  className="bg-white rounded-xl shadow-sm p-6 border border-slate-100 hover:shadow-md transition-all flex items-center gap-4"
                >
                  <div className={`${action.color} p-3 rounded-xl text-white`}>
                    <action.icon className="w-6 h-6" />
                  </div>
                  <span className="font-medium text-slate-900">{action.label}</span>
                </motion.a>
              ))}
            </div>
          </motion.section>

          {/* Subscription Tier */}
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <h2 className="text-2xl font-bold text-slate-900 mb-6">Your Plan</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {SUBSCRIPTION_TIERS.map((tier) => {
                const isCurrent = tier.id === userPlan;
                const isUpgrade = SUBSCRIPTION_TIERS.findIndex((t) => t.id === tier.id) > userRank;

                return (
                  <motion.div
                    key={tier.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.4 }}
                    className={`relative rounded-2xl p-6 border-2 transition-all ${
                      isCurrent
                        ? "border-ink-500 bg-ink-50 shadow-lg shadow-ink-100"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    {isCurrent && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-ink-600 text-white px-3 py-1 rounded-full text-sm font-medium">
                        Current Plan
                      </div>
                    )}
                    <div className="text-center mb-6">
                      <h3 className="text-2xl font-bold text-slate-900">{tier.name}</h3>
                      <div className="flex items-center justify-center gap-1 mt-2">
                        <span className="text-4xl font-bold text-slate-900">{formatPrice(tier.price)}</span>
                        <span className="text-slate-500 mt-4">/month</span>
                      </div>
                    </div>
                    <ul className="space-y-3 mb-6">
                      {tier.features.map((feature) => {
                        // Features of a higher tier that the user's plan lacks are
                        // greyed out; the current and lower tiers are already theirs.
                        const locked = isUpgrade && !currentFeatures.includes(feature);

                        return (
                          <li
                            key={feature}
                            className={`flex items-start gap-2 ${locked ? "text-slate-400" : "text-slate-600"}`}
                          >
                            <span aria-hidden className={`w-5 shrink-0 ${locked ? "text-slate-300" : "text-ink-600"}`}>
                              {locked ? "–" : "✓"}
                            </span>
                            <span>
                              {feature}
                              {locked && <span className="sr-only"> (not included in your plan)</span>}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                    <Link
                      href="/dashboard/billing"
                      className={`block text-center w-full py-3 rounded-xl font-semibold transition-colors ${
                        isCurrent
                          ? "bg-slate-200 text-slate-600 cursor-not-allowed pointer-events-none"
                          : "bg-ink-600 text-white hover:bg-ink-700"
                      }`}
                    >
                      {isCurrent ? "Current Plan" : tier.price === 0 ? "Manage Plan" : "Upgrade"}
                    </Link>
                  </motion.div>
                );
              })}
            </div>
            <p className="text-center text-xs text-slate-400 mt-6">Prices exclude VAT.</p>
          </motion.section>
        </main>
      </div>
    </ProtectedRoute>
  );
}
