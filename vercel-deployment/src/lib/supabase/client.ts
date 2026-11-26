import { createClient, SupabaseClient } from '@supabase/supabase-js';

import { BackendNotConfiguredError, missingServerBackendEnv } from "@/lib/backendConfig";

let _supabaseServer: SupabaseClient<any, "public", any> | null = null;

// Service-role server client only -- the browser-side client lives in
// lib/supabase/browserClient.ts (a single shared instance; see its comment
// for why there must only be one).
//
// Throws BackendNotConfiguredError when a required variable is missing, on
// first use rather than at import, so `next build` and the anonymous
// /api/query path (which needs no database) still load without a backend.
export const getSupabaseServer = () => {
  const missing = missingServerBackendEnv();
  if (missing.length) throw new BackendNotConfiguredError(missing);

  if (!_supabaseServer) {
    _supabaseServer = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false } }
    );
  }
  return _supabaseServer;
};

export const createServerSupabaseClient = getSupabaseServer;