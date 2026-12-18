"use server";

import { revalidatePath } from "next/cache";
import { randomFlower } from "@/lib/ai/flower";
import { getWorkspaceContext } from "@/features/workspace/context";
import { THEMES, THEME_IDS, type ThemeId } from "@/features/garden3d/themes";
import { islandErrorMessage } from "./island-picker";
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

export type IslandResult = { ok: true } | { ok: false; error: string };

export async function chooseIslandAction(
  slug: string,
  islandId: string,
): Promise<IslandResult> {
  const { supabase } = await getWorkspaceContext(slug);
  const { error } = await supabase.rpc("choose_island", { p_island: islandId });
  if (error) return { ok: false, error: islandErrorMessage(error.message) };
  revalidatePath(`/${slug}`);
  return { ok: true };
}

export async function createIslandAction(
  slug: string,
  name: string,
  theme: string,
): Promise<IslandResult> {
  const { supabase, workspace } = await getWorkspaceContext(slug);
  const trimmed = name.trim();
  if (trimmed.length < 1 || trimmed.length > 40)
    return { ok: false, error: "Enter a team name of 1 to 40 characters." };
  if (!(THEME_IDS as readonly string[]).includes(theme))
    return { ok: false, error: "Pick a theme for the island." };
  const { error } = await supabase.rpc("create_island", {
    p_workspace: workspace.id,
    p_name: trimmed,
    p_theme: theme,
    p_colour: THEMES[theme as ThemeId].colour,
  });
  if (error) return { ok: false, error: islandErrorMessage(error.message) };
  revalidatePath(`/${slug}`);
  return { ok: true };
}
