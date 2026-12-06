import { describe, it, expect, vi, beforeEach } from "vitest";

// Proves the scrubber is actually attached to Sentry's init in both runtimes: a
// scrubber nobody calls protects nothing.
const sentry = vi.hoisted(() => ({
  init: vi.fn(),
  captureRequestError: vi.fn(),
  captureRouterTransitionStart: vi.fn(),
}));
vi.mock("@sentry/nextjs", () => sentry);

beforeEach(() => {
  sentry.init.mockClear();
  vi.resetModules();
  vi.unstubAllEnvs();
});

describe("server and edge Sentry init", () => {
  for (const runtime of ["nodejs", "edge"]) {
    it(`attaches the scrubber on the ${runtime} runtime, with tracing off`, async () => {
      vi.stubEnv("NEXT_RUNTIME", runtime);
      const { register } = await import("./instrumentation");
      // Imported after the module reset, so it is the same copy instrumentation.ts got.
      const { scrubSentryEvent } = await import("@/lib/sentryScrub");
      await register();

      expect(sentry.init).toHaveBeenCalledTimes(1);
      const options = sentry.init.mock.calls[0][0];
      expect(options.beforeSend).toBe(scrubSentryEvent);
      expect(options.tracesSampleRate).toBe(0);
    });
  }

  it("does not initialise Sentry under any other runtime", async () => {
    vi.stubEnv("NEXT_RUNTIME", "");
    const { register } = await import("./instrumentation");
    await register();
    expect(sentry.init).not.toHaveBeenCalled();
  });
});

describe("browser Sentry init", () => {
  it("attaches the scrubber, with tracing off", async () => {
    await import("./instrumentation-client");
    const { scrubSentryEvent } = await import("@/lib/sentryScrub");

    expect(sentry.init).toHaveBeenCalledTimes(1);
    const options = sentry.init.mock.calls[0][0];
    expect(options.beforeSend).toBe(scrubSentryEvent);
    expect(options.tracesSampleRate).toBe(0);
  });
});
