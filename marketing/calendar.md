# Launch calendar: 2026-11-21 to 2026-12-10

All times Budapest (CET, UTC+1) unless stated. Show HN: **Tue 2026-12-01, 14:00 Budapest = 13:00 UTC = 08:00 ET.** US Thanksgiving is Thu 2026-11-26, so nothing is posted that week. Product Hunt: Thu 2026-12-03 (day starts 00:01 PT = 09:01 Budapest).

This replaces the shorter 11-18 plan referenced in `README.md` (that file is not edited here). Posting copy lives in `show-hn.md`, `reddit.md`, `product-hunt.md`, `indie-hackers.md`, `devto-article.md`, `x-thread.md`, `community-showcase.md`.

## Principles

- **Nothing is posted until the go/no-go list (Mon 11-30) is green.** If it is not green, launch slips to the next Tuesday, **2026-12-08**. A slipped launch is fine; a broken demo on launch day is not. The plan after 12-01 shifts by seven days.
- No upvote or vote requests, no sockpuppets, no fake or extra accounts, no cold DMs, no sharing the HN link with friends. Ask for feedback, not support.
- One community per day. Disclose authorship in every post.
- Every fact in every post is verifiable in the code/docs, or it is a placeholder that gets filled with a real result. `grep -rn PLACEHOLDER marketing/` must be clean in whatever you paste.
- Real participation in communities is daily work from now on: 15-20 minutes, answering other people's questions, no links to MultiLLM unless someone asks. Use your existing accounts only.

---

## Pre-launch: Sat 2026-11-21 to Mon 2026-11-30

### Sat 11-21: audit and decisions

- [ ] Decide the **one public URL** and use it everywhere (`NEXT_PUBLIC_SITE_URL`). Candidates seen in the repo: `https://www.multillm.link` (code fallback), `https://vercel-deployment-liard-two.vercel.app` (live per your notes), `multillm-three.vercel.app` (old README).
- [ ] **Confirm `/v1` on production after you deploy.** A `/v1/*` to `/api/v1/*` rewrite is now in `next.config.js` and was verified on a local production build, but production has not been redeployed with it. Once deployed, `curl <site>/v1/models` must return the model list before anyone is told the base URL.
- [ ] List every claim on the site that the code does not support (do not say any of them in launch copy until fixed):
  - ~~Landing badge "Local mode: no data leaves this device"~~: fixed; it now says no outside AI provider is called.
  - ~~Landing heading "Every candidate, every score"~~: now true, the result panel lists every model's answer. Re-check it on production with real providers.
  - Landing feature card "Run one prompt across OpenAI, Gemini, Mistral, and local models simultaneously": check it against what is live.
  - The provider list under the hero (OpenAI, Gemini, Mistral, Groq): confirm with `GET /api/query` which are configured in production.
  - Pricing amounts are placeholders in `src/lib/pricing.ts`.
- [ ] Decide whether to build the **web UI candidate view** before launch. It is the demo, not the pitch, and without it the "see each model" story is API-only. If not built, every post must say "the API returns each model's answer" and nothing more (the drafts already hedge this with placeholders).
- [ ] Commit the unfinished docs pages (they were untracked in git) and deploy them. The same goes for the pricing/privacy pages you want live. A privacy/terms page does not exist yet.
- [ ] Participation, day 1: join/choose the 3-5 communities you actually read (HN, one or two subreddits, one or two Discord/Slack servers, a Hungarian one). Read their rules and note any that ban self-promotion. Start commenting helpfully.

### Sun 11-22: benchmark design

- [ ] Choose the prompt set (`prompts.json`; see `devto-article.md` for categories). Roughly half with checkable answers. **Commit it before running anything**, so the set cannot be adjusted to flatter results.
- [ ] Decide raters and rubric. If you are the only rater, the article must say so. Prefer a second person for a subset.
- [ ] Dry-run the benchmark script from `devto-article.md` with 2 prompts. Check the saved JSON has `_candidates`, `provider_failures`, `metrics.latency_s`.
- [ ] Participation, day 2.

### Mon 11-23: make production honest and working

- [ ] Deploy current code. Verify `GET /api/query` lists the providers you expect.
- [ ] Provider keys are live in production; one real query shows **more than one** provider in `metrics.providers_used`.
- [ ] `NEXT_PUBLIC_CONTACT_EMAIL` is a real inbox you read (the build refuses production without it, but check the value). Resend key configured if lifecycle emails should send.
- [ ] Fix or remove the landing claims from Sat. Re-read the whole homepage as a skeptical stranger.
- [ ] Participation, day 3.

### Tue 11-24: anonymous demo (no signup) hardening

The no-signup demo is the first thing visitors touch. It must work, and it must not burn through your provider budget or fall over under a spike.

- [ ] Clean browser, incognito, **mobile**: open the homepage, click a quick prompt, get an answer. Repeat on a second network.
- [ ] Confirm the limits behave as documented: 4th request within a minute from one IP returns 429 with `Retry-After`; the UI shows a clear message, not a raw error.
- [ ] **Rate-limiter backend.** Without Upstash Redis (`UPSTASH_REDIS_REST_URL`/`TOKEN`, or the Marketplace `KV_REST_API_URL`/`TOKEN`) the limiter is an in-memory per-process counter, so the per-IP cap and the "global" anonymous daily cap are per serverless instance, not truly shared. Confirm Redis is configured in production. Note that the limiter fails **open** if Redis is unreachable.
- [ ] Set `ANON_DAILY_QUERY_CAP` deliberately (default 200). Decide what happens when it is spent: visitors see a friendly "demo is at capacity today, sign up for 100 free credits" message (the API returns `code: "anon_daily_cap"`). Check the UI shows it.
- [ ] Set `DAILY_PROVIDER_SPEND_CAP_USD` deliberately. It is **unset by default, which disables the cap**. Check what visitors see when `SPEND_CAP_REACHED` (503, `Retry-After` 300) fires.
- [ ] Verify the signup path for people who hit the cap: sign up, get an API key, make a call. Free plan: 100 credits per 30 days, 10 requests/min.
- [ ] Verify Sentry/Vercel logs are visible to you on launch day.
- [ ] Participation, day 4.

### Wed 11-25: run the benchmark (real data)

- [ ] Run `python run.py fast` then `python run.py deep` against production with a Free-plan key (script spaces requests to stay under 10/min; N prompts per mode costs N credits each; at N=20 that is 40 of the 100 Free credits). Run during normal hours; note date, time, git SHA, providers live.
- [ ] Save raw JSON files untouched. Do not re-run prompts that gave unflattering results, and keep any retries recorded.
- [ ] Build the blinded rating sheet (script in the article).
- [ ] Participation, day 5. (US Thanksgiving eve: expect quiet communities; no posting.)

### Thu 11-26: US Thanksgiving, no posting

- [ ] Rating session 1 (blind). Do not open `rating_key.json` until all rating is finished.
- [ ] Light participation only.

### Fri 11-27: rate and tabulate

- [ ] Rating session 2 or second rater on a subset. Open the key. Fill the tables in `devto-article.md` from the files, not from memory.
- [ ] Write down, verbatim, the cases where the merge made an answer worse, if any. They go in the article and the thread.
- [ ] Decide what the headline result is **after** seeing the numbers: positive, neutral or negative are all publishable. If results are poor, reframe the launch around reliability and transparency, and say so.

### Sat 11-28: write

- [ ] Finish the dev.to draft with real data and screenshots (captured from the real run, unedited). `published: false` until Monday.
- [ ] Capture screenshots/recording for Product Hunt and X: hero with a finished answer; the API response with `_candidates` and `provider_failures` (real; a real non-empty `provider_failures` only if one really occurred in the run); Fast/Deep toggle with cost estimate; docs quickstart; stream recording.
- [ ] Fill every placeholder in the posts that can be filled now. Keep unfillable ones visible.

### Sun 11-29: copy pass and rehearsal

- [ ] Read `show-hn.md`, `product-hunt.md`, `indie-hackers.md`, `reddit.md` against the code once more; strike any sentence you cannot point to in code or data. Re-check the "Do NOT say" list in `README.md`.
- [ ] Replace the repo `README.md` with the reviewed version of `readme-draft.md` (your edit, your commit), but only after every item in it is true. Set the repo description, website and topics. Fix the install instructions: `pip install multillm-ensemble` returned 404 on PyPI on 2026-11-18; re-check, and if still unpublished, do not mention it. Also fix the repo URL in `pyproject.toml`, which points at `imredavid64-glitch/MultiLLM-AI` while the git remote is `davidik-lightbloom/MultiLLM-AI`.
- [ ] Confirm the GitHub repo is public and `LICENSE` (MIT) is visible.
- [ ] Rehearse the demo: time the first answer; know how long a streaming answer takes in practice ([PLACEHOLDER: measured]).
- [ ] Re-read the current Show HN guidelines, and the rules of every subreddit and server you plan to use. Rules change; the drafts quote none.

### Mon 11-30: freeze and go/no-go

Go only if **every** box is checked. Otherwise slip to Tue 12-08 and use the week to fix.

- [ ] Anonymous demo works end to end from a clean browser and a phone; cap messages are friendly; Redis-backed limits confirmed.
- [ ] Caps set (`ANON_DAILY_QUERY_CAP`, `DAILY_PROVIDER_SPEND_CAP_USD`), and you know what a spike costs at worst.
- [ ] `providers_used` shows more than one provider on a real production query.
- [ ] Docs deployed, OpenAI-compatible base URL verified with curl, privacy/terms page exists.
- [ ] Real benchmark data collected and written up, or the posts explicitly say there is none. No post claims better accuracy unless the data shows it.
- [ ] No landing-page claim contradicts the code (local-mode badge, candidates, provider list).
- [ ] Contact inbox monitored; plan changes by email is stated plainly.
- [ ] Genuine participation: you have been active in the communities for 10 days without promoting.
- [ ] `grep -rn PLACEHOLDER` on every file you will paste is empty.
- [ ] You can be online and focused from 13:00 to about 23:00 Budapest tomorrow.
- [ ] Publish the dev.to article now (so the HN first comment can link it), **only if** every table has real data. Otherwise publish later and remove the link from the first comment.
- [ ] Sleep.

---

## Launch day: Tue 2026-12-01 (Budapest time)

| Time | Action |
|---|---|
| 07:30 | Smoke test production from a clean browser and a phone. Check `GET /api/query` providers. Check provider status pages. Check Vercel and Sentry dashboards are open. |
| 08:30 | Confirm the cap values and today's usage so far (anonymous daily counter should be near zero; spend near zero). |
| 09:00 | Final proofread of the title and first comment from `show-hn.md`. `grep PLACEHOLDER` on the text you will paste: empty. |
| 12:00 | Lunch. Close other work. Phone on, notifications for HN replies. |
| 13:30 | Last pre-flight: open the demo in incognito, run one prompt, confirm it answers. Open the Show HN submit page. Re-read the guidelines one last time. |
| **14:00** | **Submit Show HN** (title and live app URL from `show-hn.md`). |
| 14:01 | Post the first comment from `show-hn.md` immediately (author disclosure, limits, one question). |
| 14:05 | Do not message anyone the link. Do not ask for upvotes. Only people who find it on their own. |
| 14:10-15:00 | Stay on the thread. Reply to every comment, factually, within about 10-15 minutes. Use the objection cheat-sheet as a starting point, not a script; edit each answer to be true today. Admit unknowns ("I don't have data on that"). |
| 14:30 | Check logs and anonymous cap consumption. If the cap is exhausted, update the visible cap message honestly. Do not silently raise limits without checking the spend cap. |
| 15:00 | Post the X thread (`x-thread.md`) linking the app and article, **not** the HN thread. Only if its placeholders are filled with real results. |
| 15:00-17:00 | Keep answering. Fix typos and clearly broken links in production. Avoid risky deploys during the peak. Log every piece of feedback in the retro doc. |
| 17:00 | Check Vercel analytics, errors in Sentry, provider failures in the logs (these are also real data for the retro). |
| 18:00 | Eat. Keep notifications on. |
| 20:00 (14:00 ET) | US afternoon activity. Check the thread again, and answer new questions. |
| 21:00-23:00 | Keep answering. If you find real bugs people reported, thank them and note them. |
| 23:00 | Stop. Write down: what people liked, what they challenged, which claims they doubted, what broke. Do not post more on other platforms today. |

If something breaks badly (demo down, provider keys exhausted): say so in the thread plainly, with what you are doing about it. Never delete the thread to hide a bad moment.

---

## Post-launch

| Date | Plan |
|---|---|
| **Wed 12-02** | 08:30 read overnight HN comments, reply. Fix the top real issues. Post the **Indie Hackers** build-in-public post (`indie-hackers.md`; today is its only community post). Evening: confirm the Product Hunt launch is scheduled for 00:01 PT (09:01 Budapest on Thu). Do not post anything else today. |
| **Thu 12-03** | **Product Hunt** (`product-hunt.md`). Online from about 08:30. Post the maker comment. Answer every comment. No vote requests. Log feedback. |
| **Fri 12-04** | **r/SideProject** only (`reddit.md`). Read the sub's rules and flair requirements right before posting, disclose that you built it, stay online for hours. |
| **Sat 12-05 / Sun 12-06** | No posting. Fix issues. Reply to anything open. Write up feedback themes. |
| **Mon 12-07** | **r/ArtificialIntelligence** (`reddit.md`). |
| **Tue 12-08** | One community showcase message: the Hungarian community (`community-showcase.md`, sections 5 and 6), only if you were already participating there and the rules allow it. If you slipped the launch, this is Show HN day instead. |
| **Wed 12-09** | A second showcase channel, only if rules allow and you are already a member (English version). r/ChatGPT only if the web UI candidate view exists; otherwise skip it. Publish the dev.to article now if it was not published on 11-30. |
| **Thu 12-10** | **Retro** (below). Decide what happens next. |

Skip any post whose rules forbid it, whose sub asks for a history you do not have, or whose placeholder you cannot honestly fill.

### Daily during the post-launch week

- 08:30 and 20:00: check comments on every thread you posted, reply to everything substantive.
- Check usage and spend, and error rates in Sentry/Vercel.
- Maintain the feedback log (below).
- Reply to emails (plan requests, bugs) within a day, and only promise what you can do.

### Feedback log (fill in as it comes)

| Date | Where | Who/handle | Feedback (quote) | Type (bug / claim doubted / feature / question) | Action |
|---|---|---|---|---|---|
| [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] |

---

## Retro: Thu 2026-12-10

Fill from real dashboards and logs only. Leave a metric as `unknown` if you do not have it.

**Numbers**

| Metric | Source | Value |
|---|---|---|
| Visits, by day 12-01 to 12-10 | Vercel analytics | [PLACEHOLDER] |
| Anonymous requests per day; days the anonymous cap was reached | Rate-limit data / logs | [PLACEHOLDER] |
| 429 and 503 responses (by code: `anon_daily_cap`, `SPEND_CAP_REACHED`, `ENSEMBLE_UNAVAILABLE`) | Logs | [PLACEHOLDER] |
| Signups, API keys created | Supabase | [PLACEHOLDER] |
| Provider spend over the launch week vs the cap | Provider dashboards | [PLACEHOLDER] |
| Requests with non-empty `provider_failures`, by reason | Logs/history | [PLACEHOLDER] |
| Plan-upgrade emails received | Inbox | [PLACEHOLDER] |
| GitHub stars/issues in the period | GitHub | [PLACEHOLDER] |
| HN, Reddit, PH, IH engagement (comments, not just points) | Each site | [PLACEHOLDER] |

**Questions to answer**

1. What did people actually try first, and did the no-signup demo work for them? Where did they drop off?
2. Which claims were challenged, and were they right? (Each challenged claim: fixed, reworded, or defended with data.)
3. Did the "survives provider failures" positioning resonate more than the side-by-side comparison? Evidence, not impression.
4. What broke, and what did it cost (money, time, trust)?
5. Which community participation produced real conversations, and which was wasted effort?
6. What did the benchmark show, and what would you measure next?
7. What do you stop doing, start doing, keep doing?
8. Next steps decision: build the web candidate view; enforce `max_cost_usd`/`max_latency_ms`; real pricing and a payment path (or keep manual); anything users asked for repeatedly. Pick at most three.

**Hygiene after the retro**

- [ ] Update `README.md` (repo) and the site with what you learned; remove claims that were challenged successfully.
- [ ] Send thank-you replies to people whose feedback you acted on. No bulk or cold outreach.
- [ ] Archive the feedback log and raw benchmark data in the repo or a private doc.
- [ ] Decide whether to post a short follow-up (`indie-hackers.md` has a template) only if you have real new data.
