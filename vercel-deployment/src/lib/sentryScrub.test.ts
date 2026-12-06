import { describe, it, expect } from "vitest";
import { scrubSentryEvent } from "./sentryScrub";

describe("scrubSentryEvent", () => {
  it("removes the request body, cookies and query string", () => {
    const event = scrubSentryEvent({
      request: {
        url: "https://site.example/api/queries?q=my%20private%20prompt",
        query_string: "q=my%20private%20prompt",
        cookies: { "sb-access-token": "abc" },
        data: { prompt: "my private prompt" },
      },
    });
    expect(event.request).not.toHaveProperty("data");
    expect(event.request).not.toHaveProperty("cookies");
    expect(event.request).not.toHaveProperty("query_string");
    expect(JSON.stringify(event)).not.toContain("private");
  });

  it("strips the query string and fragment from the URL but keeps host and path", () => {
    const a = scrubSentryEvent({ request: { url: "https://site.example/team/accept?token=SECRETINVITE#frag" } });
    expect(a.request?.url).toBe("https://site.example/team/accept");
    const b = scrubSentryEvent({ request: { url: "https://site.example/docs#privacy" } });
    expect(b.request?.url).toBe("https://site.example/docs");
    const c = scrubSentryEvent({ request: { url: "https://site.example/docs" } });
    expect(c.request?.url).toBe("https://site.example/docs");
  });

  it("drops credential headers whatever their case, and keeps harmless ones", () => {
    const event = scrubSentryEvent({
      request: {
        headers: {
          Authorization: "Bearer mllm_pro_abcdef",
          authorization: "Bearer mllm_pro_abcdef",
          Cookie: "sb=1",
          "X-Internal-Secret": "shh",
          "x-api-key": "k",
          "x-custom-token": "t",
          "X-Session-Secret": "s",
          "user-agent": "Mozilla/5.0",
          "content-type": "application/json",
          "x-request-id": "r1",
        },
      },
    });
    expect(Object.keys(event.request!.headers!).sort()).toEqual(["content-type", "user-agent", "x-request-id"]);
    expect(JSON.stringify(event)).not.toMatch(/mllm_|shh|sb=1/);
  });

  it("strips query strings from breadcrumb URLs", () => {
    const event = scrubSentryEvent({
      breadcrumbs: [
        { data: { url: "/api/queries?q=secret%20words&limit=20", method: "GET" } },
        { data: { from: "/login?next=/dashboard", to: "/dashboard/history?q=x" } },
        { data: undefined },
        {},
      ],
    });
    expect(event.breadcrumbs![0].data).toEqual({ url: "/api/queries", method: "GET" });
    expect(event.breadcrumbs![1].data).toEqual({ from: "/login", to: "/dashboard/history" });
    expect(JSON.stringify(event)).not.toContain("secret");
  });

  it("leaves non-string breadcrumb fields alone", () => {
    const event = scrubSentryEvent({ breadcrumbs: [{ data: { url: 42, status_code: 200 } }] });
    expect(event.breadcrumbs![0].data).toEqual({ url: 42, status_code: 200 });
  });

  it("is safe on an event with no request, headers or breadcrumbs", () => {
    expect(scrubSentryEvent({ message: "boom" })).toEqual({ message: "boom" });
    expect(scrubSentryEvent({ request: {} })).toEqual({ request: {} });
  });

  it("keeps everything else on the event, such as the exception and its stack", () => {
    const exception = { values: [{ type: "Error", value: "kaboom", stacktrace: { frames: [{ filename: "a.ts" }] } }] };
    const event = scrubSentryEvent({ exception, level: "error", request: { url: "https://x.example/a?b=1" } });
    expect(event.exception).toBe(exception);
    expect(event.level).toBe("error");
  });

  it("returns the same object, as Sentry's beforeSend contract allows", () => {
    const event = { request: { url: "https://x.example/a?b=1" } };
    expect(scrubSentryEvent(event)).toBe(event);
  });
});
