-- Share links for saved queries.
--
-- STATUS: NOT APPLIED. Review, then apply it yourself (Supabase SQL editor, or
-- the Supabase CLI) BEFORE turning the feature on. The application code ships
-- dark: nothing reads or writes this column until NEXT_PUBLIC_SHARE_LINKS=1 is
-- set on the deployment.
--
-- What it does: adds an optional, unguessable token to a saved query. A query
-- with a token can be opened read-only by anyone who has the link
-- (/share/<token>), and shows only its prompt, answer and date. Setting the
-- column back to NULL revokes the link immediately.
--
-- Safe to run more than once. It is additive: no existing column, row or policy
-- is changed, and existing queries keep share_token = NULL (not shared).
--
-- Row-level security is deliberately left alone. The app reads and writes
-- queries through its server-side service-role client (which bypasses RLS) and
-- always filters by owner; the public page looks a query up by token on the
-- server. No new policy is needed, and none should be added that would let the
-- anon key read queries by token directly.

alter table public.queries
  add column if not exists share_token text;

-- Unique among shared queries only, so the (many) unshared rows cost nothing,
-- and a token lookup is an index hit.
create unique index if not exists queries_share_token_key
  on public.queries (share_token)
  where share_token is not null;

-- To roll back (this removes every share link):
--   drop index if exists public.queries_share_token_key;
--   alter table public.queries drop column if exists share_token;
