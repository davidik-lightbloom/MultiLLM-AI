import { NextRequest, NextResponse } from "next/server";
import {
  getApiKeys,
  getApiKey,
  createApiKey,
  updateApiKey,
} from "@/lib/supabase/services";
import { encryptApiKey } from "@/lib/encryption";
import { getAuthenticatedUserId } from "@/lib/supabase/serverAuth";
import { getTeamContext, isTeamManager } from "@/lib/supabase/team";
import { isDemoMode } from "@/lib/demoMode";
import { demoModeUnavailable } from "@/lib/demoModeApi";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Must match both this table's own CHECK constraint (supabase/schema.sql)
// and the provider names ai_client.py's build_provider_stack actually reads
// user_keys from ("openai" doubles as the OpenRouter slot there too -- see
// infer_openai_base_url -- but this table keys OpenRouter as its own
// provider row, same as the pre-existing openai/gemini/mistral/openrouter
// CHECK did before this feature added "groq").
const VALID_PROVIDERS = ["openai", "gemini", "mistral", "groq", "openrouter"] as const;
type Provider = (typeof VALID_PROVIDERS)[number];

const PROVIDER_LABELS: Record<Provider, string> = {
  openai: "OpenAI",
  gemini: "Google Gemini",
  mistral: "Mistral",
  groq: "Groq",
  openrouter: "OpenRouter",
};

export async function GET() {
  if (isDemoMode()) {
    return NextResponse.json({ keys: [] });
  }

  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { tenantId } = await getTeamContext(userId);
  const keys = await getApiKeys(tenantId);
  // The encrypted key is never returned, not even as a prefix -- unlike the
  // platform gateway keys page, there is no plaintext to show a prefix of
  // without decrypting it server-side purely for display, which this
  // deliberately never does outside the one request that actually needs it
  // (src/app/api/query/route.ts's loadUserProviderKeys).
  return NextResponse.json({
    keys: keys.map((k) => ({
      id: k.id,
      provider: k.provider,
      label: PROVIDER_LABELS[k.provider as Provider] ?? k.provider,
      name: k.name,
      usage_count: k.usage_count,
      last_used_at: k.last_used_at,
      created_at: k.created_at,
    })),
  });
}

export async function POST(req: NextRequest) {
  if (isDemoMode()) {
    return demoModeUnavailable("Connecting a provider API key");
  }

  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { tenantId, role } = await getTeamContext(userId);
  if (!isTeamManager(role)) {
    return NextResponse.json(
      { error: "Only a team owner or admin can connect a provider API key" },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const provider = typeof body?.provider === "string" ? body.provider.trim().toLowerCase() : "";
  const key = typeof body?.key === "string" ? body.key.trim() : "";
  const name =
    typeof body?.name === "string" && body.name.trim()
      ? body.name.trim()
      : PROVIDER_LABELS[provider as Provider] ?? provider;

  if (!VALID_PROVIDERS.includes(provider as Provider)) {
    return NextResponse.json(
      { error: `Unsupported provider. Must be one of: ${VALID_PROVIDERS.join(", ")}` },
      { status: 400 }
    );
  }
  if (!key) {
    return NextResponse.json({ error: "Missing key" }, { status: 400 });
  }

  const encryptedKey = await encryptApiKey(key);

  // One row per (tenant, provider) -- supabase/schema.sql's UNIQUE(user_id,
  // provider). Re-submitting the same provider rotates the stored key in
  // place (e.g. after regenerating it with the provider) rather than
  // erroring on the unique constraint.
  const existing = await getApiKey(tenantId, provider);
  const saved = existing
    ? await updateApiKey(existing.id, { name, encrypted_key: encryptedKey, is_active: true })
    : await createApiKey(tenantId, provider, name, encryptedKey);

  if (!saved) {
    return NextResponse.json({ error: "Failed to save the provider key" }, { status: 500 });
  }

  return NextResponse.json({
    id: saved.id,
    provider: saved.provider,
    label: PROVIDER_LABELS[saved.provider as Provider] ?? saved.provider,
    name: saved.name,
    created_at: saved.created_at,
    rotated: Boolean(existing),
  });
}
