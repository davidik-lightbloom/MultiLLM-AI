# Community showcase messages (Discord / Slack)

Status: drafts, nothing posted.

## Rules

1. **Only post in a channel meant for it** (#showcase, #share-your-work, #projects or similar), and only after you have read that server's rules and pinned messages. Some servers ban self-promotion, require a minimum tenure, or allow it only on certain days. If the rules say no, do not post.
2. **Participate first.** Join each community at least a week before posting and be useful in it: answer questions, give feedback on other people's projects. 15-20 minutes a day, without mentioning MultiLLM. If you cannot do that for a community, skip it. [PLACEHOLDER: list the communities you are genuinely already part of. Do not join ten servers on launch day to post in all of them.]
3. **Never cold-DM** anyone: not server members, not people who reacted, not people who asked something unrelated. If someone asks about it in a thread, answer in the thread. If someone DMs you first, you can reply.
4. **Disclose** that you are the author in the message itself (every draft below does).
5. **One community per day**, never the same text in several places at once, and no @everyone or @here. Edit each message to fit that community.
6. **No vote or reaction requests.** Ask for feedback, not support. No second accounts, no asking friends to react.
7. Be present for a few hours after posting. If nobody responds, that is fine; do not bump.
8. Every number must be real. Replace all placeholders, or delete the sentence.
9. Do not post before the Show HN has gone out (Tue 2026-12-01), unless a community's calendar requires a particular day.

---

## 1. English: general #showcase (about 90 words)

> **MultiLLM**: sends one prompt to several LLMs in parallel, scores each answer, and returns one merged answer. If a provider fails but at least one answers, you still get a response, plus a `provider_failures` list saying who failed and why. I'm the author.
>
> Honest limits: it takes roughly 10-30 s per request, costs more than one model call, and the score is a heuristic, not a correctness check. I have no benchmark claiming the merged answer beats the best single model. [PLACEHOLDER: link to the write-up with real results, if published]
>
> No-signup demo (rate limited): [PLACEHOLDER: URL]. Feedback welcome, especially on what would break for you if an LLM provider goes down.

## 2. English: developer-focused channel (about 110 words)

> Sharing a project, I built it: **MultiLLM**, a layer that fans a prompt out to several LLM providers and merges the answers.
>
> What may be useful to you: per-key cooldowns on 429 (honours `Retry-After`), a provider-wide breaker after 3 consecutive 408/5xx failures (60 s, both configurable), partial results when some providers fail, SSE streaming, and an OpenAI-compatible endpoint (`multillm/fast`, `multillm/deep`, `multillm/code`). Not supported there: `tools`, `response_format`; `temperature` and `max_tokens` are ignored. No official SDK yet.
>
> Docs: [PLACEHOLDER: URL]/docs. Code (MIT license file): https://github.com/davidik-lightbloom/MultiLLM-AI
>
> What failure modes would you want an LLM fallback layer to handle?

(Before posting: the OpenAI-compatible endpoint is only worth mentioning once you have confirmed with curl that `<site>/v1/models` works on production. A `/v1` rewrite is in the code now, but production must be redeployed with it first.)

## 3. English: short Slack version (about 50 words)

> Sharing something I built: MultiLLM asks several LLMs at once and merges their answers into one. It tolerates provider failures (partial answers plus a `provider_failures` list). Slow (about 10-30 s) and costs more than one model. Free no-signup demo, rate limited: [PLACEHOLDER: URL]. Feedback very welcome.

## 4. Reply templates (use in threads only)

**Someone asks "why not just use one model?"**
> For a lot of tasks you should. This is for when you want to survive a provider failing, or see where models disagree. I don't have data showing the merged answer beats the best single model. [PLACEHOLDER: add the real result if the experiment was run]

**Someone asks about privacy**
> Prompts go to the providers that answer. With redaction on (default), emails, OpenAI-style keys, US SSNs, card and phone numbers are masked first, by regex only, so it will miss things. Please don't use it for regulated data. Signed-in requests are saved to your history; anonymous ones aren't saved against an account.

**Someone asks about pricing**
> There's a free tier (100 queries per 30 days). Paid plans are arranged by email, there's no checkout yet. [PLACEHOLDER: final plan prices; the pricing code marks the current amounts as placeholders]

**Someone reports a bug**
> Thank you, that's useful. Could you send the `x-request-id` from the response? I'll look at it today. [PLACEHOLDER: only promise a time you can keep]

---

## 5. Hungarian community, version in English

Use this for a Hungarian developer or tech community server. Check the rules first, and use the channel that exists for sharing projects. Write in the language the community normally uses; the Hungarian text is in section 6.

> Hi all, I'd like to share a project in the showcase channel (I've read the rules; if this doesn't belong here, tell me and I'll remove it). I'm the author.
>
> **MultiLLM** sends one question to several LLMs in parallel, scores the answers, and returns a single merged answer. If one provider fails but at least one answers, you still get a response, and the `provider_failures` field says which one failed and why.
>
> Honest limits: it is slow (roughly 10-30 s per request), more expensive than one model, and I have no measurement showing the merged answer is better than the best single model. The built-in score is a heuristic, not a correctness check.
>
> It can be tried without registration (rate limited per minute): [PLACEHOLDER: URL]. Code: https://github.com/davidik-lightbloom/MultiLLM-AI
>
> I'd appreciate feedback, especially on what would break for you if an LLM provider went down. [PLACEHOLDER: add a sentence about who you are and how you know this community, if true]

## 6. Hungarian community, version in Hungarian

> Sziasztok! Szeretnék megosztani egy saját projektet a showcase csatornán (a szabályzatot elolvastam; ha nem ide való, szóljatok, és törlöm). A készítője vagyok.
>
> A **MultiLLM** egyetlen kérdést több LLM-nek küld el párhuzamosan, pontozza a válaszokat, és egy összefésült választ ad vissza. Ha egy szolgáltató hibázik, de legalább egy válaszol, akkor is kapsz választ, a `provider_failures` mező pedig megmutatja, melyik hibázott és miért.
>
> Őszintén a korlátokról: lassú (kérésenként nagyjából 10-30 másodperc), drágább, mint egyetlen modell hívása, és nincs olyan mérésem, amely azt mutatná, hogy az összefésült válasz jobb a legjobb egyedi modellnél. A beépített pontszám heurisztika, nem helyességi mérőszám.
>
> Regisztráció nélkül kipróbálható (percenként korlátozott): [PLACEHOLDER: URL]. Kód: https://github.com/davidik-lightbloom/MultiLLM-AI
>
> Szívesen fogadok visszajelzést, főleg arról, hogy mi romlana el nálatok, ha egy LLM-szolgáltató kiesne. [PLACEHOLDER: ide jöhet egy mondat arról, hogy ki vagy és honnan ismered a közösséget, ha igaz]

### Shorter Hungarian version (about 45 words)

> Sziasztok! Saját projekt: a **MultiLLM** több LLM-nek küldi el ugyanazt a kérdést, és egyetlen összefésült választ ad. Ha egy szolgáltató kiesik, a többi még válaszol. Lassú (kb. 10-30 mp), regisztráció nélkül kipróbálható: [PLACEHOLDER: URL]. Én készítettem, visszajelzést szívesen fogadok.

### Hungarian reply templates (thread only)

**Miért nem elég egy jó modell?**
> Sok feladatra elég is. Ez akkor hasznos, ha túl akarsz élni egy szolgáltatói kiesést, vagy látni akarod, miben tér el a modellek véleménye. Olyan mérésem nincs, ami azt mutatná, hogy az összefésült válasz jobb a legjobb egyedi modellnél. [PLACEHOLDER: ide jöhet a valódi mérés eredménye, ha lefutott]

**Mi történik az adataimmal?**
> A promptot azok a szolgáltatók kapják meg, amelyek válaszolnak rá. Bekapcsolt redakció mellett (alapértelmezett) az e-mail-címeket, OpenAI-típusú kulcsokat, amerikai társadalombiztosítási számokat, kártya- és telefonszámokat előtte maszkolja, de ez csak mintaillesztés, tehát nem fog el mindent. Szabályozott adatokhoz ne használd.

---

## Posting log (fill in as you go; keep for the retro)

| Date | Community | Channel | Rules read (yes/no) | Posted (yes/no) | Replies | Feedback worth acting on |
|---|---|---|---|---|---|---|
| [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] | [PLACEHOLDER] |
