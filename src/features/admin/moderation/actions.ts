"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "../auth";
import {
  addBlockedWords,
  invalidAdminInput,
  removeBlockedWord,
  removeBlockedWordSchema,
  splitBlockedWords,
  type AdminResult,
} from "../server";

const addSchema = z.object({ text: z.string().max(5000, "That's too much text.") });

/** `text` holds words separated by commas or new lines. `data` is how many were new. */
export async function addBlockedWordsAction(
  input: z.input<typeof addSchema>,
): Promise<AdminResult<number>> {
  const { supabase, workspace } = await requireAdmin();
  const parsed = addSchema.safeParse(input);
  if (!parsed.success) return invalidAdminInput(parsed.error);
  const result = await addBlockedWords(supabase, workspace.id, {
    words: splitBlockedWords(parsed.data.text),
  });
  if (result.ok) revalidatePath("/admin/moderation");
  return result;
}

export async function removeBlockedWordAction(
  input: z.input<typeof removeBlockedWordSchema>,
): Promise<AdminResult> {
  const { supabase, workspace } = await requireAdmin();
  const result = await removeBlockedWord(supabase, workspace.id, input);
  if (result.ok) revalidatePath("/admin/moderation");
  return result;
}
