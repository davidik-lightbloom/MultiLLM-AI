# PR for tensorchord/Awesome-LLMOps

**Repo:** https://github.com/tensorchord/Awesome-LLMOps
**Section to target:** "Observability" or "LLMOps Platforms" (whichever feels closer after you scan the current README)

---

## PR Title

Add MultiLLM: BYOK multi-LLM ensemble and claim-checking tool

---

## PR Description

MultiLLM is a free, open-source (MIT) tool that sends one prompt to several AI models at once and shows each model's answer beside a merged response. It also has a "Check" mode that splits text into claims and has multiple models verify each independently with sources.

**Why it fits Awesome-LLMOps:**
- Observability / evaluation: shows model disagreement in real time
- LLM routing / ensemble: BYOK multi-provider execution
- Honest eval: first published evaluation was inconclusive (linked on site)
- Self-hostable: Next.js + Python FastAPI, runs on Vercel or Docker

**Links:**
- Live: https://www.multillm.link
- Repo: https://github.com/davidik-lightbloom/MultiLLM-AI
- Evaluation: https://www.multillm.link/test-results
- License: MIT

**Entry format (alphabetical under Observability):**

```markdown
- [MultiLLM](https://www.multillm.link) - BYOK multi-LLM ensemble tool. Send one prompt, get scored answers from OpenAI, Gemini, Mistral, Groq and more. Includes "Check" mode for claim verification with sources. [MIT](https://github.com/davidik-lightbloom/MultiLLM-AI/blob/main/LICENSE)
```

---

## Checklist before submitting

- [ ] Repo has topics, description, homepage set to https://www.multillm.link
- [ ] v0.1.0 release exists
- [ ] README has a screenshot/GIF of the disagreement view
- [ ] You are submitting this PR yourself (awesome-lists require human submitters)
- [ ] One PR per suggestion, alphabetical within category