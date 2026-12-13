# MultiLLM launch copy (DRAFT, do not post yet)

Gate before posting anything public:
1. multillm.link serves the `vercel-deployment` build (/privacy and /terms return 200).
2. David has picked a price or agreed to say "free software, you pay your providers".
3. /terms has no `[Open]` placeholders that matter, or David accepts it as a draft.

Rules used: only claims that are true today. No accuracy or hallucination claims (first evaluation on /test-results is inconclusive). Production is BYOK-only, so every post says "bring your own provider keys". No prices.

## One-sentence positioning
One prompt goes to several LLMs, and you get each answer beside one scored, merged answer, so you can see where the models disagree.

## Show HN
**Title:** Show HN: MultiLLM, ask several LLMs at once and see where they disagree

**Body:**
I'm a solo developer in Budapest. MultiLLM sends one prompt to several models (you bring your own provider keys), scores each answer, and shows them beside a merged answer from a judge model. A "Check" mode takes a draft you already have, splits it into claims, and has several models check each claim independently, using sources if you paste them.

What it is not: proof that ensembles are more accurate. I ran a first evaluation and it was inconclusive because too few providers answered, and I published that as-is on /test-results. It is also slower than a single model (roughly 10-30 s), it can be wrong with every model wrong at once, and prompts go to third-party providers (redaction is pattern-based and will miss things), so do not paste anything confidential.

I'd most like to hear: where does the disagreement view help, and where is it noise? Link: <URL>

## Reddit (r/SideProject, r/LocalLLaMA only if rules allow; lead with the problem)
**Title:** I got tired of tab-switching between models, so I built a thing that shows where they disagree (early, BYOK, feedback wanted)

**Body:** Same as the HN body, trimmed to 4 sentences. Say "free software, you pay your providers". Do not post in a sub that bans self-promotion; read each sub's rules first.

## Product Hunt
- Tagline (60 chars): See where AI models disagree, in one place
- Description: One prompt, several LLMs, one scored and merged answer. Check mode verifies claims in an existing draft. Bring your own provider keys. Early-stage, and our first evaluation was inconclusive; it is published on the site.
- First comment: the honest-state paragraph from the HN post.

## Indie Hackers
Title: "I published my first evaluation even though it was inconclusive". Story: what was built, what the eval showed (too few providers answered), what changes next. Ask for how others test AI products.

## X thread (6 posts)
1. I built MultiLLM: one prompt to several LLMs, each answer shown beside one scored, merged answer.
2. Why: single-model answers look confident either way. Disagreement between models is a cheap signal that something needs checking.
3. "Check" mode: paste a draft, it splits it into claims, several models verify each independently (paste sources if you have them).
4. Honest part: my first evaluation was inconclusive (too few providers answered). It's published on the site, not hidden.
5. Limits: slower than one model, all models can be wrong together, prompts go to third-party providers, don't paste confidential data.
6. Bring your own provider keys. Early-stage, feedback welcome: <URL>

## dev.to / blog post idea
"What 'inconclusive' looked like: publishing a failed first evaluation of a multi-LLM tool." Walk through the harness, what went wrong (provider availability), what would count as a real result.

## Directories (submit after the URL is fixed)
There's An AI For That, AlternativeTo, Future Tools, GitHub topics (llm, multi-llm, llm-comparison). Skip paid listings.

## "vs" pages (only describe what competitors verifiably do; link sources)
- MultiLLM vs ChatHub / Poe: they put models side by side; MultiLLM adds scoring and a merged answer plus Check mode. Do not claim better answers.
- MultiLLM vs OpenRouter: OpenRouter routes to one model; MultiLLM fans out and compares.

## Claims to avoid
"Ensembles don't hallucinate", "most accurate", "no account needed", "no API keys needed", any price, "works offline/local" (local-only mode is off in production).
