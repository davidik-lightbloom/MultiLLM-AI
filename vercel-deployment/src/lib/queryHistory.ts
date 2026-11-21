// Pure helpers for the query-history endpoints, kept free of Supabase so the
// input handling (the part that can go wrong with hostile input) is tested.

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** True for a canonical UUID. Checked before any DB lookup so a malformed id
 * is a clean 400/404 rather than a Postgres "invalid input syntax" 500. */
export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_RE.test(value);
}

/**
 * Escapes the characters that are wildcards in a SQL LIKE/ILIKE pattern, so a
 * user searching for "50%" or "a_b" gets a literal match instead of "50 then
 * anything". Postgres's default LIKE escape character is a backslash, so the
 * backslash itself is escaped first.
 */
export function escapeLike(search: string): string {
  return search.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 50;
/** Longest search term honoured; anything past this is trimmed, not rejected. */
export const MAX_SEARCH_LENGTH = 100;

function toInt(raw: unknown): number | null {
  if (typeof raw !== "string" || raw.trim() === "") return null;
  const n = Number(raw);
  return Number.isInteger(n) ? n : null;
}

export function parseLimit(raw: unknown): number {
  const n = toInt(raw);
  if (n === null || n < 1) return DEFAULT_PAGE_SIZE;
  return Math.min(n, MAX_PAGE_SIZE);
}

export function parseOffset(raw: unknown): number {
  const n = toInt(raw);
  return n !== null && n > 0 ? n : 0;
}

/** Normalises a search box value: trimmed, length-capped, null when empty. */
export function parseSearch(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim().slice(0, MAX_SEARCH_LENGTH);
  return trimmed ? trimmed : null;
}
