---
title: "I published an inconclusive evaluation of my multi-LLM tool — here's why that matters"
published: true
tags: ["showdev", "opensource", "ai", "llm", "evaluation"]
canonical_url: https://dev.to/yourusername/multillm-inconclusive-eval
---

I built **MultiLLM** — a BYOK (bring your own keys) tool that sends one prompt to several AI models at once (OpenAI, Gemini, Mistral, Groq, OpenRouter) and shows every model's answer beside one merged response. There's also a "Check" mode that splits a draft into claims and has multiple models verify each independently with sources.

**The honest version:** it's slower than a single model (10–30 seconds), it can be wrong — including all models at once — and I have *no evidence* that it's more accurate.

My first evaluation run was **inconclusive** because too few providers answered. I published that result anyway, on the site: https://www.multillm.link/test-results

---

## Why publish an inconclusive result?

Because the alternative is the usual launch pattern: claim "ensembles reduce hallucinations" with a cherry-picked benchmark, hide the failures, and hope nobody checks.

MultiLLM is free software (MIT). You pay your own provider bills. There's no moat, no locked-in dataset, no accuracy guarantee. The only thing I can offer is transparency: here's what it does, here's what it doesn't do, here's the first evaluation, and it came back empty.

If you're evaluating LLMs for fact-checking, research, or any work where a single wrong claim costs you credibility — you already know the problem. One model says X, another says Y. Which one do you trust? MultiLLM doesn't answer that. It shows you both, so *you* can decide where to check.

---

## What the evaluation actually tested

- 50 questions from the MMLU benchmark (mixed STEM/humanities)
- 4 providers configured: OpenAI, Gemini, Mistral, Groq
- Only 2 providers answered consistently; the others returned rate limits or auth errors
- Not enough data to say whether the ensemble helps, hurts, or does nothing

The evaluation runner is open source too: `vercel-deployment/scripts/eval-runner.ts`

---

## What's next

- Fix the provider reliability (the main blocker)
- Re-run with more questions and more providers
- Add a keyless demo mode so people can try it without API keys (currently BYOK-only, which is a barrier for Show HN / Product Hunt)

---

## Try it

https://www.multillm.link — bring your own keys, no account needed for a single prompt (account saves history).

The repo: https://github.com/davidik-lightbloom/MultiLLM-AI

---

**Honest feedback wanted.** If you try it and it's useless, tell me why. If it catches something a single model missed, tell me that too. Either way helps.

#showdev #opensource #llm #ai #evaluation