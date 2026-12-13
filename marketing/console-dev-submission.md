# Console.dev Submission

**Route:** Email hello@console.dev (no form; single human-sent email)
**Criteria:** https://console.dev/selection-criteria
**Cost:** Free (no fee stated)

---

## Email Template

**To:** hello@console.dev
**Subject:** Tool submission: MultiLLM — BYOK multi-LLM ensemble with claim-checking

Hi Console team,

**Tool:** MultiLLM
**URL:** https://www.multillm.link
**Repo:** https://github.com/davidik-lightbloom/MultiLLM-AI
**License:** MIT

**What it does:**
One prompt → several AI models (OpenAI, Gemini, Mistral, Groq, OpenRouter) in parallel. Shows every model's answer beside a merged consensus response. "Check" mode splits text into claims and has multiple models verify each independently with sources.

**Why it fits Console:**
- Developer tool, self-service signup (Supabase auth)
- Honest about limits: slower (10–30s), can be wrong including all models, first evaluation inconclusive (published at /test-results)
- Free software, you pay your own provider bills — no vendor lock-in
- Open source, self-hostable (Next.js + Python FastAPI)

**How a developer tries it alone:**
1. Go to https://www.multillm.link
2. Click "Try with your keys" (or /#try-it)
3. Add at least one provider key (OpenAI, Gemini, Mistral, Groq, or OpenRouter)
4. Send a prompt — no account needed for a single query; account saves history

**Transparent eval:** https://www.multillm.link/test-results (inconclusive, published honestly)

Thanks for considering it.
David I.K.
Budapest, Hungary

---

## Notes

- Criteria ask whether an individual developer can try it alone via self-service signup → BYOK tool qualifies (add key, send prompt)
- You send this email yourself from your own address
- Latest Console issue was 2026-12-10 (active)