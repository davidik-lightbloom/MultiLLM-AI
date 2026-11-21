// Guided tools: purpose-built forms that turn a few labelled inputs into one
// well-formed prompt for the same ensemble that powers the home page. The
// logic lives here, free of React, so validation and prompt-building are
// tested. Nothing here calls the network.

export interface ToolField {
  id: string;
  label: string;
  kind: "text" | "textarea" | "select";
  required: boolean;
  maxLength: number;
  placeholder?: string;
  rows?: number;
  /** For `select`: the only values accepted. The first is the default. */
  options?: string[];
  hint?: string;
}

export interface Tool {
  slug: string;
  title: string;
  tagline: string;
  description: string;
  submitLabel: string;
  fields: ToolField[];
  /** Shown beside the result; tools that touch factual claims say so plainly. */
  caveat: string;
  build: (values: Record<string, string>) => string;
}

const MAX_LONG = 4000;
const MAX_SHORT = 300;

export const REWRITE_TONES = ["Professional", "Friendly", "Concise", "Persuasive", "Plain English"];

export const TOOLS: Tool[] = [
  {
    slug: "fact-check",
    title: "Fact-check",
    tagline: "See where several models agree on a claim, and where they don't.",
    description:
      "Paste a claim or a short passage. Several models assess it independently and the result shows a verdict with the evidence, plus each model's own answer so you can see any disagreement.",
    submitLabel: "Check this claim",
    caveat:
      "Models can be wrong, including all of them at once, and they have no live access to the web. Treat this as a starting point and confirm anything important against a primary source.",
    fields: [
      {
        id: "claim",
        label: "Claim or passage",
        kind: "textarea",
        required: true,
        maxLength: MAX_LONG,
        rows: 6,
        placeholder: "e.g. Humans only use 10% of their brains.",
      },
    ],
    build: (v) =>
      [
        "Assess whether the claim below is accurate.",
        "Start with a one-line verdict: Supported, Partly supported, Not supported, or Can't tell.",
        "Then explain the key evidence, note any important caveats or context, and say what would change your answer.",
        "If you are not sure, say so rather than guessing. Do not invent sources.",
        "",
        `Claim:\n${v.claim}`,
      ].join("\n"),
  },
  {
    slug: "rewrite",
    title: "Rewrite",
    tagline: "Polish an email, message or paragraph in the tone you want.",
    description:
      "Paste some text and pick a tone. You get the rewrite, and each model's own version underneath so you can pick the one you like best.",
    submitLabel: "Rewrite",
    caveat: "Check the result before you send it. A rewrite should keep your meaning, but read it to be sure it does.",
    fields: [
      {
        id: "text",
        label: "Your text",
        kind: "textarea",
        required: true,
        maxLength: MAX_LONG,
        rows: 7,
        placeholder: "Paste the text you want rewritten.",
      },
      {
        id: "tone",
        label: "Tone",
        kind: "select",
        required: true,
        maxLength: MAX_SHORT,
        options: REWRITE_TONES,
      },
    ],
    build: (v) =>
      [
        `Rewrite the text below in a ${v.tone.toLowerCase()} tone.`,
        "Keep the original meaning and every fact. Do not add new claims, names or details.",
        "Return only the rewritten text, with no preamble or explanation.",
        "",
        `Text:\n${v.text}`,
      ].join("\n"),
  },
  {
    slug: "compare",
    title: "Compare and decide",
    tagline: "Weigh two options side by side and get a reasoned recommendation.",
    description:
      "Describe two options (two phones, two job offers, two approaches) and what matters to you. You get a pros and cons table and a recommendation with its assumptions.",
    submitLabel: "Compare",
    caveat:
      "The recommendation only knows what you tell it. For decisions with real money, health or legal consequences, use it to organise your thinking, not to replace advice from a professional.",
    fields: [
      {
        id: "optionA",
        label: "Option A",
        kind: "textarea",
        required: true,
        maxLength: MAX_LONG,
        rows: 4,
        placeholder: "e.g. Take the offer from Acme: higher salary, longer commute.",
      },
      {
        id: "optionB",
        label: "Option B",
        kind: "textarea",
        required: true,
        maxLength: MAX_LONG,
        rows: 4,
        placeholder: "e.g. Stay put: lower salary, fully remote.",
      },
      {
        id: "criteria",
        label: "What matters most to you",
        kind: "text",
        required: false,
        maxLength: MAX_SHORT,
        placeholder: "e.g. time with family, long-term growth",
        hint: "Optional, but it makes the recommendation much more useful.",
      },
    ],
    build: (v) =>
      [
        "Compare the two options below.",
        "First give a short markdown table of pros and cons for each option.",
        v.criteria
          ? `Then recommend one, weighing most heavily what matters to the user: ${v.criteria}.`
          : "Then recommend one, and state the criteria you used to choose.",
        "List the assumptions behind your recommendation, and say what would make the other option the better choice.",
        "",
        `Option A:\n${v.optionA}`,
        "",
        `Option B:\n${v.optionB}`,
      ].join("\n"),
  },
];

export function getTool(slug: string): Tool | undefined {
  return TOOLS.find((t) => t.slug === slug);
}

export type ValidationResult =
  | { ok: true; values: Record<string, string> }
  | { ok: false; errors: Record<string, string> };

/**
 * Cleans and checks raw form values against a tool's fields. Trims everything,
 * enforces required and length limits, and rejects a select value that is not
 * one of its options (so the prompt can never be built from a value the form
 * did not offer). Returns the cleaned values, ready for `tool.build`.
 */
export function validateValues(tool: Tool, raw: Record<string, string | undefined>): ValidationResult {
  const values: Record<string, string> = {};
  const errors: Record<string, string> = {};

  for (const field of tool.fields) {
    const value = (raw[field.id] ?? "").trim();
    values[field.id] = value;

    if (field.required && !value) {
      errors[field.id] = `${field.label} is required.`;
    } else if (value.length > field.maxLength) {
      errors[field.id] = `${field.label} must be ${field.maxLength.toLocaleString("en-US")} characters or fewer.`;
    } else if (field.kind === "select" && value && !field.options?.includes(value)) {
      errors[field.id] = `Choose one of the listed options for ${field.label}.`;
    }
  }

  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, values };
}
