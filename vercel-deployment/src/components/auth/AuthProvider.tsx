"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { isBackendConfigured } from "@/lib/backendConfig";
import { getBrowserSupabase } from "@/lib/supabase/browserClient";

interface Profile {
  id: string;
  email: string;
  name: string | null;
  plan: "free" | "pro" | "enterprise";
  credits: number;
  plan_expires_at: string | null;
  is_active: boolean;
  local_only_mode: boolean;
  default_mode: "fast" | "deep";
  enabled_skills: string[];
  created_at: string;
  updated_at: string;
}

export type TeamRole = "owner" | "admin" | "member";

interface AuthContextType {
  user: (User & { profile?: Profile }) | null;
  // "owner" for a solo account or a team's owner; "admin"/"member" when this
  // session is a team member acting on the owner's tenant (user.profile then
  // reflects the owner's plan/credits/mode/skills, not this account's own row
  // -- see fetchProfile below and schema.sql's team_members comment).
  teamRole: TeamRole;
  loading: boolean;
  // False when this deployment has no Supabase project behind it (there is no
  // demo fallback): nobody can sign in and every account action rejects.
  backendConfigured: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<{ needsEmailConfirmation: boolean }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  updateProfile: (updates: Partial<Profile>) => Promise<void>;
  // Tenant-aware AI-behavior preferences (default_mode, enabled_skills,
  // local_only_mode) -- routed through /api/account/preferences, which
  // resolves the team tenant server-side, rather than updateProfile's direct
  // client write (which always targets the caller's own profiles row and
  // would silently miss the shared tenant settings for a team member).
  updatePreferences: (updates: Partial<Pick<Profile, "default_mode" | "enabled_skills" | "local_only_mode">>) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

const BACKEND_UNAVAILABLE =
  "Accounts are unavailable: this deployment has no backend configured (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY).";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<(User & { profile?: Profile }) | null>(null);
  const [teamRole, setTeamRole] = useState<TeamRole>("owner");
  const [loading, setLoading] = useState(true);
  const backendConfigured = isBackendConfigured();
  // Never constructed without a backend: getBrowserSupabase() would throw.
  const supabase = backendConfigured ? getBrowserSupabase() : null;

  // A team member's effective profile (plan/credits/default_mode/
  // enabled_skills) is the team owner's row, not their own -- this is NOT
  // just defense in depth, the owner's row grant on "profiles" SELECT exists
  // specifically so this direct client-side read can work (see schema.sql).
  // Name/email still come from the member's own row so the dashboard shows
  // *their* identity, not the owner's.
  const fetchProfile = async (userId: string): Promise<{ profile: Profile | null; role: TeamRole }> => {
    const { data: membership } = await supabase!
      .from("team_members")
      .select("owner_id, role")
      .eq("member_id", userId)
      .maybeSingle();

    if (membership) {
      const [{ data: ownerProfile }, { data: ownProfile }] = await Promise.all([
        supabase!.from("profiles").select("*").eq("id", membership.owner_id).single(),
        supabase!.from("profiles").select("name, email").eq("id", userId).single(),
      ]);
      if (ownerProfile) {
        return {
          profile: { ...ownerProfile, name: ownProfile?.name ?? ownerProfile.name, email: ownProfile?.email ?? ownerProfile.email },
          role: membership.role as TeamRole,
        };
      }
    }

    const { data, error } = await supabase!.from("profiles").select("*").eq("id", userId).single();
    return { profile: error ? null : data, role: "owner" };
  };

  const fetchUser = async () => {
    if (!backendConfigured) {
      setUser(null);
      setTeamRole("owner");
      setLoading(false);
      return;
    }
    try {
      const { data: { session } } = await supabase!.auth.getSession();
      if (session?.user) {
        const { profile, role } = await fetchProfile(session.user.id);
        setUser({ ...session.user, profile: profile || undefined });
        setTeamRole(role);
        // Fire-and-forget: deduped server-side (sent_emails), safe to call
        // on every session resolution, not just a true "first" login.
        fetch("/api/account", { method: "POST" }).catch(() => {});
      } else {
        setUser(null);
        setTeamRole("owner");
      }
    } catch {
      setUser(null);
      setTeamRole("owner");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUser();

    if (backendConfigured) {
      const { data: { subscription } } = supabase!.auth.onAuthStateChange(async (event: string, session: any) => {
        if (session?.user) {
          const { profile, role } = await fetchProfile(session.user.id);
          setUser({ ...session.user, profile: profile || undefined });
          setTeamRole(role);
        } else {
          setUser(null);
          setTeamRole("owner");
        }
      });
      return () => subscription.unsubscribe();
    }
  }, [backendConfigured]);

  const login = async (email: string, password: string) => {
    if (!backendConfigured) throw new Error(BACKEND_UNAVAILABLE);
    const { error } = await supabase!.auth.signInWithPassword({ email, password });
    if (error) throw error;
    await fetchUser();
  };

  const register = async (email: string, password: string, name: string) => {
    if (!backendConfigured) throw new Error(BACKEND_UNAVAILABLE);
    const { data, error } = await supabase!.auth.signUp({ email, password, options: { data: { name } } });
    if (error) throw error;
    // Supabase returns a user but no session when email confirmation is
    // required (the project default) -- there's nothing to log in with yet,
    // so callers must not treat this the same as an immediate sign-in.
    if (!data.session) {
      return { needsEmailConfirmation: true };
    }
    await fetchUser();
    return { needsEmailConfirmation: false };
  };

  const logout = async () => {
    if (!backendConfigured) {
      setUser(null);
      return;
    }
    await supabase!.auth.signOut();
    setUser(null);
  };

  const refreshUser = async () => {
    await fetchUser();
  };

  const updateProfile = async (updates: Partial<Profile>) => {
    if (!backendConfigured) throw new Error(BACKEND_UNAVAILABLE);
    if (!user) return;
    const { error } = await supabase!.from("profiles").update(updates).eq("id", user.id);
    if (error) throw error;
    await fetchUser();
  };

  const updatePreferences = async (updates: Partial<Pick<Profile, "default_mode" | "enabled_skills" | "local_only_mode">>) => {
    if (!backendConfigured) throw new Error(BACKEND_UNAVAILABLE);
    const res = await fetch("/api/account/preferences", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || "Failed to save preferences");
    }
    await fetchUser();
  };

  const requestPasswordReset = async (email: string) => {
    if (!backendConfigured) throw new Error(BACKEND_UNAVAILABLE);
    const { error } = await supabase!.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw error;
  };

  const updatePassword = async (newPassword: string) => {
    if (!backendConfigured) throw new Error(BACKEND_UNAVAILABLE);
    const { error } = await supabase!.auth.updateUser({ password: newPassword });
    if (error) throw error;
  };

  return (
    <AuthContext.Provider
      value={{ user, teamRole, loading, backendConfigured, login, register, logout, refreshUser, updateProfile, updatePreferences, requestPasswordReset, updatePassword }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
};