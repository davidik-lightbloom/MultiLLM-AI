import { createServerSupabaseClient } from '@/lib/supabase/client';
import type { Database } from '@/types/supabase';
import { decideCreditReset } from '@/lib/credits';
import { escapeLike } from '@/lib/queryHistory';
import { isMissingShareColumn } from '@/lib/shareLinks';

type Profile = Database['public']['Tables']['profiles']['Row'];
type ApiKey = Database['public']['Tables']['api_keys']['Row'];
type Query = Database['public']['Tables']['queries']['Row'];
type TrainingJob = Database['public']['Tables']['training_jobs']['Row'];
type Subscription = Database['public']['Tables']['subscriptions']['Row'];
type PlatformApiKey = Database['public']['Tables']['platform_api_keys']['Row'];
type ClientProject = Database['public']['Tables']['client_projects']['Row'];

// Lazy: resolved on first property access, so importing this module (which the
// anonymous /api/query path and `next build` both do) never needs a backend.
export const supabaseServer: ReturnType<typeof createServerSupabaseClient> = new Proxy(
  {} as ReturnType<typeof createServerSupabaseClient>,
  {
    get: (_target, prop) => (createServerSupabaseClient() as any)[prop],
  },
);

// Profile operations
export async function getProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabaseServer
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();
  if (error) return null;
  return data;
}

export async function updateProfile(userId: string, updates: Partial<Profile>): Promise<Profile | null> {
  const { data, error } = await supabaseServer
    .from('profiles')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', userId)
    .select()
    .single();
  if (error) return null;
  return data;
}

export async function incrementCredits(userId: string, amount: number): Promise<Profile | null> {
  const profile = await getProfile(userId);
  if (!profile) return null;
  return updateProfile(userId, { credits: profile.credits + amount });
}

export type ConsumeCreditsResult = { success: true; remainingCredits: number } | { success: false };

/**
 * Atomically consumes `amount` credits for a user, lazily rolling the
 * account over to a fresh monthly allowance first if one is due (see
 * decideCreditReset). `profile` must be a fresh-enough read of the caller's
 * own profile (callers that already fetched it for other checks in the same
 * request should pass that same object rather than fetching it again).
 *
 * The decrement itself is a single atomic SQL statement (decrement_credits_atomic)
 * guarded by its own WHERE clause -- it cannot go negative under concurrency,
 * unlike the old decrementCredits()'s separate read-then-write.
 */
export async function consumeCredits(userId: string, amount: number, profile: Profile): Promise<ConsumeCreditsResult> {
  const decision = decideCreditReset({
    plan: profile.plan,
    creditsPeriodStart: profile.credits_period_start,
    isDemoAccount: profile.plan_expires_at !== null,
  });

  if (decision.shouldReset) {
    await supabaseServer.rpc('reset_credits_period', {
      p_user_id: userId,
      p_new_credits: decision.newAllowance,
      p_expected_period_start: profile.credits_period_start,
    });
  }

  const { data, error } = await supabaseServer.rpc('decrement_credits_atomic', {
    p_user_id: userId,
    p_amount: amount,
  });
  if (error || !data?.length) return { success: false };
  return { success: true, remainingCredits: data[0].remaining_credits };
}

// API Key operations
export async function getApiKeys(userId: string): Promise<ApiKey[]> {
  const { data, error } = await supabaseServer
    .from('api_keys')
    .select('*')
    .eq('user_id', userId)
    .eq('is_active', true);
  if (error) return [];
  return data;
}

export async function getApiKey(userId: string, provider: string): Promise<ApiKey | null> {
  const { data, error } = await supabaseServer
    .from('api_keys')
    .select('*')
    .eq('user_id', userId)
    .eq('provider', provider)
    .eq('is_active', true)
    .single();
  if (error) return null;
  return data;
}

export async function createApiKey(
  userId: string,
  provider: string,
  name: string,
  encryptedKey: string
): Promise<ApiKey | null> {
  const { data, error } = await supabaseServer
    .from('api_keys')
    .insert({ user_id: userId, provider, name, encrypted_key: encryptedKey })
    .select()
    .single();
  if (error) return null;
  return data;
}

export async function updateApiKey(id: string, updates: Partial<ApiKey>): Promise<ApiKey | null> {
  const { data, error } = await supabaseServer
    .from('api_keys')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();
  if (error) return null;
  return data;
}

export async function deleteApiKey(id: string): Promise<boolean> {
  const { error } = await supabaseServer
    .from('api_keys')
    .delete()
    .eq('id', id);
  return !error;
}

export async function incrementApiKeyUsage(id: string): Promise<void> {
  await supabaseServer.rpc('increment_api_key_usage', { key_id: id });
}

// Platform API Key operations (gateway keys for programmatic access)
export async function createPlatformApiKey(
  userId: string,
  name: string,
  tier: 'free' | 'pro' | 'enterprise',
  keyPrefix: string,
  keyHash: string
): Promise<PlatformApiKey | null> {
  const { data, error } = await supabaseServer
    .from('platform_api_keys')
    .insert({ user_id: userId, name, tier, key_prefix: keyPrefix, key_hash: keyHash })
    .select()
    .single();
  if (error) return null;
  return data;
}

export async function getPlatformApiKeys(userId: string): Promise<PlatformApiKey[]> {
  const { data, error } = await supabaseServer
    .from('platform_api_keys')
    .select('*')
    .eq('user_id', userId)
    .eq('is_active', true)
    .order('created_at', { ascending: false });
  if (error) return [];
  return data;
}

export async function getPlatformApiKeyByHash(keyHash: string): Promise<PlatformApiKey | null> {
  const { data, error } = await supabaseServer
    .from('platform_api_keys')
    .select('*')
    .eq('key_hash', keyHash)
    .eq('is_active', true)
    .single();
  if (error) return null;
  return data;
}

export async function getPlatformApiKeyById(id: string): Promise<PlatformApiKey | null> {
  const { data, error } = await supabaseServer
    .from('platform_api_keys')
    .select('*')
    .eq('id', id)
    .single();
  if (error) return null;
  return data;
}

export async function deletePlatformApiKey(id: string): Promise<boolean> {
  const { error } = await supabaseServer
    .from('platform_api_keys')
    .delete()
    .eq('id', id);
  return !error;
}

export async function touchPlatformApiKeyUsage(id: string): Promise<void> {
  await supabaseServer.rpc('increment_platform_api_key_usage', { key_id: id });
}

// Client project operations (multi-tenant: one row per end-client an agency
// user serves; queries can be tagged against a project for per-client
// reporting).
// Defined in lib/planLimits.ts so the public docs can read it without
// importing this module's Supabase client.
export { CLIENT_PROJECT_LIMITS } from '@/lib/planLimits';

export async function createClientProject(userId: string, name: string): Promise<ClientProject | null> {
  const { data, error } = await supabaseServer
    .from('client_projects')
    .insert({ user_id: userId, name })
    .select()
    .single();
  if (error) return null;
  return data;
}

export async function getClientProjects(userId: string): Promise<ClientProject[]> {
  const { data, error } = await supabaseServer
    .from('client_projects')
    .select('*')
    .eq('user_id', userId)
    .eq('is_active', true)
    .order('created_at', { ascending: false });
  if (error) return [];
  return data;
}

export async function getClientProject(id: string): Promise<ClientProject | null> {
  const { data, error } = await supabaseServer
    .from('client_projects')
    .select('*')
    .eq('id', id)
    .single();
  if (error) return null;
  return data;
}

export async function countActiveClientProjects(userId: string): Promise<number> {
  const { count, error } = await supabaseServer
    .from('client_projects')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('is_active', true);
  if (error) return 0;
  return count ?? 0;
}

export async function deleteClientProject(id: string): Promise<boolean> {
  const { error } = await supabaseServer
    .from('client_projects')
    .update({ is_active: false })
    .eq('id', id);
  return !error;
}

// Query History operations
export async function createQuery(query: Database['public']['Tables']['queries']['Insert']): Promise<Query | null> {
  const { data, error } = await supabaseServer
    .from('queries')
    .insert(query)
    .select()
    .single();
  if (error) return null;
  return data;
}

// Today's total estimated provider spend across every account combined
// (UTC day boundary) -- backs the global daily spend cap check in
// src/app/api/query/route.ts. Computed in Postgres (get_today_provider_spend_usd,
// see supabase/schema.sql) rather than summed client-side, so this stays one
// cheap round trip regardless of how many queries ran today.
export async function getTodayProviderSpendUsd(): Promise<number> {
  const { data, error } = await supabaseServer.rpc('get_today_provider_spend_usd');
  if (error || typeof data !== 'number') return 0;
  return data;
}

// Accounts whose plan_expires_at falls exactly 3 days from now (a 24h-wide
// window so a daily cron catches each account on the one day it crosses that
// mark) -- used by the plan-expiring cron route. Scoped to is_active so a
// revoked demo account (see scripts/demo-account.mjs) doesn't get a renewal
// nudge after being deliberately cut off.
export async function getProfilesWithPlanExpiringSoon(daysAhead: number): Promise<Profile[]> {
  const now = Date.now();
  const DAY_MS = 24 * 60 * 60 * 1000;
  const windowStart = new Date(now + daysAhead * DAY_MS).toISOString();
  const windowEnd = new Date(now + (daysAhead + 1) * DAY_MS).toISOString();
  const { data, error } = await supabaseServer
    .from('profiles')
    .select('*')
    .eq('is_active', true)
    .gte('plan_expires_at', windowStart)
    .lt('plan_expires_at', windowEnd);
  if (error) return [];
  return data;
}

// Claims the right to send one lifecycle email for (userId, emailType,
// periodKey) -- see supabase/schema.sql's sent_emails table. Returns true
// only for the caller that successfully claims it (insert succeeds); a
// second call for the same triple gets back false because the unique
// constraint rejects it, which is what actually prevents a duplicate send
// under concurrent requests (not a prior SELECT-then-insert, which would
// have the same race as the old credits decrement did).
export async function tryClaimLifecycleEmail(userId: string, emailType: string, periodKey: string): Promise<boolean> {
  const { error } = await supabaseServer.from('sent_emails').insert({ user_id: userId, email_type: emailType, period_key: periodKey });
  if (!error) return true;
  // 23505 = unique_violation (Postgres) -- already sent for this period, not
  // a real failure.
  return false;
}

// Releases a claim taken by tryClaimLifecycleEmail when the actual send
// afterward fails -- without this, a transient sendEmail failure (e.g.
// RESEND_API_KEY missing, Resend briefly down) would leave the claim row in
// place forever, permanently preventing any future retry for that
// (userId, emailType, periodKey), since "welcome"'s periodKey is "once".
// Best-effort: if the delete itself fails there's nothing more useful to do
// than let the original send error propagate.
export async function releaseLifecycleEmailClaim(userId: string, emailType: string, periodKey: string): Promise<void> {
  await supabaseServer.from('sent_emails').delete().eq('user_id', userId).eq('email_type', emailType).eq('period_key', periodKey);
}

// Records a failed query attempt (ensemble unavailable, no remote provider
// answered, etc.) so scripts/usage-report.mjs can report real per-account
// error counts. Best-effort: a failure here should never surface as the
// user-facing error for the query that's already failing for its own reason.
export async function recordQueryError(userId: string, reason: string): Promise<void> {
  await supabaseServer.from('query_errors').insert({ user_id: userId, reason } satisfies Database['public']['Tables']['query_errors']['Insert']);
}

export async function getQueries(userId: string, limit = 50, offset = 0): Promise<Query[]> {
  const { data, error } = await supabaseServer
    .from('queries')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);
  if (error) return [];
  return data;
}

// The columns the history list needs. Deliberately excludes answer,
// candidates and sources: those can be large and the list never shows them.
export type QuerySummary = Pick<
  Query,
  'id' | 'prompt' | 'top_provider' | 'confidence_score' | 'latency_ms' | 'estimated_cost_usd' | 'created_at'
>;

/**
 * One page of a tenant's saved queries, newest first, optionally filtered to
 * prompts containing `search` (case-insensitive, wildcards escaped so "50%"
 * matches literally). Fetches one extra row to learn whether another page
 * exists without a separate count query.
 */
export async function listQueries(
  userId: string,
  opts: { limit: number; offset: number; search: string | null }
): Promise<{ items: QuerySummary[]; hasMore: boolean }> {
  let query = supabaseServer
    .from('queries')
    .select('id, prompt, top_provider, confidence_score, latency_ms, estimated_cost_usd, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .range(opts.offset, opts.offset + opts.limit); // inclusive: limit + 1 rows
  if (opts.search) {
    query = query.ilike('prompt', `%${escapeLike(opts.search)}%`);
  }
  const { data, error } = await query;
  if (error || !data) return { items: [], hasMore: false };
  return { items: data.slice(0, opts.limit) as QuerySummary[], hasMore: data.length > opts.limit };
}

/**
 * One saved query, only if it belongs to `userId`. The ownership filter is
 * part of the query itself (not a check after the fact): the server client
 * bypasses row-level security, so this is what stops one tenant reading
 * another's prompts by guessing an id.
 */
export async function getQueryById(userId: string, id: string): Promise<Query | null> {
  const { data, error } = await supabaseServer
    .from('queries')
    .select('*')
    .eq('id', id)
    .eq('user_id', userId)
    .maybeSingle();
  if (error || !data) return null;
  return data;
}

// --- Share links -----------------------------------------------------------
// Needs the share_token column from db/migrations/20261122_query_share_token.sql.
// Every function here reports "unavailable" when that column is missing, so a
// deployment that turned the flag on before applying the migration fails with a
// clear message instead of an opaque 500.

export type ShareOutcome =
  | { ok: true; token: string | null }
  | { ok: false; reason: 'unavailable' | 'not_found' | 'error' };

function failShare(error: { code?: string; message?: string }): ShareOutcome {
  return { ok: false, reason: isMissingShareColumn(error) ? 'unavailable' : 'error' };
}

/**
 * Makes one of the tenant's queries publicly readable by token, and returns the
 * token. Idempotent: if the query is already shared, its existing token is
 * returned and `candidate` is discarded, so a double click never rotates a link
 * someone already has. Ownership is part of every statement (the server client
 * bypasses RLS).
 */
export async function createQueryShare(userId: string, id: string, candidate: string): Promise<ShareOutcome> {
  const existing = await supabaseServer
    .from('queries')
    .select('id, share_token')
    .eq('id', id)
    .eq('user_id', userId)
    .maybeSingle();
  if (existing.error) return failShare(existing.error);
  if (!existing.data) return { ok: false, reason: 'not_found' };
  if (existing.data.share_token) return { ok: true, token: existing.data.share_token };

  // `is null` guards the race where two requests both saw "not shared": only
  // one update matches, the other gets no row back and re-reads the winner.
  const updated = await supabaseServer
    .from('queries')
    .update({ share_token: candidate })
    .eq('id', id)
    .eq('user_id', userId)
    .is('share_token', null)
    .select('share_token')
    .maybeSingle();
  if (updated.error) return failShare(updated.error);
  if (updated.data?.share_token) return { ok: true, token: updated.data.share_token };

  const winner = await supabaseServer
    .from('queries')
    .select('share_token')
    .eq('id', id)
    .eq('user_id', userId)
    .maybeSingle();
  if (winner.error) return failShare(winner.error);
  return winner.data?.share_token ? { ok: true, token: winner.data.share_token } : { ok: false, reason: 'error' };
}

/** Stops sharing: the old link stops working immediately. */
export async function revokeQueryShare(userId: string, id: string): Promise<ShareOutcome> {
  const { data, error } = await supabaseServer
    .from('queries')
    .update({ share_token: null })
    .eq('id', id)
    .eq('user_id', userId)
    .select('id')
    .maybeSingle();
  if (error) return failShare(error);
  return data ? { ok: true, token: null } : { ok: false, reason: 'not_found' };
}

// What a public share page may show. Deliberately narrow: no user ids, no
// candidates, no sources, no project, no metrics.
export interface SharedQuery {
  prompt: string;
  answer: string;
  created_at: string;
}

/** Looks a query up by its share token. Null for an unknown or revoked token,
 * and also if the column does not exist yet. */
export async function getSharedQuery(token: string): Promise<SharedQuery | null> {
  const { data, error } = await supabaseServer
    .from('queries')
    .select('prompt, answer, created_at')
    .eq('share_token', token)
    .maybeSingle();
  if (error || !data) return null;
  return { prompt: data.prompt, answer: data.answer, created_at: data.created_at };
}

export async function getQueryStats(userId: string): Promise<{
  totalQueries: number;
  totalCreditsUsed: number;
  avgLatency: number;
  totalCarbonSaved: number;
}> {
  const { data, error } = await supabaseServer
    .from('queries')
    .select('latency_ms, carbon_saved')
    .eq('user_id', userId);
  if (error || !data.length) {
    return { totalQueries: 0, totalCreditsUsed: 0, avgLatency: 0, totalCarbonSaved: 0 };
  }
  return {
    totalQueries: data.length,
    totalCreditsUsed: data.length,
    avgLatency: data.reduce((a: number, b: { latency_ms: number }) => a + b.latency_ms, 0) / data.length,
    totalCarbonSaved: data.reduce((a: number, b: { carbon_saved: number }) => a + b.carbon_saved, 0),
  };
}

// Training Job operations
export async function createTrainingJob(job: Database['public']['Tables']['training_jobs']['Insert']): Promise<TrainingJob | null> {
  const { data, error } = await supabaseServer
    .from('training_jobs')
    .insert(job)
    .select()
    .single();
  if (error) return null;
  return data;
}

export async function getTrainingJobs(userId: string): Promise<TrainingJob[]> {
  const { data, error } = await supabaseServer
    .from('training_jobs')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) return [];
  return data;
}

export async function getTrainingJob(id: string): Promise<TrainingJob | null> {
  const { data, error } = await supabaseServer
    .from('training_jobs')
    .select('*')
    .eq('id', id)
    .single();
  if (error) return null;
  return data;
}

export async function updateTrainingJob(id: string, updates: Partial<TrainingJob>): Promise<TrainingJob | null> {
  const { data, error } = await supabaseServer
    .from('training_jobs')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();
  if (error) return null;
  return data;
}

// Subscription operations
export async function getSubscription(userId: string): Promise<Subscription | null> {
  const { data, error } = await supabaseServer
    .from('subscriptions')
    .select('*')
    .eq('user_id', userId)
    .single();
  if (error) return null;
  return data;
}

export async function upsertSubscription(subscription: Database['public']['Tables']['subscriptions']['Insert']): Promise<Subscription | null> {
  const { data, error } = await supabaseServer
    .from('subscriptions')
    .upsert(subscription, { onConflict: 'user_id' })
    .select()
    .single();
  if (error) return null;
  return data;
}

export async function updateSubscription(userId: string, updates: Partial<Subscription>): Promise<Subscription | null> {
  const { data, error } = await supabaseServer
    .from('subscriptions')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('user_id', userId)
    .select()
    .single();
  if (error) return null;
  return data;
}

// Storage operations
export async function uploadModelArtifact(userId: string, fileName: string, file: Buffer): Promise<string | null> {
  const { data, error } = await supabaseServer.storage
    .from('model-artifacts')
    .upload(`${userId}/${fileName}`, file, { contentType: 'application/octet-stream', upsert: true });
  if (error) return null;
  return data.path;
}

export async function downloadModelArtifact(path: string): Promise<Buffer | null> {
  const { data, error } = await supabaseServer.storage
    .from('model-artifacts')
    .download(path);
  if (error) return null;
  return Buffer.from(await data.arrayBuffer());
}

export async function listModelArtifacts(userId: string): Promise<string[]> {
  const { data, error } = await supabaseServer.storage
    .from('model-artifacts')
    .list(userId);
  if (error) return [];
  return data.map((f: { name: string }) => f.name);
}

export async function uploadKnowledgeSource(userId: string, fileName: string, file: Buffer, contentType: string): Promise<string | null> {
  const { data, error } = await supabaseServer.storage
    .from('knowledge-sources')
    .upload(`${userId}/${fileName}`, file, { contentType, upsert: true });
  if (error) return null;
  return data.path;
}

export async function listKnowledgeSources(userId: string): Promise<string[]> {
  const { data, error } = await supabaseServer.storage
    .from('knowledge-sources')
    .list(userId);
  if (error) return [];
  return data.map((f: { name: string }) => f.name);
}