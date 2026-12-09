-- Retention pruning, to keep the database inside Supabase Free's 500 MB.
--
-- STATUS: NOT APPLIED. Review, then apply it yourself (Supabase SQL editor, or
-- the Supabase CLI). Nothing calls it until the scheduled workflow
-- .github/workflows/retention.yml runs (see docs/FREE-TIER.md).
--
-- What it does: creates public.prune_old_data(days), which deletes
--   * saved queries older than `days` days (prompt, answer and candidate JSON
--     are by far the biggest rows), EXCEPT queries that have a share link
--     (a shared link should not silently die), and
--   * query_errors older than `days` days.
-- It returns how many rows of each kind it removed. Nothing else is touched:
-- accounts, provider keys, client projects and billing/plan data stay.
--
-- Safe to run more than once. Additive: it only creates a function.
--
-- It is callable ONLY by the database owner / service role. The EXECUTE grant
-- is revoked from PUBLIC, anon and authenticated, so nobody with the anon key
-- can wipe history through the REST API.
--
-- The share_token column comes from 20261122_query_share_token.sql, which may
-- not be applied yet, so the function checks for the column at run time
-- instead of assuming it.

create or replace function public.prune_old_data(days integer default 90)
returns table (queries_deleted bigint, query_errors_deleted bigint)
language plpgsql
security definer
set search_path = public
as $$
declare
  cutoff timestamptz;
  has_share_token boolean;
  q_count bigint := 0;
  e_count bigint := 0;
begin
  if days is null or days < 7 then
    raise exception 'prune_old_data: days must be at least 7 (got %)', days;
  end if;

  cutoff := now() - make_interval(days => days);

  select exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'queries'
      and column_name = 'share_token'
  ) into has_share_token;

  if has_share_token then
    execute 'delete from public.queries where created_at < $1 and share_token is null'
      using cutoff;
  else
    execute 'delete from public.queries where created_at < $1'
      using cutoff;
  end if;
  get diagnostics q_count = row_count;

  delete from public.query_errors where created_at < cutoff;
  get diagnostics e_count = row_count;

  return query select q_count, e_count;
end;
$$;

revoke all on function public.prune_old_data(integer) from public, anon, authenticated;

-- To roll back:
--   drop function if exists public.prune_old_data(integer);
