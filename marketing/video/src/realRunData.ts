// One real anonymous request to https://www.multillm.link/api/query on
// 2026-11-25 (fast mode). Copied from the saved response; nothing edited
// except provider display names (suffix "(OpenAI API)" dropped) and scores
// rounded to 2 decimals. The response's own "accuracy" field is deliberately
// NOT shown: it is a heuristic and the product makes no accuracy claim.
export const REAL = {
  date: '25 Nov 2026',
  prompt: 'Explain quantum computing in two sentences.',
  serverSeconds: 12.3,
  wallSeconds: 15.8,
  candidates: [
    {provider: 'Groq', persona: 'Risk Auditor', total: 0.62},
    {provider: 'Google Gemini', persona: 'Neutral Teacher', total: 0.59},
    {provider: 'OpenRouter', persona: 'Factual Analyst', total: 0.58},
  ],
  providerFailures: 0,
  answer:
    'Quantum computers process information with qubits that can exist in superpositions of 0 and 1 and become entangled, enabling algorithms such as Shor’s factoring or certain optimization and simulation tasks to run dramatically faster than any known classical method for those specific problems. However, the technology is still experimental—stable, error‑corrected, and scalable hardware remains uncertain, so practical advantages are currently limited to a narrow set of applications.',
} as const;
