"use server";

import { revalidatePath } from "next/cache";
import { randomFlower } from "@/lib/ai/flower";
import { getWorkspaceContext } from "@/features/workspace/context";
import { createKudos } from "./server/createKudos";
import { parseThankForm } from "./thank-form";

export type ThankResult = { ok: true } | { ok: false; error: string };

export async function thankAction(
  slug: string,
  formData: FormData,
): Promise<ThankResult> {
  const { supabase, workspace } = await getWorkspaceContext(slug);
  const parsed = parseThankForm(formData);
  if (!parsed.ok) return parsed;

  const { toMemberId, kind, note } = parsed.data;
  const { data: recipient, error } = await supabase
    .from("members")
    .select("palette")
    .eq("workspace_id", workspace.id)
    .eq("id", toMemberId)
    .is("deleted_at", null)
    .maybeSingle();

  if (error)
    return { ok: false, error: "Something went wrong. Please try again." };
  if (!recipient)
    return { ok: false, error: "That person is not in this garden." };

  const palette = Array.isArray(recipient.palette)
    ? recipient.palette.filter(
        (color): color is string => typeof color === "string",
      )
    : undefined;
  const flower = randomFlower({
    seed: crypto.getRandomValues(new Uint32Array(1))[0],
    kind,
    palette,
  });
  const result = await createKudos(supabase, {
    workspaceId: workspace.id,
    toMemberId,
    kind,
    note,
    flower,
  });
  if (!result.ok) return result;

  revalidatePath(`/${slug}`);
  return { ok: true };
}
