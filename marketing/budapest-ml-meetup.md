# Budapest ML Meetup — Speaker / Lightning Talk Request

**Route:** Message organisers through Meetup: https://www.meetup.com/budapest-ml-meetup/
**Cost:** Likely free, no fee shown
**Audience:** 1,357 members; ML practitioners, researchers, engineers
**Next Event:** Probably spring 2027 (past events: 21 Apr, 9 Jun, 1 Dec 2026; none upcoming)

---

## Message Template

**Subject:** Lightning talk proposal: "Why your LLM is wrong on Sunday and right on Monday — and a free tool to see it"

Hi Budapest ML Meetup organisers,

I'm David, a developer in Budapest. I built **MultiLLM** — a free, open-source (MIT) tool that sends one prompt to several AI models at once (OpenAI, Gemini, Mistral, Groq, OpenRouter) and shows every model's answer beside a merged consensus response. It also has a "Check" mode that splits text into claims and has multiple models verify each independently with sources.

**The hook for your audience:** My first evaluation was *inconclusive* — too few providers answered — and I published that honestly rather than claiming "ensembles reduce hallucinations." The tool is slower (10–30s), can be wrong including all models at once, and has no accuracy evidence. But it makes model disagreement visible, which is exactly where a practitioner should pause and check.

**Proposed talk (10-15 min lightning):**
- The problem: single-model confidence vs. reality
- Why ensembles don't automatically fix it (with data from the inconclusive eval)
- Live demo: sending a prompt to 4 models and seeing where they diverge
- The "Check" mode for claim verification with sources
- Honest limitations and what's next

**Links:**
- Live: https://www.multillm.link
- Evaluation: https://www.multillm.link/test-results
- Repo: https://github.com/davidik-lightbloom/MultiLLM-AI

Happy to send slides or a short video preview first. Let me know if there's a spring 2027 slot.

Thanks,
David I.K.
Budapest, Hungary

---

## Notes

- Past events: 21 Apr, 9 Jun, 1 Dec 2026 — suggests ~quarterly cadence
- Next likely spring 2027 (March–May)
- Message organisers through Meetup (not email)
- Frame as "honest builder sharing a failed eval" — that's a refreshing angle for ML practitioners
- You send this yourself