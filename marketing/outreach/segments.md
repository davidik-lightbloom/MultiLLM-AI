# Who to pitch, and who not to (researched 2026-12-04)

Drafts only. Nothing has been sent. Companion files: `emails.md` (the personalized drafts), `prospects.csv` (every target, source URL, send status).

Research was done by six web-research passes. Search was flaky that day, so the lists are NOT a systematic sweep of each market. Every fact in `emails.md` was read on the target's own site by a research pass, but those passes read page text through a summariser: open each cited URL yourself before you send.

## What the pitch can honestly be

Same limits as `agency-playbook.md`, restated because they decide which segments fit:

- Says: several models answer, you see each answer plus one merged answer, differences are visible. Check mode splits a draft into claims and has a few models check each independently; with pasted sources, a claim counts as supported only if a model can quote it back. If one provider fails the rest still answer.
- Never says: more accurate, fewer hallucinations, saves time or money. The first evaluation (26 Nov) was inconclusive: too few providers answered, and Check mode produced no results at all.
- Always discloses: slower (10-30 s), can be wrong including all models at once, prompts go to third-party model providers, redaction is regex-based. So it is for non-confidential material.
- Nobody should be pitched a price yet: `pricing.ts` amounts are placeholders and the pilot terms in the playbook are still `[PLACEHOLDER]`.

## Segments, ranked by honest fit

| # | Segment | Why it fits | Why it might not | Next step |
|---|---|---|---|---|
| 1 | **Small Hungarian marketing/content agencies** (Vantgard, Contented, Exaline, MeOn) | Already write about AI, produce client copy, a human reviews it. Local, Hungarian, small. | Two of them (Contented, Exaline) sell their own AI work, so they may see overlap. Marketing copy is lower-stakes than facts. | Email, Hungarian. First wave. |
| 2 | **Small research/policy shops** (Political Capital, Republikon; Oxford Insights as a UK feedback ask) | Analysts do desk research on public sources and must check claims. Named leaders are published. | Disinformation specialists will be sceptical of unproven accuracy; funding/sensitivity unknown. | Email, framed as "tell me what is wrong with it". |
| 3 | **Fact-checkers** (Lakmusz HU; Faktograf HR, Mimikama AT as held items) | Their whole job is "AI assists, human verifies". Faktograf and Mimikama publish exactly that rule. | Faktograf's AI code requires vendor risk assessment and bars sensitive data; they publish their tool list. Accuracy is their reputation, and you have no accuracy evidence. | Ask for critique, not a sale. Lakmusz first. |
| 4 | **AI/coding trainers and bootcamps** (PROGmasters; Training360 later) | PROGmasters' paid course literally lists "recognising wrong answers, reliability and quality checking". A "models disagree" demo is a teaching aid. | They already teach named vendor tools and bundle subscriptions. A free tool is a classroom demo, not revenue. | Email, offer free classroom use. |
| 5 | **Translation agencies** (TranzPress, SZALLASZ) | They already sell post-edited machine translation; comparing several LLM outputs is plausible. | Weakest fit. Most lead with confidentiality/ISO claims (SZALLASZ promises "fully data-protected" handling, which prompts-to-providers contradicts). MultiLLM compares LLMs, not purpose-built MT engines. | One low-priority email to TranzPress. Skip the rest. |
| 6 | **Small teams building on LLM APIs** (Dromeas) | Dromeas runs a "council of flagship models" for code review, which is asynchronous. | They built their own council. Most other projects found (Magpie, cognition-wheel, Refinery) already handle partial failure locally, and are hobby-scale OSS. Competes with OpenRouter/LiteLLM on routing. | One email (held, see legal). Engage the OSS ones in public on GitHub, not by email. |

## Do not pitch (for now)

- **Law firms, healthcare, finance, anyone with confidential client data.** Prompts are forwarded to third-party providers and masking is regex-only. They will ask for a DPA, retention and no-training terms you cannot yet answer.
- **Investigative newsrooms handling sources** (Átlátszó). Source protection makes it a likely deal-breaker. At most a public-source-only conversation later.
- **Latency-sensitive products** (live chat, support bots). 10-30 s per request.
- **High-volume pipelines.** One credit per request, rate-limited, and LiteLLM/OpenRouter are cheaper for pure fallback.
- **Anyone publicly against generative AI**, e.g. Press Gazette's "verified human-made" positioning.
- **Large firms** (Hammer network, Skrivanek, appliedAI, MinnaLearn). They route cold email to procurement. Not a solo-founder pilot.

## Can you email them at all? (information, not legal advice)

From the legal-rules pass. Primary sources were often blocked, so several points are UNVERIFIED. Have a Hungarian lawyer confirm before the first send.

- **Hungary:** Grtv. §6 requires prior consent to email advertising to a **natural person**. A company address is not clearly covered by that rule, but whether Eker. tv. or NAIH practice adds an opt-in for B2B is UNVERIFIED. This is the single question to put to the lawyer.
- **Role addresses vs named addresses:** `info@` of a company is generally outside GDPR; `anna.kiss@` is personal data, so GDPR Art. 14 (tell them the source of the address, legal basis, retention) and Art. 21 (right to object) apply. All drafts use role addresses, and carry a footer that covers both.
- **Germany, Austria, Poland:** treat as consent-only. Germany (UWG §7) bans unsolicited email advertising with no B2B carve-out; Poland per one source needs prior consent; Austria was not covered by the research and I believe it is also strict, so verify. Do not cold-email Mimikama (AT), Stepwise/Skrivanek (PL), AI Pirates (DE) without consent.
- **Not researched:** Spain (Dromeas), Croatia (Faktograf), Czechia (Aspena, Demagog), Finland. Spain's rule is, to my knowledge, strict, so Dromeas is held.
- **UK:** PECR covers individuals and sole traders/partnerships, not limited companies. Oxford Insights is a company address, so lower risk. UK GDPR still applies to named addresses.
- **Contact forms and LinkedIn:** the research found nothing authoritative. Treat as the same as email.
- **Safe practice from the research:** role addresses, one relevant message per target, no follow-up chains, log source and date of every address, keep a suppression list, honour opt-outs at once.

## Suggested order

1. Lawyer check on Hungarian B2B rules (one question above), and decide the placeholders: pilot terms, privacy-notice link, postal address, final site URL.
2. First five: **Lakmusz, PROGmasters, Vantgard, Republikon, Political Capital.** Best fit, Hungarian, named facts, and none sell competing AI tooling.
3. Then Contented, Exaline, MeOn, TranzPress, Oxford Insights.
4. Held until legal/consent is sorted: Dromeas, Mimikama, Faktograf. Do the GitHub-public engagement for Magpie, cognition-wheel, Refinery whenever you like; it needs no email.
5. Log every reply and every "no" per the playbook's tracking sheet, and change the pitch after three of the same reason.

## Data caveats from the research passes

- Dog and Pony's email was only readable by decoding Cloudflare-hidden HTML; its CEO surname "Booc" is not on their site. BP Digital's site shows nothing newer than 2023, so it may be dormant. MeOn's homepage showed no AI mention (the old CSV note is unconfirmed); the two blog posts cited in the draft were found on its blog index, which behaved inconsistently, so check they exist. Hammer's two AI post URLs returned 404.
- Mimikama's about page showed a date after today's, so don't quote that page's date.
- `budapest-targets.csv` has stale entries: Contented now publishes `hello@contented.hu`; Marketing21's CEO is spelled Nótin on the site.
