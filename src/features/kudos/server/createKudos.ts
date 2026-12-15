import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { kindEnum } from "../../../lib/db/schema";

const inputSchema = z.object({
  workspaceId: z.uuid(),
  toMemberId: z.uuid(),
  kind: z.enum(kindEnum.enumValues),
  note: z.string().max(80, "NOTE_TOO_LONG").optional(),
  flower: z.record(z.string(), z.unknown()),
});

export type CreateKudosInput = z.infer<typeof inputSchema>;

const MESSAGES: Record<string, string> = {
  NOT_MEMBER: "You are not a member of this garden.",
  BANNED: "You can no longer send thanks in this garden.",
  BAD_TARGET: "That person is not in this garden.",
  SELF_KUDOS: "You can't thank yourself.",
  NOTE_TOO_LONG: "Keep the note to 80 characters.",
  GIVE_LIMIT: "You've given all your thanks for today.",
  RECEIVE_LIMIT: "Their plot is full for today. Try again tomorrow.",
  SHOUT_LIMIT: "You've used all your shout-outs this week.",
  BLOCKED_WORDS: "Your note has a word that isn't allowed here. Please reword it.",
  SLOW_DOWN: "Slow down a little. Try again in a minute.",
  DUPLICATE_KUDOS: "You already sent them this note today. Write something new.",
};

const fail = (code: string) => ({
  ok: false as const,
  error: MESSAGES[code] ?? "Something went wrong. Please try again.",
});

export async function createKudos(supabase: SupabaseClient, input: CreateKudosInput) {
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const { workspaceId, toMemberId, kind, note, flower } = parsed.data;
  const { data, error } = await supabase.rpc("create_kudos", {
    p_workspace: workspaceId,
    p_to: toMemberId,
    p_kind: kind,
    p_note: note || null,
    p_flower: flower,
  });
  if (error) return fail(error.message);
  return { ok: true as const, kudos: data };
}
