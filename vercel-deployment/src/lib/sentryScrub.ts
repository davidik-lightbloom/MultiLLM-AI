// Removes sensitive request data from an error report before it leaves for
// Sentry. Used as `beforeSend` by both the server and the browser init.
//
// Why: a request to this app can carry things that must never reach a third
// party -- an `Authorization: Bearer mllm_...` API key, the internal service
// secret, session cookies, invite tokens in a URL, and search terms (which can
// be fragments of a user's prompt) in a query string. What Sentry attaches by
// default varies by SDK version and settings, so this strips them explicitly
// instead of relying on that.
//
// What it does NOT do: it cannot clean free text. An exception's message or a
// stack trace is whatever the failing code wrote, and could in principle contain
// user text. The privacy page says so.

// Minimal structural types: the scrubber only needs these fields, and this keeps
// it testable without importing the Sentry SDK.
interface ScrubbableEvent {
  request?: {
    url?: string;
    query_string?: unknown;
    cookies?: unknown;
    data?: unknown;
    headers?: Record<string, string>;
  };
  breadcrumbs?: { data?: Record<string, unknown> }[] | undefined;
}

// Header names (matched case-insensitively) to drop, plus anything that looks
// like a credential by name.
const SENSITIVE_HEADER = /^(authorization|cookie|set-cookie|proxy-authorization|x-internal-secret|x-api-key)$|token|secret|password|api[-_]?key/i;

function stripQuery(url: string): string {
  // Drop `?query` and `#fragment`, keep scheme, host and path.
  const cut = url.search(/[?#]/);
  return cut === -1 ? url : url.slice(0, cut);
}

/**
 * Returns the event with request bodies, cookies, credential-like headers and
 * URL query strings removed. Mutates and returns the same object, which is what
 * Sentry's `beforeSend` expects. Safe on events with no request at all.
 */
export function scrubSentryEvent<T extends object>(input: T): T {
  // Typed as `object` so Sentry's own ErrorEvent (and test fixtures) fit; only
  // the fields below are touched.
  const event = input as ScrubbableEvent;
  const request = event.request;
  if (request) {
    delete request.data;
    delete request.cookies;
    delete request.query_string;
    if (typeof request.url === "string") request.url = stripQuery(request.url);
    if (request.headers) {
      for (const name of Object.keys(request.headers)) {
        if (SENSITIVE_HEADER.test(name)) delete request.headers[name];
      }
    }
  }

  // Breadcrumbs record fetch/navigation URLs, which can carry the same query strings.
  for (const crumb of event.breadcrumbs ?? []) {
    const data = crumb.data;
    if (!data) continue;
    for (const field of ["url", "from", "to"]) {
      if (typeof data[field] === "string") data[field] = stripQuery(data[field] as string);
    }
  }

  return input;
}
