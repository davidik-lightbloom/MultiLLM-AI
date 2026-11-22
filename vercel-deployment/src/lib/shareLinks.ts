import { randomBytes } from "crypto";

// Share links let the owner of a saved query publish a read-only copy of its
// prompt and answer at /share/<token>. Pure helpers live here so the token
// format -- the thing standing between a private query and the public web --
// is unit-tested.

/**
 * Whether the feature is switched on. It ships dark: the database column it
 * needs (see db/migrations/20261122_query_share_token.sql) must be applied
 * first, so nothing is exposed until NEXT_PUBLIC_SHARE_LINKS=1 is set.
 * (NEXT_PUBLIC_ so the same flag is readable by the History page's button.)
 */
export function shareLinksEnabled(): boolean {
  return process.env.NEXT_PUBLIC_SHARE_LINKS === "1";
}

// 16 random bytes = 128 bits, as 22 URL-safe characters. Not guessable, and
// unlike a query's own id it is created only when the owner chooses to share.
const TOKEN_BYTES = 16;
const TOKEN_RE = /^[A-Za-z0-9_-]{22}$/;

export function generateShareToken(): string {
  return randomBytes(TOKEN_BYTES).toString("base64url");
}

/** True for a string shaped like a share token. Checked before any lookup, so
 * a malformed path never reaches the database. */
export function isShareToken(value: unknown): value is string {
  return typeof value === "string" && TOKEN_RE.test(value);
}

export function sharePath(token: string): string {
  return `/share/${token}`;
}

/** True when a Supabase/PostgREST error means share_token does not exist yet:
 * Postgres 42703 (undefined_column) on a select, or PostgREST PGRST204 (column
 * missing from the schema cache) on an insert/update. */
export function isMissingShareColumn(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  if (error.code === '42703' || error.code === 'PGRST204') return true;
  const message = error.message ?? '';
  return /share_token/.test(message) && /does not exist|schema cache|could not find/i.test(message);
}
