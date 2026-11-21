// Generates ready-to-run request snippets for the "Copy as" menu on a result,
// so a prompt tried in the UI can be reproduced from code with the same
// settings. Output is plain strings; nothing here touches the DOM.

export type SnippetLanguage = "curl" | "typescript" | "python";

export interface SnippetOptions {
  prompt: string;
  mode: "fast" | "deep";
  /** Origin of the API, no trailing slash (e.g. https://www.multillm.link). */
  baseUrl: string;
  localOnly?: boolean;
}

export const SNIPPET_LABELS: Record<SnippetLanguage, string> = {
  curl: "cURL",
  typescript: "TypeScript",
  python: "Python",
};

// The key is always an environment variable, never inlined: a snippet that
// gets pasted into a repo or a chat should not carry a secret.
const KEY_VAR = "MULTILLM_API_KEY";

function requestBody(o: SnippetOptions): Record<string, unknown> {
  return {
    prompt: o.prompt,
    mode: o.mode,
    ...(o.localOnly ? { local_only: true } : {}),
  };
}

// A single-quoted shell string: the only character needing care is the quote.
function shellQuote(s: string): string {
  return `'${s.replace(/'/g, `'\\''`)}'`;
}

// JSON.stringify output is valid TypeScript, and valid Python for strings,
// numbers and objects; booleans need the Python spellings.
function toPythonLiteral(value: unknown): string {
  if (value === true) return "True";
  if (value === false) return "False";
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>).map(
      ([k, v]) => `    ${JSON.stringify(k)}: ${toPythonLiteral(v)},`
    );
    return `{\n${entries.join("\n")}\n}`;
  }
  return JSON.stringify(value);
}

export function buildSnippet(language: SnippetLanguage, o: SnippetOptions): string {
  const url = `${o.baseUrl.replace(/\/+$/, "")}/api/query`;
  const body = requestBody(o);

  if (language === "curl") {
    return [
      `curl ${shellQuote(url)} \\`,
      `  -H "Authorization: Bearer $${KEY_VAR}" \\`,
      `  -H "Content-Type: application/json" \\`,
      `  -d ${shellQuote(JSON.stringify(body))}`,
    ].join("\n");
  }

  if (language === "typescript") {
    return [
      `const res = await fetch(${JSON.stringify(url)}, {`,
      `  method: "POST",`,
      `  headers: {`,
      `    Authorization: \`Bearer \${process.env.${KEY_VAR}}\`,`,
      `    "Content-Type": "application/json",`,
      `  },`,
      `  body: JSON.stringify(${JSON.stringify(body, null, 2).replace(/\n/g, "\n  ")}),`,
      `  signal: AbortSignal.timeout(90_000), // an ensemble answer can take 10-30 s`,
      `});`,
      `if (!res.ok) throw new Error(\`MultiLLM returned \${res.status}\`);`,
      `const data = await res.json();`,
      `console.log(data.answer);`,
    ].join("\n");
  }

  return [
    `import os`,
    `import requests`,
    ``,
    `resp = requests.post(`,
    `    ${JSON.stringify(url)},`,
    `    headers={"Authorization": f"Bearer {os.environ['${KEY_VAR}']}"},`,
    `    json=${toPythonLiteral(body).replace(/\n/g, "\n    ")},`,
    `    timeout=90,  # an ensemble answer can take 10-30 s`,
    `)`,
    `resp.raise_for_status()`,
    `print(resp.json()["answer"])`,
  ].join("\n");
}
