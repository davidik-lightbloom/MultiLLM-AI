# Video posting guide (drafts; nothing has been posted)

Built 2026-11-25 with Remotion. Files are in `marketing/video/out/` (covers in `out/covers/`).

## STOP: read this before posting anything

**Production is out of date, and it contradicts these videos.** On 2026-11-25 `https://www.multillm.link` still served an old landing page:

| Live site says | Why it is a problem |
|---|---|
| "Stop Guessing. Start Ensembling." / "Get better answers by running every prompt across multiple LLMs and automatically selecting the best one." | An accuracy/quality claim. `marketing/README.md` item 2 and 6 say never to make it. The videos say the opposite ("no guarantee it is right"). |
| "Unified sustainable AI platform", "Zero-carbon · Privacy-first" | `marketing/README.md` item 4 ("Do NOT say"). |
| No "See all model answers" panel | The Explainer and Agencies videos show that panel. A viewer who clicks through would not find it. |
| `/v1/models` returns the HTML 404 page | The `/v1` rewrite is not deployed (calendar 11-21). Matters only if you mention the OpenAI-compatible endpoint. |

The repo (`main`, HEAD `ee59aab`) has 46 commits since 2026-10-18. The new landing page ("One answer from several models.") is in the code but not live. **Redeploy, re-check the live homepage, then post.** I did not deploy anything.

Also: the repo hero still lists "OpenAI, Gemini, Mistral, Groq", but production's four providers are **OpenRouter, Google Gemini, Mistral, Groq** (`GET /api/query`, 2026-11-25). The videos use the real names. Fix the hero text to match.

## What was verified against production on 2026-11-25

- `GET /api/query` lists 4 providers: OpenRouter, Google Gemini, Mistral, Groq.
- One real anonymous `POST /api/query` (fast mode, "Explain quantum computing in two sentences."): HTTP 200, 15.8 s wall clock, `metrics.latency_s` 12.3, response contains `_candidates` (3 models, each with a score) and `provider_failures: []`. So "every model's own answer is returned" is true for the API. The web panel is not live yet (see above).
- That run returned **3** candidates in Fast mode, not 4 (the docs say the default is 4 bots). The Explainer shows four cards and is labelled illustrative; do not describe it as a recording.
- The "10–30 seconds" line in the videos comes from the docs; the one real run took 12–16 s.

## The videos

All are silent with burned-in captions (LinkedIn autoplays without sound). Every scene that shows example data carries an "Illustrative · not a real run" label. None claims better accuracy.

| File | Length | Use |
|---|---|---|
| `agencies-1x1-hu.mp4` | 30.0 s | **Lead video.** LinkedIn (your profile) for Budapest agency owners. |
| `agencies-1x1-en.mp4` | 30.0 s | Same, English. |
| `explainer-1x1.mp4` | 33.7 s | X and LinkedIn, how it works. |
| `explainer-16x9.mp4` | 33.7 s | Website hero, Product Hunt gallery, YouTube. |
| `resilience-1x1.mp4` | 32.3 s | Developers: "a provider's outage is not your outage". |
| `resilience-16x9.mp4` | 32.3 s | Docs page, PH gallery. |
| `realrun-1x1.mp4`, `realrun-16x9.mp4` | 32.3 s | **The only video built from real output.** One actual request to the live API on 2026-11-25 (curl, HTTP 200, 12.3 s, three real candidates with their scores, the real merged answer). No "illustrative" label needed. Best proof asset; works today because it shows the API, not the web UI. |
| `teaser-1x1-en.mp4`, `teaser-1x1-hu.mp4` | 14.7 s | Short cut of the Agencies video (hook, disagreement, honest limits, URL). Research: videos of 15 s or less had about 54% lower cost per completed view in one vendor study. Good for X and for a second LinkedIn post. |
| `agencies-4x5-en/hu.mp4` | 30.0 s | 4:5 for the LinkedIn mobile feed (takes more screen than 1:1). |
| `agencies-9x16-en/hu.mp4` | 30.0 s | Vertical for Stories/Reels/Shorts; text kept inside platform safe zones. |

Order I would post (after the redeploy and your 11-30 go/no-go): Agencies HU (4:5 on LinkedIn), then 2–3 days later Real run, then Teaser EN/Resilience, then Explainer. The Real run and Resilience videos show the API, so they are the only ones that do not depend on the web UI being redeployed; the site's old accuracy wording still conflicts with every video, so the redeploy still comes first. Square first: the research found square performs at least as well as 16:9 in one 34-advertiser study, but another test disagreed, so measure your own.

## Copy (edit; disclose authorship in every post)

### Agencies, LinkedIn, English

> Your team uses AI every day. Who checks the answer before it reaches the client?
>
> I built MultiLLM to make one part of that easier: it sends the same question to several models and shows each model's own answer next to one merged answer, so differences are visible instead of hidden.
>
> What it isn't: it is slower than a single model (roughly 10–30 seconds), and it doesn't guarantee an answer is right. It shows you where to look.
>
> I'm the author. You can try it without signing up (rate-limited): multillm.link
>
> I'm looking for 3–5 Budapest agencies to try it on real client work and tell me what's wrong with it. [PLACEHOLDER: pilot terms; decide before posting, see `../agency-playbook.md`]

Alt text: "Three model answers to one question; two say 30 days and one says 60 days, which is highlighted. Then one merged answer with all model answers listed. Illustrative example."

### Agencies, LinkedIn, Hungarian (have a native reader check it)

> A csapatod naponta használ AI-t. Ki ellenőrzi a választ, mielőtt az ügyfélhez kerül?
>
> A MultiLLM-et ennek az egy résznek a megkönnyítésére építettem: ugyanazt a kérdést több modellnek küldi el, és egy összefésült válasz mellett megmutatja mindegyik modell saját válaszát is, így az eltérések láthatók, nem maradnak rejtve.
>
> Amit nem tud: lassabb, mint egyetlen modell (kb. 10–30 másodperc), és nem garantálja, hogy a válasz helyes. Megmutatja, hol érdemes ellenőrizni.
>
> A szerzője vagyok. Regisztráció nélkül kipróbálható (korlátozott használattal): multillm.link
>
> 3–5 budapesti ügynökséget keresek, akik valós ügyfélmunkán kipróbálnák, és megmondanák, mi nem működik. [PLACEHOLDER: pilot feltételek]

Alt text: "Három modell válasza ugyanarra a kérdésre: kettő 30 napot ír, egy 60 napot, ez ki van emelve. Utána egy összefésült válasz, alatta az összes modell válasza. Szemléltető példa."

### Resilience, LinkedIn / X

> If your product calls one LLM provider, that provider's rate limits and 5xx errors are your outages.
>
> MultiLLM's API asks several providers in parallel. If one times out, the rest still answer, and the response says what failed (`provider_failures`). The diagram is a mechanism sketch, not a real incident.
>
> Limits, stated plainly: fewer models answering means less cross-checking, and if every provider is down you get a 503, not an answer. I'm the author. Docs: multillm.link/docs

(X limit: trim to under 280 characters and count the link as 23. Put the limits in a reply.)

### Real run, LinkedIn / X / dev communities

> I sent one real request to my API and recorded what came back: three models answered in 12.3 s, each with its own answer and a score, plus the merged answer. No mockup; the numbers are from 25 Nov 2026.
>
> Plain about the limits: it is slower than one model, and the scores are a heuristic, not a ranking of which model is better. I'm the author. Try it without signup (rate-limited): multillm.link

Facts shown: HTTP 200, server `latency_s` 12.3 (15.8 s wall clock including network), providers Groq, Google Gemini, OpenRouter, totals 0.62 / 0.59 / 0.58, `provider_failures: []`. Source data: `src/realRunData.ts`. The response's own `accuracy` field is deliberately not shown. Mistral did not appear in this Fast run even though it is configured and not listed as failed; if someone asks, say you don't know why it was not among the candidates (check `routing` and the dedupe step before answering). Re-run and re-capture if you want fresher numbers: edit `realRunData.ts`.

### Explainer, Product Hunt gallery / website

No post copy needed. Use `explainer-16x9.mp4` and the cover in `out/covers/`. Check `../product-hunt.md` first: its gallery list and tagline may need to match.

## Claims audit (every on-screen statement)

| Statement in video | Basis |
|---|---|
| Prompt goes to several models at once | `marketing/README.md` facts; live `POST /api/query` 2026-11-25 |
| Scored on source support, bias, clarity | `marketing/README.md` (from `ai_client.py`); `_candidates` fields in `/docs/api` |
| Near-identical answers are collapsed | `ai_client.py`, token overlap ≥ 0.85 default |
| One synthesis step merges the rest | `marketing/README.md` |
| Every model's own answer is returned | Verified on the live API 2026-11-25. **Web panel not live until redeploy.** |
| Slower, about 10–30 seconds | Docs; one real run 12–16 s |
| "No guarantee it is right" | Your own positioning (no accuracy evidence yet) |
| Partial answer + `provider_failures` when a provider fails | `/docs/api` (`provider_failures` row), README facts |
| Rate-limited key cools down, honours Retry-After | README facts (cooldown, capped 1 h) |
| 3 timeouts/5xx in a row → provider skipped 60 s | README facts, **defaults, env-tunable** (the video says "Default settings") |
| All providers down → 503 | README facts |
| "Demo needs no signup (rate-limited)" | README facts: anonymous 3 req/min/IP + shared daily cap. **Breaks when the cap is spent**, so check the cap before posting. |
| "Built in Budapest" | Calendar (Budapest timezone). Delete the tagline if untrue. |

Not claimed anywhere: accuracy, fewer hallucinations, citations, privacy, sustainability, pricing, a pilot offer.

## Changing things

```bash
cd marketing/video
npm run studio                      # live preview, edit src/*.tsx
npm run render:all                  # everything into out/
npm run render:all -- Agencies      # only ids containing "Agencies"
npx remotion render src/index.ts Agencies-1x1-en out/x.mp4 --props='{"lang":"en","url":"example.com"}'
```

- The end-card URL is `SITE_URL` in `src/theme.ts` (currently `multillm.link`). Decide the one public URL (the repo README still says `multillm-three.vercel.app`) and re-render.
- Text lives in `src/Agencies.tsx` (`COPY`, en/hu) and inline in `Explainer.tsx` / `Resilience.tsx`.
- **Licence:** Remotion is free for individuals and for-profit companies of up to 3 people; larger teams need a paid licence. One source says contractors will count towards team size from Remotion 5.0. Check https://www.remotion.dev/docs/license before you hire.
- When production has the new UI, record a real run (screen capture, unedited, dated) and prefer it over the illustrative scenes. The calendar already asks for this (11-28).
