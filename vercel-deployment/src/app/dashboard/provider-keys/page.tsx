"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { KeyRound, Plus, Trash2, Shield, Clock, AlertTriangle, CheckCircle } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { toast } from "react-hot-toast";
import DashboardHeader from "@/components/layout/dashboard-header";

type Provider = "openai" | "gemini" | "mistral" | "groq" | "openrouter";

interface ProviderKeySummary {
  id: string;
  provider: Provider;
  label: string;
  name: string;
  usage_count: number;
  last_used_at: string | null;
  created_at: string;
}

const PROVIDER_OPTIONS: { value: Provider; label: string; help: string }[] = [
  { value: "openai", label: "OpenAI", help: "sk-..." },
  { value: "gemini", label: "Google Gemini", help: "AIza..." },
  { value: "mistral", label: "Mistral", help: "From console.mistral.ai" },
  { value: "groq", label: "Groq", help: "gsk_..." },
  { value: "openrouter", label: "OpenRouter", help: "sk-or-v1-..." },
];

export default function ProviderKeysPage() {
  const { user } = useAuth();
  const userId = user?.id || "";

  const [keys, setKeys] = useState<ProviderKeySummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [showConnectModal, setShowConnectModal] = useState(false);
  const [provider, setProvider] = useState<Provider>("openai");
  const [keyValue, setKeyValue] = useState("");
  const [keyName, setKeyName] = useState("");
  const [saving, setSaving] = useState(false);

  const loadKeys = async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const res = await fetch("/api/provider-keys");
      const data = await res.json();
      setKeys(data.keys || []);
    } catch {
      toast.error("Could not load your provider keys");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadKeys();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const connectedProviders = new Set(keys.map((k) => k.provider));

  const handleConnect = async () => {
    if (!keyValue.trim()) {
      toast.error("Paste your API key first");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/provider-keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider, key: keyValue.trim(), name: keyName.trim() || undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Request failed");

      toast.success(data.rotated ? "Key rotated" : "Provider connected");
      setShowConnectModal(false);
      setKeyValue("");
      setKeyName("");
      await loadKeys();
    } catch (err: any) {
      toast.error(err.message || "Failed to connect provider");
    } finally {
      setSaving(false);
    }
  };

  const disconnect = async (id: string, label: string) => {
    if (!confirm(`Disconnect your ${label} key? Queries will stop using it immediately.`)) return;
    try {
      const res = await fetch(`/api/provider-keys/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Request failed");
      setKeys((prev) => prev.filter((k) => k.id !== id));
      toast.success("Provider disconnected");
    } catch {
      toast.error("Failed to disconnect provider");
    }
  };

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-slate-50">
        <DashboardHeader />

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8"
          >
            <div>
              <h1 className="text-3xl font-bold text-slate-900">Provider Keys</h1>
              <p className="text-slate-600 mt-1">
                MultiLLM is bring-your-own-key: connect your own OpenAI, Gemini, Mistral, Groq, or
                OpenRouter key to run queries. Your key is encrypted at rest and only ever decrypted
                server-side for your own request.
              </p>
            </div>
            <button
              onClick={() => setShowConnectModal(true)}
              className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-xl font-semibold transition-colors flex items-center gap-2 whitespace-nowrap"
            >
              <Plus className="w-5 h-5" />
              Connect a Provider
            </button>
          </motion.div>

          {!loading && keys.length === 0 && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-8 p-6 bg-amber-50 border-2 border-amber-200 rounded-2xl flex items-start gap-3"
            >
              <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
              <div>
                <h3 className="font-semibold text-slate-900">No provider connected yet</h3>
                <p className="text-sm text-slate-600 mt-1">
                  Queries will fail until you connect at least one provider key, or switch to
                  Local-only mode in Settings, which needs no key at all.
                </p>
              </div>
            </motion.div>
          )}

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden"
          >
            {loading ? (
              <div className="p-12 text-center text-slate-500">Loading...</div>
            ) : keys.length === 0 ? (
              <div className="p-12 text-center">
                <KeyRound className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-slate-900 mb-2">No providers connected</h3>
                <p className="text-slate-500 mb-6">
                  Connect your own API key for any provider you'd like MultiLLM's ensemble to call.
                </p>
                <button
                  onClick={() => setShowConnectModal(true)}
                  className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-xl font-semibold transition-colors inline-flex items-center gap-2"
                >
                  <Plus className="w-5 h-5" />
                  Connect a Provider
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {keys.map((key) => (
                  <motion.div
                    key={key.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3 }}
                    className="p-6 hover:bg-slate-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                  >
                    <div className="flex items-center gap-4 flex-1 min-w-0">
                      <div className="p-3 rounded-xl bg-emerald-100">
                        <CheckCircle className="w-6 h-6 text-emerald-600" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-3">
                          <h3 className="font-semibold text-slate-900 truncate">{key.label}</h3>
                          <span className="px-2 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                            {key.name}
                          </span>
                        </div>
                        <p className="text-sm text-slate-500">Connected -- key stored encrypted, never shown again</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-6 sm:gap-8 text-sm text-slate-500">
                      <div className="flex items-center gap-1">
                        <Shield className="w-4 h-4" />
                        <span>{key.usage_count.toLocaleString()} queries</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        <span>Connected {formatDate(key.created_at)}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 sm:ml-auto">
                      <button
                        onClick={() => disconnect(key.id, key.label)}
                        className="p-2 rounded-lg hover:bg-red-50 text-red-500 transition-colors"
                        title="Disconnect"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mt-8 p-6 bg-slate-50 rounded-2xl text-sm text-slate-600"
          >
            <h3 className="text-lg font-semibold text-slate-900 mb-2 flex items-center gap-2">
              <Shield className="w-5 h-5 text-purple-600" />
              How your key is used
            </h3>
            <ul className="space-y-1 list-disc list-inside">
              <li>Your key is encrypted at rest and decrypted only for your own query, server-side.</li>
              <li>MultiLLM never calls a provider with anyone else's key, or a shared platform key.</li>
              <li>You're billed directly by the provider for your own usage -- MultiLLM doesn't mark it up.</li>
              <li>Disconnect a key any time; MultiLLM stops using it immediately.</li>
            </ul>
          </motion.div>
        </main>

        {showConnectModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowConnectModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white rounded-2xl p-6 w-full max-w-md"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 className="text-2xl font-bold text-slate-900 mb-4">Connect a Provider</h2>
              <p className="text-slate-600 mb-6">
                Your key is encrypted immediately and never shown again after you connect it.
              </p>

              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Provider</label>
                  <div className="grid grid-cols-2 gap-2">
                    {PROVIDER_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() => setProvider(opt.value)}
                        className={`p-3 rounded-xl text-left text-sm font-medium border-2 transition-colors ${
                          provider === opt.value
                            ? "border-purple-500 bg-purple-50 text-purple-700"
                            : "border-slate-200 hover:border-slate-300 text-slate-600"
                        }`}
                      >
                        <div className="font-semibold">{opt.label}</div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {connectedProviders.has(opt.value) ? "Connected -- will rotate" : opt.help}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="providerKey" className="block text-sm font-medium text-slate-700 mb-1">
                    API Key
                  </label>
                  <input
                    id="providerKey"
                    type="password"
                    value={keyValue}
                    onChange={(e) => setKeyValue(e.target.value)}
                    placeholder="Paste your key"
                    className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:border-purple-500 focus:ring-2 focus:ring-purple-200 transition-all font-mono text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="providerKeyName" className="block text-sm font-medium text-slate-700 mb-1">
                    Label (optional)
                  </label>
                  <input
                    id="providerKeyName"
                    type="text"
                    value={keyName}
                    onChange={(e) => setKeyName(e.target.value)}
                    placeholder="e.g., Personal OpenAI key"
                    className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:border-purple-500 focus:ring-2 focus:ring-purple-200 transition-all"
                  />
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setShowConnectModal(false)}
                  className="flex-1 px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConnect}
                  disabled={saving}
                  className="flex-1 px-4 py-3 bg-purple-600 hover:bg-purple-700 disabled:opacity-60 text-white rounded-xl font-semibold transition-colors"
                >
                  {saving ? "Connecting..." : "Connect"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </div>
    </ProtectedRoute>
  );
}
