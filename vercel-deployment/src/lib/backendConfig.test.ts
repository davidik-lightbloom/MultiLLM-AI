import { afterEach, describe, expect, it, vi } from "vitest";
import { BackendNotConfiguredError, isBackendConfigured, missingServerBackendEnv } from "./backendConfig";

const NAMES = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"];

function setEnv(values: Record<string, string | undefined>) {
  for (const name of NAMES) {
    if (values[name] === undefined) vi.stubEnv(name, "");
    else vi.stubEnv(name, values[name]!);
  }
}

describe("backend configuration", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("is configured only when both public Supabase variables are set", () => {
    setEnv({ NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.co", NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon" });
    expect(isBackendConfigured()).toBe(true);

    setEnv({ NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.co" });
    expect(isBackendConfigured()).toBe(false);

    setEnv({});
    expect(isBackendConfigured()).toBe(false);
  });

  it("lists exactly what is missing on the server, including the service-role key", () => {
    setEnv({ NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.co", NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon" });
    expect(missingServerBackendEnv()).toEqual(["SUPABASE_SERVICE_ROLE_KEY"]);

    setEnv({});
    expect(missingServerBackendEnv()).toEqual(NAMES);
  });

  it("names the missing variables in the error and says there is no demo mode", () => {
    const err = new BackendNotConfiguredError(["SUPABASE_SERVICE_ROLE_KEY"]);
    expect(err.message).toContain("SUPABASE_SERVICE_ROLE_KEY");
    expect(err.message).toContain("no demo mode");
    expect(err.missing).toEqual(["SUPABASE_SERVICE_ROLE_KEY"]);
  });
});
