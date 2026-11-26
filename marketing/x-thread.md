# X thread skeleton

Status: skeleton only. Nothing here is posted, and every `[PLACEHOLDER]` must be replaced with a real result from your own run (see `devto-article.md` for the method) before posting.

## Rules for this thread

- Post it after the Show HN submission is up, not before. Link the live app and the article, **not** the HN thread (linking the HN thread to a follower audience reads as asking for votes, and the Show HN guidelines discourage it).
- Every example tweet needs a real screenshot or pasted real output from your run. If you have no real example for a slot, delete the slot. Do not stage a failure, and do not edit JSON in screenshots.
- Disclose in tweet 1 that you built the tool.
- No engagement pods, no asking people to retweet or like, no tagging provider accounts to bait a reply, no extra accounts.
- Re-read X's current rules on automation and promotion before posting.
- Each tweet below was counted at under 280 characters with its placeholders as written. Recount after you fill them in (links count as 23 characters on X; verify in the composer). Add image alt text to every screenshot.
- Suggested time: about 15:00 Budapest on launch day (09:00 ET). Be online to reply for the rest of the day.

---

**1/ (hook, with disclosure)**

I sent the same [PLACEHOLDER: N] prompts to several LLMs, and to a layer I built that merges their answers into one. I wanted to know whether the merge helps. Here is what I measured, including the parts that went badly. (I'm the author of the tool.) (thread)

[IMAGE: PLACEHOLDER: one clean screenshot of the results summary table]

---

**2/ (why this exists)**

Why bother: if your product calls one LLM provider, that provider's rate limits and 5xx errors are your outages. And one model's answer hides the places where models disagree. I wanted to try asking several every time and merging.

---

**3/ (what it does, plainly)**

How it works: one prompt goes to several models in parallel (4 by default in Fast, up to 8 in Deep). Each answer is scored for source support, bias and clarity, near-duplicates are dropped, and one synthesis call merges them. The API returns each model's own answer too.

---

**4/ (method, so it is checkable)**

Method: [PLACEHOLDER: N] prompts, committed before running, each run in Fast and Deep. Answers shuffled and labelled A, B, C so the rater couldn't tell which was merged. [PLACEHOLDER: who rated, how many]. Prompts and raw output: [PLACEHOLDER: link]

---

**5/ (example 1: checkable fact)**

Example 1, a question with a checkable answer.
Prompt: "[PLACEHOLDER: prompt]"
[PLACEHOLDER: which candidates were right/wrong, and what the merged answer said. One sentence, only what the screenshot shows.]

[IMAGE: PLACEHOLDER: screenshot of the real candidates and merged answer]

---

**6/ (example 2: models disagree)**

Example 2, where the models disagreed.
Prompt: "[PLACEHOLDER: prompt]"
[PLACEHOLDER: what they disagreed on, who was right with a source, what the merge did about it.]

[IMAGE: PLACEHOLDER: screenshot]

---

**7/ (example 3: the merge made it worse, if that happened)**

Example 3, a case where the merge made things worse.
Prompt: "[PLACEHOLDER: prompt]"
[PLACEHOLDER: the error the merged answer introduced that no candidate had. DELETE THIS TWEET only if it did not happen in your data; if it did happen, keep it.]

[IMAGE: PLACEHOLDER: screenshot]

---

**8/ (the numbers)**

Across [PLACEHOLDER: N] prompts, blind-rated: merged better than the best single answer on [PLACEHOLDER] prompts, tied on [PLACEHOLDER], worse on [PLACEHOLDER]. Small sample, one rater ([PLACEHOLDER: confirm]); I'm not claiming more than that.

[IMAGE: PLACEHOLDER: the quality table]

---

**9/ (failures: only if some really occurred)**

Provider failures in my run: [PLACEHOLDER: count] requests had a failed provider; [PLACEHOLDER: how many still returned an answer], with failures in `provider_failures`. [PLACEHOLDER: if none, write "No provider failed, so this run says nothing about failure handling."]

[IMAGE: PLACEHOLDER: a real response with a non-empty provider_failures, unedited, or delete the image]

---

**10/ (cost and speed, honestly)**

The cost: it is slower and pricier than one model. Several models answer, then a synthesis call runs. Median latency in my run: [PLACEHOLDER] s (Fast), [PLACEHOLDER] s (Deep). The docs say roughly 10-30 s. Streaming is supported so text appears as it is written.

---

**11/ (what it is not)**

What it isn't: the built-in score is a heuristic over source support, bias and clarity, not a truth detector. Citations point at a tiny knowledge base about the project itself. Privacy redaction is regex-only. Prompts go to the model providers.

---

**12/ (try it, repo, ask)**

Try it, no signup, rate limited: [PLACEHOLDER: URL]
Code (MIT license file): https://github.com/davidik-lightbloom/MultiLLM-AI
Method and raw data: [PLACEHOLDER: dev.to URL]

Which LLM failures hurt you that a retry or a 5xx breaker wouldn't catch?

---

## Optional extra tweets (use only if true and you have the material)

**A. OpenAI-compatible endpoint**
It also speaks the OpenAI chat-completions format: change the base URL and use `multillm/fast`, `multillm/deep` or `multillm/code` as the model. Not supported: `tools`, `response_format`; `temperature` and `max_tokens` are ignored. [PLACEHOLDER: verify the real base path first. The route file is under `/api/v1/` and no `/v1` rewrite was found in the config.]

**B. Streaming**
`stream: true` returns server-sent events: status stages (querying, scoring, synthesizing), then the answer tokens, then a final event with the candidates and scores. [IMAGE: PLACEHOLDER: short screen recording of a real stream, 20-30 s]

**C. A reply you can pin if a real objection comes in**
Fair point. [PLACEHOLDER: answer with a fact from the article, or "I don't have data on that"]. I'd rather say that than guess.

## After posting

- Reply to every substantive reply the same day. Answer once, factually, then move on from hostile replies.
- Do not delete the unflattering tweets (7, 8, 11) if people push back.
- Log every piece of feedback in the retro doc (see `calendar.md`).
