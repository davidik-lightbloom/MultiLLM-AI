"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Copy, Link2, Search } from "lucide-react";
import { toast } from "react-hot-toast";
import { useAuth } from "@/components/auth/AuthProvider";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import DashboardHeader from "@/components/layout/dashboard-header";
import ConsensusPanel from "@/components/query/ConsensusPanel";
import { formatScore, type Candidate } from "@/lib/consensus";
import { shareLinksEnabled } from "@/lib/shareLinks";

interface QuerySummary {
  id: string;
  prompt: string;
  top_provider: string;
  confidence_score: number;
  latency_ms: number;
  estimated_cost_usd: number;
  created_at: string;
}

interface QueryDetail {
  id: string;
  prompt: string;
  answer: string;
  candidates: Candidate[];
  /** Token of the public link, or null when not shared. Only present with sharing on. */
  share_token: string | null;
}

type DetailState = QueryDetail | "loading" | "error";

const PAGE_SIZE = 20;

const formatDate = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

// Costs are fractions of a cent, so toFixed(2) would show "$0.00" for all of them.
const formatCost = (usd: number) => (usd > 0 && usd < 0.0001 ? "<$0.0001" : `$${usd.toFixed(4)}`);

async function fetchPage(offset: number, term: string): Promise<{ queries: QuerySummary[]; has_more: boolean }> {
  const params = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(offset) });
  if (term) params.set("q", term);
  const res = await fetch(`/api/queries?${params}`);
  if (!res.ok) throw new Error(`Couldn't load history (${res.status})`);
  return res.json();
}

export default function HistoryPage() {
  const { user } = useAuth();
  const userId = user?.id || "";

  const [search, setSearch] = useState("");
  const [term, setTerm] = useState(""); // `search`, debounced
  const [items, setItems] = useState<QuerySummary[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [details, setDetails] = useState<Record<string, DetailState>>({});

  // Debounce the search box so typing doesn't fire a request per keystroke.
  useEffect(() => {
    const timer = setTimeout(() => setTerm(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  // (Re)load the first page whenever the signed-in user or the search term changes.
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const page = await fetchPage(0, term);
        if (cancelled) return;
        setItems(page.queries);
        setHasMore(page.has_more);
      } catch (e) {
        if (!cancelled) setError((e as Error).message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, term]);

  const loadMore = useCallback(async () => {
    setLoadingMore(true);
    try {
      const page = await fetchPage(items.length, term);
      setItems((prev) => [...prev, ...page.queries]);
      setHasMore(page.has_more);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoadingMore(false);
    }
  }, [items.length, term]);

  const toggle = async (id: string) => {
    if (openId === id) {
      setOpenId(null);
      return;
    }
    setOpenId(id);
    if (details[id] && details[id] !== "error") return; // already fetched
    setDetails((prev) => ({ ...prev, [id]: "loading" }));
    try {
      const res = await fetch(`/api/queries/${id}`);
      if (!res.ok) throw new Error(String(res.status));
      const json = await res.json();
      setDetails((prev) => ({
        ...prev,
        [id]: {
          id,
          prompt: json.prompt,
          answer: json.answer,
          candidates: json.candidates ?? [],
          share_token: json.share_token ?? null,
        },
      }));
    } catch {
      setDetails((prev) => ({ ...prev, [id]: "error" }));
    }
  };

  const copy = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`Copied ${what}`);
    } catch {
      toast.error("Couldn't copy to the clipboard");
    }
  };

  const setShareToken = (id: string, share_token: string | null) =>
    setDetails((prev) => {
      const current = prev[id];
      return current && typeof current === "object" ? { ...prev, [id]: { ...current, share_token } } : prev;
    });

  const shareLink = (token: string) => `${window.location.origin}/share/${token}`;

  const share = async (id: string) => {
    // Sharing publishes the prompt as well as the answer, so say so first.
    if (
      !window.confirm(
        "Anyone with the link will be able to read this prompt and its answer, without signing in. You can stop sharing at any time. Continue?"
      )
    ) {
      return;
    }
    try {
      const res = await fetch(`/api/queries/${id}/share`, { method: "POST" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(res.status === 503 ? "Sharing isn't available yet." : json.error || "Couldn't create the link.");
      }
      setShareToken(id, json.token);
      await navigator.clipboard.writeText(shareLink(json.token)).catch(() => {});
      toast.success("Link created and copied");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const unshare = async (id: string) => {
    try {
      const res = await fetch(`/api/queries/${id}/share`, { method: "DELETE" });
      if (!res.ok) throw new Error("Couldn't stop sharing. Please try again.");
      setShareToken(id, null);
      toast.success("No longer shared");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const searching = term !== "";

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-ink-50">
        <DashboardHeader />
        <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="mb-6">
            <h1 className="text-2xl font-semibold tracking-tight text-ink-700">History</h1>
            <p className="mt-1 text-sm text-ink-500">
              Every query you ran while signed in or through the API, newest first.
            </p>
          </div>

          <div className="relative mb-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search your prompts"
              aria-label="Search your prompts"
              className="w-full rounded-lg border border-ink-200 bg-white py-2.5 pl-9 pr-3 text-sm text-ink-700 placeholder:text-ink-400"
            />
          </div>

          {error && (
            <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}

          {loading ? (
            <p className="py-16 text-center text-sm text-ink-500">Loading history…</p>
          ) : items.length === 0 ? (
            <div className="surface p-10 text-center">
              <p className="font-medium text-ink-700">
                {searching ? `No queries match “${term}”.` : "No saved queries yet."}
              </p>
              {!searching && (
                <p className="mt-1 text-sm text-ink-500">
                  Ask something on the{" "}
                  <Link href="/" className="text-ink-700 underline underline-offset-2">
                    home page
                  </Link>{" "}
                  or call the API, and it will show up here.
                </p>
              )}
            </div>
          ) : (
            <ul className="space-y-2">
              {items.map((item) => {
                const open = openId === item.id;
                const detail = details[item.id];
                return (
                  <li key={item.id} className="surface overflow-hidden">
                    <button
                      type="button"
                      onClick={() => toggle(item.id)}
                      aria-expanded={open}
                      className="block w-full px-4 py-3 text-left hover:bg-ink-50"
                    >
                      <p className="line-clamp-2 text-sm font-medium text-ink-700">{item.prompt}</p>
                      <p className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 font-mono text-xs text-ink-500">
                        <span>{formatDate(item.created_at)}</span>
                        <span>{item.top_provider}</span>
                        <span title="Top candidate's score">{formatScore(item.confidence_score)}</span>
                        <span>{(item.latency_ms / 1000).toFixed(1)}s</span>
                        <span title="Estimated provider cost">{formatCost(item.estimated_cost_usd)}</span>
                      </p>
                    </button>

                    {open && (
                      <div className="border-t border-ink-200 p-4">
                        {detail === "loading" || detail === undefined ? (
                          <p className="text-sm text-ink-500">Loading…</p>
                        ) : detail === "error" ? (
                          <p role="alert" className="text-sm text-red-700">
                            Couldn&apos;t load this query. Close it and try again.
                          </p>
                        ) : (
                          <>
                            <div className="prose prose-neutral max-w-none">
                              <ReactMarkdown remarkPlugins={[remarkGfm]}>{detail.answer}</ReactMarkdown>
                            </div>
                            <div className="mt-4 flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => copy(detail.answer, "answer")}
                                className="btn-secondary px-3 py-1.5"
                              >
                                <Copy className="h-4 w-4" />
                                Copy answer
                              </button>
                              <button
                                type="button"
                                onClick={() => copy(detail.id, "query id")}
                                title="The id you can pass to GET /api/queries/{id}"
                                className="btn-secondary px-3 py-1.5 font-mono text-xs"
                              >
                                <Copy className="h-3.5 w-3.5" />
                                {detail.id.slice(0, 8)}…
                              </button>
                              {shareLinksEnabled() &&
                                (detail.share_token ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => copy(shareLink(detail.share_token!), "share link")}
                                      className="btn-secondary px-3 py-1.5"
                                    >
                                      <Link2 className="h-4 w-4" />
                                      Copy share link
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => unshare(detail.id)}
                                      className="btn-secondary px-3 py-1.5"
                                    >
                                      Stop sharing
                                    </button>
                                  </>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => share(detail.id)}
                                    className="btn-secondary px-3 py-1.5"
                                  >
                                    <Link2 className="h-4 w-4" />
                                    Share
                                  </button>
                                ))}
                            </div>
                            <ConsensusPanel candidates={detail.candidates} failures={[]} routing={null} />
                          </>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          {hasMore && !loading && (
            <div className="mt-6 text-center">
              <button type="button" onClick={loadMore} disabled={loadingMore} className="btn-secondary">
                {loadingMore ? "Loading…" : "Load more"}
              </button>
            </div>
          )}
        </main>
      </div>
    </ProtectedRoute>
  );
}
