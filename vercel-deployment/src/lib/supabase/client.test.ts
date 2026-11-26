import { afterEach, describe, expect, it, vi } from "vitest";
import { getSupabaseServer } from "./client";
import { BackendNotConfiguredError } from "@/lib/backendConfig";

describe("getSupabaseServer", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("throws instead of returning a fake client when the backend is not configured", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");

    expect(() => getSupabaseServer()).toThrow(BackendNotConfiguredError);
  });

  it("throws when only the service-role key is missing", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://x.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");

    expect(() => getSupabaseServer()).toThrow(/SUPABASE_SERVICE_ROLE_KEY/);
  });

  it("returns a real client once everything is set", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://x.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service");

    expect(typeof getSupabaseServer().from).toBe("function");
  });
});
