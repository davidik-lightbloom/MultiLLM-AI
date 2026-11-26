# Reddit posts

Rules for all of these:
- One subreddit per day. Never cross-post the same text to several subs at once.
- Before each post, read that sub's current rules, self-promotion limits and flair requirements. Some require a history of non-promotional participation or a particular day/thread. These drafts do not quote any rules because I could not verify the current ones.
- Disclose that you built it, in the post.
- Be around to answer for several hours. Never ask for upvotes, and don't use extra accounts.
- Replace every `[PLACEHOLDER]`. Do not post screenshots or numbers you have not produced yourself.
- Reuse the objection answers in `show-hn.md`.

Suggested order (see calendar.md): r/SideProject, r/ArtificialIntelligence, r/ChatGPT. r/LocalLLaMA and r/InternetIsBeautiful are probably poor fits; read their notes below before deciding.

---

## r/SideProject

Check: self-promo rules, flair, whether a specific weekly/launch thread is preferred.

**Title:** I kept getting rate-limited and 5xx'd by LLM providers, so I built something that asks several at once and merges the answers

**Body:**
I build on top of LLM APIs, and the thing that kept biting me was dependency on one provider: a rate limit, a quota that ran out, a bad hour of 5xx errors, and my feature was down.

So I made MultiLLM (disclosure: I'm the author). You send one prompt; it goes to several models in parallel, each answer is scored, near-duplicates are dropped, and one synthesis step returns a single answer. If some providers fail but at least one answers, you still get a normal response, and a `provider_failures` field says who failed and why. Providers that keep returning 5xx are skipped for a minute so they don't burn through your keys.

What I learned building it:
- Rate limits and outages need different handling. A 429 means one key is spent; a run of 5xx means the whole provider is struggling.
- Fan-out is expensive and slow: roughly 10-30 s per answer, and one call per model plus a synthesis call.
- Showing each model's own answer next to the merged one makes it much easier to see when they disagree. [The web UI now has this ("See all model answers"). Verify it on production with real providers before you keep the line.]

Honest limits: the scoring is a heuristic, not a correctness check; I don't have benchmark data showing the merged answer is better than the best single model; the free demo is rate limited.

You can try it without signing up: [PLACEHOLDER: final URL]. Code: https://github.com/davidik-lightbloom/MultiLLM-AI

What would you want to see before trusting a merged answer?

---

## r/LocalLLaMA

**Honest assessment: probably skip this one as a product post.** The local-only mode is not what this audience means by local: it is a ~1.4M-parameter model trained from scratch, running on MultiLLM's servers (not the user's machine), and it only answers questions about MultiLLM itself. The privacy redaction is regex-only and applies to what is sent to hosted providers. Pitching either as a "local/private LLM" angle would be untrue.

Possible honest versions, only if you want to post anyway (check the sub's rules about self-promotion and about hosted/closed services first):

**Option A (discussion, no product push)**
**Title:** For people running local models: what failure modes would you want a fallback/ensemble layer to handle?
**Body:**
I've been building a layer that fans a prompt out to several hosted models and merges the answers, with per-key cooldowns and a provider-wide breaker after 3 consecutive 408/5xx failures. Everything it calls today is a hosted API. The self-host config reads `OPENAI_BASE_URL`, so in principle it can point at an OpenAI-compatible server, but I have not tested it against a local one. [PLACEHOLDER: test against llama.cpp server / Ollama / vLLM first; only keep this sentence if it works]
For those who mix local and hosted models: what would you want from an ensemble layer (disagreement flags, cost caps, fallbacks from local to hosted)? Disclosure: I'm the author (repo: https://github.com/davidik-lightbloom/MultiLLM-AI). I'm not selling anything here; looking for design feedback.

**Option B:** post nothing here until local endpoints are tested and documented.

---

## r/ChatGPT

Check: self-promo rules (this sub is large and often strict), flair.

**Title:** Different AI models give different answers to the same question. Would you want to see them side by side?
**Body:**
If you've ever pasted the same question into ChatGPT, Gemini and another model, you've seen them disagree, sometimes politely, sometimes on facts. I got tired of doing that by hand, so I built a tool that asks several at once and writes one combined answer. [PLACEHOLDER: add "and shows each model's own answer" only if the web UI shows candidates]

Disclosure: I made it. It's free to try without an account (limited per minute): [PLACEHOLDER: final URL]. It's slower than one model (about 10-30 seconds) because several models answer first.

It doesn't make answers "correct", and the score it gives is about source support, bias and clarity, not truth. I'm mainly curious: [PLACEHOLDER: attach 1 real before/after example prompt where models disagreed, with a screenshot you captured] For which kinds of questions do you most want a second opinion from another model?

---

## r/ArtificialIntelligence

Check: rules about self-promotion, whether project posts need a particular flair.

**Title:** Provider outages are a product risk for anything built on one LLM API. How are you handling it?
**Body:**
If your product calls one LLM provider, then that provider's rate limits, 5xx errors and quota exhaustion are your downtime. The usual answers are retries and a fallback model.

I've been experimenting with a different version of "fallback": ask several providers in parallel every time and merge the answers, so a failing provider just means a smaller ensemble (and a note saying which provider failed and why) rather than an error. Two things I learned: rate limits (one key is spent) and provider outages (every key fails) need different handling, and the parallel approach costs more and is slower, roughly 10-30 s in my case.

Disclosure: I built this as MultiLLM ([PLACEHOLDER: URL]; code at https://github.com/davidik-lightbloom/MultiLLM-AI, MIT license file). I don't have benchmark data on answer quality, only the failure-handling behaviour.

How do you handle provider failures today, and has a fallback model ever hurt answer quality for you?

---

## r/InternetIsBeautiful

**Honest assessment: probably skip.** That sub is about interesting or well-designed websites, and a SaaS landing page with a prompt box may not fit, and it may be removed. Only consider it if you build something that is genuinely interesting to look at and use without signup, for example a clean side-by-side view of several models answering one question. Read the sub's rules first; don't submit a pricing/landing page.

**If (and only if) that view exists and the rules allow it**
**Title:** Ask one question, watch several AI models answer it side by side
**Body (no body needed if the sub is link-only; check):** [PLACEHOLDER: URL of the specific page]. Disclosure: I made it. No signup, rate limited, takes 10-30 seconds.
