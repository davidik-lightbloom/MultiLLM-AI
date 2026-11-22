import { describe, it, expect, vi, beforeEach } from "vitest";

// The share functions are driven against a scripted fake of Supabase's query
// builder: every chained call is recorded, and each terminal call
// (maybeSingle) returns the next queued result. That lets the branching (already
// shared, race, not found, column missing) be tested without a database. What
// it cannot show is that the real PostgREST accepts these query shapes; that
// needs the migration applied to a real project.

type Result = { data: unknown; error: { code?: string; message?: string } | null };
const state = vi.hoisted(() => ({ queue: [] as unknown[], calls: [] as { op: string; args: unknown[] }[] }));

function builder(): any {
  const chain: any = {};
  for (const op of ["select", "update", "eq", "is", "ilike", "order", "range"]) {
    chain[op] = (...args: unknown[]) => {
      state.calls.push({ op, args });
      return chain;
    };
  }
  chain.maybeSingle = () => {
    state.calls.push({ op: "maybeSingle", args: [] });
    return Promise.resolve(state.queue.shift() as Result);
  };
  return chain;
}

vi.mock("@/lib/supabase/client", () => ({
  createServerSupabaseClient: () => ({ from: () => builder(), rpc: vi.fn() }),
}));

import { createQueryShare, revokeQueryShare, getSharedQuery } from "./services";

const ok = (data: unknown): Result => ({ data, error: null });
const err = (code: string, message = ""): Result => ({ data: null, error: { code, message } });
const queue = (...results: Result[]) => state.queue.push(...results);
const opsOf = () => state.calls.map((c) => c.op);
const eqArgs = () => state.calls.filter((c) => c.op === "eq").map((c) => c.args);

beforeEach(() => {
  state.queue.length = 0;
  state.calls.length = 0;
});

describe("createQueryShare", () => {
  it("creates a token for an unshared query, scoped to the owner on every statement", async () => {
    queue(ok({ id: "q1", share_token: null }), ok({ share_token: "NEWTOKEN" }));

    const r = await createQueryShare("owner-1", "q1", "NEWTOKEN");

    expect(r).toEqual({ ok: true, token: "NEWTOKEN" });
    // Both the read and the write filter by id AND user_id.
    expect(eqArgs()).toEqual([
      ["id", "q1"],
      ["user_id", "owner-1"],
      ["id", "q1"],
      ["user_id", "owner-1"],
    ]);
    // The write is guarded so it only applies while still unshared.
    expect(state.calls.some((c) => c.op === "is" && c.args[0] === "share_token" && c.args[1] === null)).toBe(true);
  });

  it("returns the existing token without writing, so a second click never rotates a live link", async () => {
    queue(ok({ id: "q1", share_token: "EXISTING" }));

    const r = await createQueryShare("owner-1", "q1", "DIFFERENT");

    expect(r).toEqual({ ok: true, token: "EXISTING" });
    expect(opsOf()).not.toContain("update");
  });

  it("is not_found for a query that is missing or belongs to someone else", async () => {
    queue(ok(null));
    expect(await createQueryShare("owner-1", "q1", "T")).toEqual({ ok: false, reason: "not_found" });
    expect(opsOf()).not.toContain("update");
  });

  it("re-reads the winner when a concurrent request shared it first", async () => {
    // Read: unshared. Update: matched nothing (someone else got there). Re-read: their token.
    queue(ok({ id: "q1", share_token: null }), ok(null), ok({ share_token: "WINNER" }));

    expect(await createQueryShare("owner-1", "q1", "LOSER")).toEqual({ ok: true, token: "WINNER" });
  });

  it("reports an error, not success, if the race leaves no token anywhere", async () => {
    queue(ok({ id: "q1", share_token: null }), ok(null), ok({ share_token: null }));
    expect(await createQueryShare("owner-1", "q1", "T")).toEqual({ ok: false, reason: "error" });
  });

  it("reports 'unavailable' when the column does not exist yet (migration not applied)", async () => {
    queue(err("42703", "column queries.share_token does not exist"));
    expect(await createQueryShare("owner-1", "q1", "T")).toEqual({ ok: false, reason: "unavailable" });
  });

  it("reports 'unavailable' for PostgREST's schema-cache error on the update", async () => {
    queue(ok({ id: "q1", share_token: null }), err("PGRST204", "Could not find the 'share_token' column of 'queries' in the schema cache"));
    expect(await createQueryShare("owner-1", "q1", "T")).toEqual({ ok: false, reason: "unavailable" });
  });

  it("reports a generic error for any other database failure", async () => {
    queue(err("XX000", "connection reset"));
    expect(await createQueryShare("owner-1", "q1", "T")).toEqual({ ok: false, reason: "error" });
  });
});

describe("revokeQueryShare", () => {
  it("clears the token for the owner's query", async () => {
    queue(ok({ id: "q1" }));

    expect(await revokeQueryShare("owner-1", "q1")).toEqual({ ok: true, token: null });
    const update = state.calls.find((c) => c.op === "update")!;
    expect(update.args[0]).toEqual({ share_token: null });
    expect(eqArgs()).toEqual([
      ["id", "q1"],
      ["user_id", "owner-1"],
    ]);
  });

  it("is not_found when the query is not the caller's", async () => {
    queue(ok(null));
    expect(await revokeQueryShare("owner-1", "q1")).toEqual({ ok: false, reason: "not_found" });
  });

  it("reports 'unavailable' when the column is missing", async () => {
    queue(err("PGRST204", "Could not find the 'share_token' column"));
    expect(await revokeQueryShare("owner-1", "q1")).toEqual({ ok: false, reason: "unavailable" });
  });
});

describe("getSharedQuery", () => {
  it("returns only the prompt, answer and date, and looks up by token alone", async () => {
    queue(
      ok({
        prompt: "p",
        answer: "a",
        created_at: "2026-11-22T00:00:00Z",
        user_id: "owner-1", // must never be passed through
        candidates: [{ secret: true }],
      })
    );

    const r = await getSharedQuery("TOKEN");

    expect(r).toEqual({ prompt: "p", answer: "a", created_at: "2026-11-22T00:00:00Z" });
    expect(eqArgs()).toEqual([["share_token", "TOKEN"]]);
    // The select itself is narrow, not just the mapping afterwards.
    const select = state.calls.find((c) => c.op === "select")!;
    expect(String(select.args[0])).toBe("prompt, answer, created_at");
  });

  it("is null for an unknown or revoked token", async () => {
    queue(ok(null));
    expect(await getSharedQuery("NOPE")).toBeNull();
  });

  it("is null, not a throw, when the column does not exist or the lookup fails", async () => {
    queue(err("42703", "column queries.share_token does not exist"));
    expect(await getSharedQuery("T")).toBeNull();
  });
});
