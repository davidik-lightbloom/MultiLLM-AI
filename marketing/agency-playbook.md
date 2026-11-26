# Budapest agency playbook (drafts; nothing has been sent)

Turns the six-point plan (problem first, proof, low-risk start, more than cold email, follow-up, learn from every no) into assets. Research behind it: `research/market-research.md` (compiled by an agent on 2026-11-25; every number has a URL there, several are marked UNVERIFIED, re-check before quoting).

## Positioning that survives the research

- **Say:** several models answer, you see each answer and one merged answer, differences are visible; if a provider fails the rest still answer. Slower, no accuracy guarantee.
- **Don't say:** better/more accurate answers, fewer hallucinations, money or hours saved. You have no data for any of these yet. "In money terms" (your point 1) has to wait for the pilot: the pilot's job is to produce the real number.
- **Closest competitor:** Perplexity's Model Council already shows agreement and disagreement between models (sources in the research file). The merge idea is also free in open-source "LLM council" repos. Your defensible edges are reliability (partial answers, `provider_failures`), an API/OpenAI-compatible endpoint, per-client project tagging, and a free local-to-Budapest relationship. Never pitch the merge as new.
- **Why the problem is real (not Hungarian-specific):** AgencyAnalytics 2026 reports 58% of agencies increased human review of AI output; Agency Edge 2026 reports 89% of clients expect full accountability for AI use. Both are survey/vendor figures from other markets. Use them as context with the source named, never as "Budapest agencies say".
- **Hungarian context:** KSH puts Hungarian firms' AI use at about 10% (2025) against about 20% EU-wide (Eurostat). Top barrier for firms planning AI: lack of expertise. Agencies are the experts others rely on, which is why "how we check AI output" is a client-facing question for them.
- **Regulation hook (not legal advice):** the EU AI Act's Article 4 (AI literacy, rewritten as a "measures" duty by the 2026 omnibus) and Article 50 (transparency, from 2 Aug 2026). Offering "a one-page AI-use disclosure for client contracts" is a content idea, but get it reviewed by a lawyer before publishing.

## 1. Pilot offer (your point 3). Decide these before any message goes out

The videos make no offer. Fill in, then reuse the same words everywhere.

| Term | Value |
|---|---|
| Who | First [PLACEHOLDER: 3–5] agencies |
| Length | [PLACEHOLDER: 4 weeks] |
| What they get | [PLACEHOLDER: e.g. paid plan features free; Pro limits = 10,000 credits/month per the plans table] |
| Founding price after the pilot | [PLACEHOLDER: real EUR price; `src/lib/pricing.ts` amounts are placeholders] locked for [PLACEHOLDER: 12 months] |
| What you ask in return | Feedback call at weeks 1 and 4; permission to name them as a reference [PLACEHOLDER: yes/no, in writing] |
| Success measure, agreed up front | [PLACEHOLDER: e.g. "number of times a team member found a disagreement that changed what they sent", counted by them; or senior review minutes on a sample of tasks, measured before and after] |
| Exit | They can stop at any point; at week 4 they choose continue or walk away |
| Onboarding | You set up their first client project with them on a call |

Payment is by email today (no payment processor). Say so plainly in the offer.

## 2. Reaching people (your point 4)

Ordered by what the research supports; none of these has been verified as effective for your market.

1. **Warm intros.** Ask five people you know to introduce you to one agency each. Use message A.
2. **LinkedIn from your own profile**, 2–5 posts a week (secondary source for the cadence). Start with the Agencies HU video (`video/POSTING-GUIDE.md`). Real mistakes you see, results from your own runs, what you learn in conversations.
3. **Meetup talks.** Confirmed groups with Meetup/Facebook pages: Full Stack Meetup Budapest, DevBP, GDG Budapest, User Experience Budapest (links in the research file). Check each group's speaker process first. Talk: "Showing where AI models disagree before work reaches a client", 10 minutes, one live run.
4. **Associations.** MAKSZ (agency association) and IAB Hungary / MRSZ. I found no confirmed speaker-call process; ask. IAB is reported to be separating from MRSZ in early 2027 (one report).
5. **Events:** the only confirmed dated ones in the window are the AI Builders Hackathon (4–6 Dec 2026, application deadline 30 Nov), SUPERWEEK (31 Jan–5 Feb 2027, analytics marketing) and the Marketplace & Cross-Border Summit (9–10 Feb 2027). Treat as places to attend and listen, not to pitch.
6. **Cold email.** Your own plan says cold email works worst. If you do it, check Hungarian and EU rules on unsolicited commercial messages first (I have not verified them), send one-to-one messages to a named person with a specific reason, include an easy opt-out, and keep it separate from the launch-community rules in `calendar.md` (no cold DMs there).

## 3. Messages

### A. Asking for an intro (EN)

> Hi [name], I'm building a tool that sends one question to several AI models and shows where their answers differ, aimed at agencies that use AI on client work. Do you know anyone at an agency who'd be willing to try it for a few weeks and tell me what's wrong with it? A two-line intro is plenty. Here's a 30-second video: [link]

### A. Asking for an intro (HU)

> Szia [név], egy olyan eszközt építek, ami ugyanazt a kérdést több AI-modellnek küldi el, és megmutatja, hol térnek el a válaszok. Ügynökségeknek szól, amelyek ügyfélmunkán is használnak AI-t. Ismersz valakit egy ügynökségnél, aki pár hétig kipróbálná, és megmondaná, mi nem jó benne? Elég egy kétsoros bemutatás. Itt egy 30 másodperces videó: [link]

### B. First message to an agency owner, after an intro or after they engaged (EN)

> Hi [name], [mutual contact] suggested I write. I'm the author of MultiLLM: it asks several AI models the same question and shows each model's answer next to one merged answer, so differences are visible before something goes to a client. It's slower than one model and it doesn't guarantee correctness; it shows where to look. I'm looking for [PLACEHOLDER: 3–5] Budapest agencies for a [PLACEHOLDER: 4-week] pilot on real client work. Could I show you in 20 minutes, using one of your real tasks? [video link]

### B. (HU)

> Szia [név], [közös ismerős] javasolta, hogy írjak. A MultiLLM szerzője vagyok: ugyanazt a kérdést több AI-modellnek küldi el, és egy összefésült válasz mellett megmutatja mindegyik modell válaszát, így az eltérések az ügyfélhez küldés előtt láthatók. Lassabb, mint egyetlen modell, és nem garantálja, hogy a válasz helyes; megmutatja, hol érdemes ellenőrizni. [PLACEHOLDER: 3–5] budapesti ügynökséget keresek egy [PLACEHOLDER: 4 hetes] pilotra valós ügyfélmunkán. Megmutathatom 20 percben, egy saját feladatotokon? [videó link]

### C. Follow-up after about a week (add something new; do not just "bump")

> Hi [name], one follow-up and then I'll leave it. Since my last note: [PLACEHOLDER: one real new thing, e.g. a result from your own comparison, a feature, a short write-up]. If a quick look isn't useful right now, tell me and I'll stop.

### D. Second follow-up (only if there was some engagement)

> Hi [name], [PLACEHOLDER: something specific to their work or a new result]. Happy to set up one of your tasks for you to try with no commitment. When would suit?

### E. When someone says no (ask one line, do not argue)

> Thanks for telling me. One line would help me a lot: was it price, timing, trust, or the problem isn't painful enough for you?

Log the answer. If the same reason comes up three times, change the pitch, the price or the product (your point 6).

## 4. Tracking (your point 5)

Spreadsheet columns: Agency | Contact | Source (intro / event / LinkedIn / other) | Date first touch | Video sent | Reply? | Date follow-up 1 | Date follow-up 2 | Status (new / talking / pilot / won / no) | Reason if no (price / timing / trust / not painful / other) | Next step | Date. Keep personal data out of the git repo (`pilot_accounts.xlsx` is already in `.gitignore`).

## 5. After the first pilot

The strongest asset is one real story from a named agency: what they did, for how long, what changed, in their words, with their written permission. Turn it into a LinkedIn post and a 45-second video (the Remotion project is set up; ask for a "CaseStudy" composition). Ask the happy agency directly who else should hear about it.
