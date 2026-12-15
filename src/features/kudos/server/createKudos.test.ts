import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { createKudos } from "./createKudos";

const input = {
  workspaceId: "3f2b8c1e-9a4d-4c6b-8f1a-2d7e5b9c0a11",
  toMemberId: "7c9e6679-7425-40de-944b-e07fc1f90ae7",
  kind: "thanks" as const,
  flower: { species: "daisy" },
};

const client = (result: object) => {
  const rpc = vi.fn().mockResolvedValue(result);
  return { rpc, supabase: { rpc } as unknown as SupabaseClient };
};

describe("createKudos", () => {
  it("calls the create_kudos rpc and returns the row", async () => {
    const { rpc, supabase } = client({ data: { id: "k1" }, error: null });
    expect(await createKudos(supabase, input)).toEqual({ ok: true, kudos: { id: "k1" } });
    expect(rpc).toHaveBeenCalledWith("create_kudos", {
      p_workspace: input.workspaceId,
      p_to: input.toMemberId,
      p_kind: "thanks",
      p_note: null,
      p_flower: input.flower,
    });
  });

  it.each([
    ["NOT_MEMBER", "You are not a member of this garden."],
    ["BAD_TARGET", "That person is not in this garden."],
    ["SELF_KUDOS", "You can't thank yourself."],
    ["NOTE_TOO_LONG", "Keep the note to 80 characters."],
    ["GIVE_LIMIT", "You've given all your thanks for today."],
    ["RECEIVE_LIMIT", "Their plot is full for today. Try again tomorrow."],
    ["SHOUT_LIMIT", "You've used all your shout-outs this week."],
    ["BLOCKED_WORDS", "Your note has a word that isn't allowed here. Please reword it."],
    ["SLOW_DOWN", "Slow down a little. Try again in a minute."],
    ["DUPLICATE_KUDOS", "You already sent them this note today. Write something new."],
    ["connection refused", "Something went wrong. Please try again."],
  ])("maps %s", async (message, friendly) => {
    const { supabase } = client({ data: null, error: { message } });
    expect(await createKudos(supabase, input)).toEqual({ ok: false, error: friendly });
  });

  it("rejects invalid input without calling the database", async () => {
    const { rpc, supabase } = client({});
    expect(await createKudos(supabase, { ...input, note: "x".repeat(81) })).toEqual({
      ok: false,
      error: "Keep the note to 80 characters.",
    });
    expect(await createKudos(supabase, { ...input, toMemberId: "nope" })).toMatchObject({ ok: false });
    expect(rpc).not.toHaveBeenCalled();
  });
});
