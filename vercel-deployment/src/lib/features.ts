// Local-only mode answers with the small TinyGPT model that runs on the
// ensemble backend. That needs PyTorch, which the Vercel deployment leaves out
// to stay under the 500MB function limit (see api/query-ensemble/requirements.txt),
// so the mode is off by default. Set NEXT_PUBLIC_LOCAL_ONLY_AVAILABLE=1 only on a
// deployment whose backend has torch and the trained models installed.
//
// A function rather than a constant so it reads the environment at call time
// (tests flip it per case); the NEXT_PUBLIC_ name keeps it readable in the browser.
export function localOnlyAvailable(): boolean {
  return process.env.NEXT_PUBLIC_LOCAL_ONLY_AVAILABLE === "1";
}

export const LOCAL_ONLY_UNAVAILABLE_MESSAGE =
  "Local-only mode isn't available on this deployment. Add your own provider keys and run a normal query.";
