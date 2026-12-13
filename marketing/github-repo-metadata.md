# GitHub Repo Metadata — Set These in the Web UI

**Repo:** https://github.com/davidik-lightbloom/MultiLLM-AI

You must do this yourself in the browser (Settings → General), because the `gh` CLI is logged in as `imredavid64-glitch`, which has push but **not admin** on this repo.

---

## Description (one line, shown in About box)

```
BYOK multi-LLM ensemble tool. Send one prompt, get scored answers from OpenAI, Gemini, Mistral, Groq and more. Free software, you pay your providers.
```

---

## Website (Homepage)

```
https://www.multillm.link
```

---

## Topics (add all; GitHub allows up to 20)

```
llm
multi-llm
llm-comparison
llm-evaluation
byok
fact-checking
llm-ensemble
nextjs
python
fastapi
vercel
mit
opensource
ai-evaluation
model-comparison
```

---

## Release: v0.1.0

1. Go to Releases → "Create a new release"
2. Tag: `v0.1.0`
3. Target: `main` (or `feat/real-backend-and-check-mode` if you want the latest)
4. Title: `v0.1.0 — First BYOK release`
5. Description (copy/paste):

```markdown
First public release of MultiLLM as a BYOK (bring your own keys) multi-LLM ensemble tool.

**What it does**
- One prompt → multiple AI models (OpenAI, Gemini, Mistral, Groq, OpenRouter) in parallel
- Shows every model's answer beside a merged consensus response
- "Check" mode: splits text into claims, has multiple models verify each with sources
- Free software (MIT), you pay your own provider bills

**Honest state**
- Slower than a single model (10–30 seconds)
- Can be wrong, including all models at once
- No accuracy evidence yet — first evaluation was inconclusive: https://www.multillm.link/test-results
- Prompts go to third-party providers; pattern-based masking only; not for confidential material

**Links**
- Live: https://www.multillm.link
- Evaluation: https://www.multillm.link/test-results
- Docs: https://www.multillm.link/docs
```

6. Check "This is a pre-release" if you want, or leave unchecked
7. Publish release

---

## Social Preview Image

After the release, upload a 1280×640 screenshot/GIF of the disagreement view (the page showing multiple model answers side by side) in Settings → General → Social Preview.

---

## Quick Links

- Settings → General: https://github.com/davidik-lightbloom/MultiLLM-AI/settings
- Releases: https://github.com/davidik-lightbloom/MultiLLM-AI/releases
- Topics: https://github.com/davidik-lightbloom/MultiLLM-AI/settings (same page, scroll down)