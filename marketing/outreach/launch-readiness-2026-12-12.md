# Launch readiness check, 12 Dec 2026 (probed live, not from memory)

## Verdict: NOT launch ready. The frontend is up, but the public URL serves a stale build.

## What is live where

| Host | Vercel project | Last deploy | /privacy | /legal/dpa | /test-results | Homepage says |
|---|---|---|---|---|---|---|
| multillm.link (www) | `multillm` (not in `vercel domains`; domain is managed elsewhere) | about 35 days | **404** | **404** | 200 | "Local-only mode", "no account needed" |
| multillm-three.vercel.app | `multillm` | about 35 days | **404** | **404** | 200 | same as above |
| vercel-deployment-amber-chi.vercel.app | `vercel-deployment` | 6 days | 200 | 200 | 200 | "no account needed", no local-only toggle |

Every email already sent (about 51) and every draft links to https://multillm.link, so recipients see the stale project.

## Blockers, in order

1. **multillm.link points at the old `multillm` project.** The current code (privacy page, DPA, subprocessors, BYOK-only mode) is only on the `vercel-deployment` project. Fix: re-point the domain/alias to `vercel-deployment`, or deploy to `multillm`. This changes David's production, so it needs David's go-ahead.
2. **Privacy/DPA/terms 404 on the public URL.** Every outreach footer links to /privacy as the GDPR Art. 14/21 notice. Do not send until it is 200. There is still no /terms route in the repo (only privacy, legal/dpa, legal/subprocessors).
3. **Homepage claims break the project's own rules** (both builds): "Single models hallucinate. Ensembles don't." and "picks the most accurate, least biased answer every time". The first evaluation was inconclusive (see /test-results). "Free to try, no account needed" may be false after the BYOK-only commit 3cd25c3: verify by running one anonymous query on the new build.
4. **Branch state:** `feat/real-backend-and-check-mode` has 8 uncommitted modified files (page.tsx, dashboard, header, ConsensusPanel, StageProgress, pricing.ts, ...) and is far ahead of origin/main (origin/main is still 07596fe, 7 Nov). Nothing is merged to main.
5. **Pricing unsettled** (three versions; `src/lib/pricing.ts` is modified locally). No price may go in any email until David picks one.
6. Earlier blockers from memory not re-verified this session: monthly credits reset, placeholders in legal pages, `sales@example.com` fallback, daily anonymous cap (`ANON_DAILY_QUERY_CAP=200` now exists in .env.example, so that one looks addressed).
7. Sending identity: the Gmail connector is imredavid64@gmail.com, the outreach identity is david.i.k@lightbloom.ai / david@multillm.link. Replies for those two inboxes cannot be checked from here.
8. Hungarian B2B cold-email lawyer question is still open (see segments.md).

## Replies
The only inbox reachable (imredavid64@gmail.com) has no prospect replies.

## Done this session
- `emails.md`: removed the invented "14-day pilot / €5 per seat" text, fixed "David David I.K." and the English "30 days" in the Hungarian footers, removed the PROGmasters pilot placeholder and the unverified "works without an account" claim. Original saved as `emails.v1-backup.md`.
- No emails were sent.
