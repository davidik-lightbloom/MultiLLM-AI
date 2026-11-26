// Shared bits of the OpenAI-compatible API (/v1/*): CORS and the error shape.
//
// Why the error shape matters: the official OpenAI SDKs read `error.message`
// from a failed response, so a body like {"error": "Out of credits."} (a bare
// string, which is what /api/query returns) surfaces as a blank or "undefined"
// error in the caller's app. /v1 therefore always answers failures in OpenAI's
// own shape: {"error": {"message", "type", "param", "code"}}.
//
// Why CORS: an agency prototyping against this from a browser sandbox, or a
// client app calling it directly, sends a preflight OPTIONS first and fails if
// it gets a 405. Auth here is a Bearer token in a header, never a cookie, so
// allowing any origin does not widen what a page can do with someone's session
// (we do not send Access-Control-Allow-Credentials, so browsers will not attach
// cookies cross-origin). It does mean an API key placed in browser code is
// public; the docs say to call this from a server.

export const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type, x-request-id, x-multillm-no-log",
  "Access-Control-Expose-Headers": "x-request-id, x-multillm-decision, x-multillm-cache, Retry-After",
  "Access-Control-Max-Age": "86400",
};

/** The reply to a CORS preflight. */
export function preflightResponse(): Response {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export type OpenAiErrorType =
  | "invalid_request_error"
  | "authentication_error"
  | "permission_error"
  | "insufficient_quota"
  | "rate_limit_error"
  | "server_error";

export function errorTypeForStatus(status: number): OpenAiErrorType {
  if (status === 401) return "authentication_error";
  if (status === 402) return "insufficient_quota";
  if (status === 403) return "permission_error";
  if (status === 429) return "rate_limit_error";
  if (status >= 500) return "server_error";
  return "invalid_request_error";
}

export function openAiErrorBody(params: { message: string; type: OpenAiErrorType; code?: string | null; requestId?: string | null }) {
  return {
    error: {
      message: params.message,
      type: params.type,
      param: null,
      code: params.code ?? null,
      ...(params.requestId ? { request_id: params.requestId } : {}),
    },
  };
}

/**
 * Re-shapes a failed /api/query response into OpenAI's error format. The status
 * code is kept as is, and so are Retry-After and x-request-id (a caller needs
 * the latter for support). An error body that is already in OpenAI's shape, or
 * that cannot be parsed, is handled without throwing.
 */
export async function toOpenAiErrorResponse(response: Response, callerRequestId?: string | null): Promise<Response> {
  let body: any = null;
  try {
    body = await response.clone().json();
  } catch {
    // Not JSON: fall through to a generic message.
  }

  const raw = body?.error;
  const message =
    typeof raw === "string"
      ? raw
      : typeof raw?.message === "string"
        ? raw.message
        : response.statusText || `Request failed with status ${response.status}.`;
  const code = typeof body?.code === "string" ? body.code : typeof raw?.code === "string" ? raw.code : null;
  // The id the server assigned wins; failing that, echo the one the caller sent,
  // so they can always quote it back to us.
  const requestId = response.headers.get("x-request-id") || body?.request_id || callerRequestId || null;

  const headers = new Headers({ "Content-Type": "application/json", ...CORS_HEADERS });
  const retryAfter = response.headers.get("Retry-After");
  if (retryAfter) headers.set("Retry-After", retryAfter);
  if (requestId) headers.set("x-request-id", requestId);

  return new Response(
    JSON.stringify(openAiErrorBody({ message, type: errorTypeForStatus(response.status), code, requestId })),
    { status: response.status, headers },
  );
}
