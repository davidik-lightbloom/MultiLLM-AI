// Whether this deployment has a real backend (Supabase) behind it.
//
// There is deliberately no fallback. Earlier the app silently switched to a
// "demo mode" (localStorage login, a fake Pro account, mock database client)
// whenever these variables were missing, which meant a misconfigured
// production deploy would have looked like it worked while storing nothing.
// Now a missing backend is an error: production builds refuse to start
// (next.config.js), and anything that needs the database throws
// BackendNotConfiguredError on first use.
//
// Client-safe: the NEXT_PUBLIC_* names are spelled out literally so Next
// inlines them into the browser bundle (reading them through a variable would
// not be inlined).

export function isBackendConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

/** Names of required server-side variables that are unset, for error messages. */
export function missingServerBackendEnv(): string[] {
  const missing: string[] = [];
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) missing.push("NEXT_PUBLIC_SUPABASE_URL");
  if (!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) missing.push("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) missing.push("SUPABASE_SERVICE_ROLE_KEY");
  return missing;
}

export class BackendNotConfiguredError extends Error {
  readonly missing: string[];
  constructor(missing: string[]) {
    super(
      `The backend is not configured: ${missing.join(", ")} must be set. ` +
        "MultiLLM has no demo mode; point it at a real Supabase project (see DEPLOYMENT.md).",
    );
    this.name = "BackendNotConfiguredError";
    this.missing = missing;
  }
}
