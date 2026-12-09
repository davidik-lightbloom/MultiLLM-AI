# Zero-cost / BYOK operations runbook

Operational notes for running MultiLLM at (near) zero fixed cost while it is
invite-only and pre-revenue. This is a runbook, not a spec: items marked
**[verify]** were not confirmed from the repo and must be checked in the
relevant dashboard before being relied on.

## 1. Strict BYOK

- The platform never pays for model calls. Every ensemble query runs on the
  user's own provider keys (OpenAI, Gemini, Mistral, Groq, OpenRouter),
  stored per user and encrypted with `ENCRYPTION_KEY`.
- There are no platform provider keys to configure: `.env.example` has none, the
  Next.js routes send `key_policy: "byok_only"`, and the Python service now
  defaults to `byok_only` too (402 `NO_PROVIDER_KEYS` with no user keys). The
  old platform-pool code still exists in `ai_client.py`, but is reachable only
  if a caller explicitly sends `key_policy="pool_fallback"`.
- Free provider tiers are for dev, demo, evaluation and beta only, never real
  client data (some may train on prompts or restrict EEA end users; see
  provider terms **[verify current terms]**). Use one account per provider.
- Keep the anonymous homepage demo bounded: `ANON_DAILY_QUERY_CAP` (default
  200, global per day) on top of the 3/min per-IP limit.

## 2. Deployment URLs

| Role | URL / project | Notes |
|---|---|---|
| Canonical | https://www.multillm.link | Use this in all links, outreach and docs. |
| Latest frontend deployment | Vercel project "amber-chi" | Current/latest Vercel frontend deployment behind the canonical domain **[verify exact `*.vercel.app` hostname and that www.multillm.link is aliased to it in Vercel -> Domains]**. |
| Obsolete | multillm-three.vercel.app | Old URL; do not link to it. |

Both Vercel and Supabase should be on free plans for this mode. Vercel Hobby
is non-commercial: before taking any payment, move to a paid plan or the
Oracle fallback (section 6) **[verify Vercel terms at that time]**.

## 3. Free-tier guardrails and limits

Figures are as understood at time of writing; confirm on each provider's
pricing page **[verify all numbers]**.

| Service | Free-tier limit to respect | Guardrail |
|---|---|---|
| Supabase | Small DB/storage quota; project **pauses after about 7 days of inactivity** | Keepalive (section 4); watch DB size monthly |
| Vercel Hobby | Function duration, bandwidth and build limits; non-commercial use | Keep ensemble within `maxDuration` (60s); no paying customers on Hobby |
| Groq (free) | ~30 req/min, ~1000 req/day | Dev/eval only |
| OpenRouter (free) | ~20 req/min, ~50 req/day; terms restrict reselling | Dev/eval only; BYOK users bring their own key |
| Gemini / Mistral (free) | May train on prompts; Gemini free not for EEA/CH/UK end users | Never use for client data |
| Resend (free) | Small daily/monthly send quota | If unset, emails log to console (`src/lib/email.ts`) |

Practical capacity on free provider tiers is tens to roughly 150 ensemble
queries per day in total, which is why production is BYOK.

## 4. Supabase pause risk and keepalive

Free Supabase projects are paused after a period of inactivity (about one
week). A paused project means auth and all data access fail until someone
restores it manually in the dashboard.

- Implemented: `.github/workflows/keepalive.yml` pings the app, Supabase
  (`/auth/v1/health`) and, if `SUPABASE_DB_URL` is set, reads the database
  size and warns at 400 MB. Mondays and Thursdays. Needs repository secrets
  `APP_URL` (required), `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_DB_URL`.
  GitHub disables scheduled workflows after 60 days of repo inactivity.
- Retention: `.github/workflows/retention.yml` weekly calls
  `public.prune_old_data(90)` (migration
  `vercel-deployment/db/migrations/20261209_retention_prune.sql`, **not yet
  applied**) to delete saved queries and errors older than 90 days, keeping
  shared ones, so the DB stays under 500 MB.
- Backstop: a weekly manual check, and an uptime monitor on the canonical
  URL that alerts on auth/API failure.
- If the project is paused: Supabase dashboard -> Restore project; free
  projects can only be restored within a limited window after pausing, so
  keep a recent backup (section 5) **[verify the current restore window]**.

## 5. Encrypted backups

Free Supabase has no point-in-time recovery, so take your own dumps.

1. Automated: `.github/workflows/backup.yml` runs weekly (Sundays), dumps the
   `public` and `auth` schemas, gzips, GPG-encrypts with the
   `BACKUP_GPG_PASSPHRASE` secret and uploads only the `.gpg` file as an
   artifact kept 7 days. The repo is public, so never upload an unencrypted
   dump. Needs secrets `SUPABASE_DB_URL` (pooler string) and
   `BACKUP_GPG_PASSPHRASE`; keep a copy of the passphrase in a password
   manager. Restore steps are in the workflow header. Set `PG_CLIENT_VERSION`
   in it to match the project's Postgres major version.
2. Artifacts expire, so download one now and then and store it elsewhere.
3. Store at least two copies in different places (e.g. a private cloud
   bucket and an offline disk). Keep the decryption key separate from the
   backups and from the repo.
4. Cadence: weekly (automated), plus a manual dump before any schema change.
5. Restore test: restore the latest dump into a throwaway/staging Supabase
   project (see `docs/STAGING.md`) at least once a quarter. An untested
   backup is not a backup.
6. Remember `ENCRYPTION_KEY` is required to decrypt stored provider keys.
   Back it up separately (password manager); losing it means every user must
   re-enter their keys.

The schema itself is reproducible from `supabase/schema.sql`; backups protect
the data.

## 6. Oracle fallback deployment (outline)

Use if Vercel Hobby limits or terms become a blocker, or the project must be
self-hosted for a handover. Oracle Cloud "Always Free" ARM/AMD VMs are the
target **[verify current Always Free eligibility, region capacity and
account-reclamation policy before depending on it]**.

1. Provision a free VM (Ubuntu), open ports 80/443 only, SSH by key.
2. Install Node (matching `vercel-deployment/package.json`), Python 3 and a
   reverse proxy (Caddy or nginx) with automatic TLS.
3. Build and run the Next.js app (`npm ci && npm run build && npm start`)
   under systemd or pm2, with the same env vars as Vercel
   (`.env.example`, `docs/STAGING.md` for which differ).
4. Run the FastAPI ensemble service (`vercel-deployment/api/query-ensemble/`)
   with uvicorn on localhost and route to it from the proxy. This path is
   currently wired for Vercel services, so the Next.js -> Python routing
   needs a small adaptation **[verify; not tested]**.
5. Keep Supabase as the data layer (or self-host Postgres/Auth, a larger
   job).
6. Point DNS for www.multillm.link at the VM only after a staging dry run.
   Rollback: point DNS back at Vercel.

## 7. Agency handover options

Neutral options for when an agency wants more than an invite-only account.
Legal review is required before any of them **[verify with a lawyer]**; also
check employment/university IP clauses first.

- **Hosted, managed by you**: agency uses the service; you operate it.
  Lowest effort; stays on BYOK. Needs terms/privacy/DPA filled in first.
- **Licence the engine**: agency runs it themselves (self-hosted via the
  Oracle-style outline above or their own cloud) under a licence; you provide
  setup help and updates.
- **Custom install**: you deploy it into the agency's own cloud and Supabase
  project; they own the infrastructure and keys.
- **Sale or acqui-hire**: full transfer. Move the repo to private/new
  licence if applicable; hand over the domain, Vercel/Supabase projects,
  backups and the `ENCRYPTION_KEY` handling procedure.

For any option include: repo access, env var inventory, runbooks (this file,
`docs/STAGING.md`, `DEPLOYMENT.md`), a restore-tested backup, and a list of
manual vendored-file syncs (repo-root Python files copied under
`vercel-deployment/api/query-ensemble/`).

## 8. Invite-only closure after the first serious agency

Once one serious agency has committed (signed pilot or paid), stop open
signups so free-tier capacity and attention go to that relationship.

1. Disable public signups in Supabase (Authentication -> Providers/Settings)
   **[verify exact setting name in current dashboard]**, and hide or replace
   the signup call-to-action with a "request an invite" contact.
2. Create accounts for invited users manually (admin tooling such as
   `scripts/demo-account.mjs` or the Supabase dashboard); see `DEPLOYMENT.md`
   for the temporary-account flow.
3. Tighten or remove the anonymous homepage demo (`ANON_DAILY_QUERY_CAP`).
4. Announce the change plainly to existing free users, and keep an export of
   their data available on request.
5. Review again when moving to a paid Vercel/Supabase plan.

Note: code-level invite-only enforcement is not implemented by this
document; steps 1-3 are configuration and manual operations.
