// Plan-gated limits that both the API routes and the public docs need to
// state. Kept in a dependency-free module so the docs pages can read the real
// numbers without importing services.ts/team.ts (which pull in the Supabase
// server client) -- and so the docs can never drift from what is enforced.
// services.ts and team.ts re-export these under their original names.

export type PlanTier = "free" | "pro" | "enterprise";

// Active client projects an account may have.
export const CLIENT_PROJECT_LIMITS: Record<PlanTier, number> = {
  free: 5,
  pro: 25,
  enterprise: Infinity,
};

// Agencies/teams are a paid-plan feature -- a free account can't invite
// anyone (seat count of 1, itself).
export const TEAM_SEAT_LIMITS: Record<PlanTier, number> = {
  free: 1,
  pro: 5,
  enterprise: Infinity,
};
