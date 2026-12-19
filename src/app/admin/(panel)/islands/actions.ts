"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/features/admin/auth";
import { THEME_IDS, THEMES } from "@/features/garden3d/themes";
import { islandErrorMessage } from "@/features/kudos/island-picker";

type Result = { ok: true } | { ok: false; error: string };

const id = z.uuid();
const name = z.string().trim().min(1, "Enter a name of 1 to 40 characters.").max(40, "Enter a name of 1 to 40 characters.");

function done(error: { message: string } | null): Result {
  if (error) return { ok: false, error: islandErrorMessage(error.message) };
  revalidatePath("/admin/islands");
  revalidatePath("/admin/members");
  revalidatePath("/");
  return { ok: true };
}

export async function saveIslandAction(input: { id: string; name: string; theme: string }): Promise<Result> {
  const { supabase, workspace } = await requireAdmin();
  const parsed = z.object({ id, name, theme: z.enum(THEME_IDS) }).safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const { error } = await supabase
    .from("islands")
    .update({ name: parsed.data.name, theme: parsed.data.theme })
    .eq("id", parsed.data.id)
    .eq("workspace_id", workspace.id);
  return done(error);
}

export async function createIslandAction(input: { name: string; theme: string }): Promise<Result> {
  const { supabase, workspace } = await requireAdmin();
  const parsed = z.object({ name, theme: z.enum(THEME_IDS) }).safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const { error } = await supabase.rpc("admin_create_island", {
    p_workspace: workspace.id,
    p_name: parsed.data.name,
    p_theme: parsed.data.theme,
    p_colour: THEMES[parsed.data.theme].colour,
  });
  return done(error);
}

export async function deleteIslandAction(islandId: string): Promise<Result> {
  const { supabase, workspace } = await requireAdmin();
  if (!id.safeParse(islandId).success) return { ok: false, error: "That isn't a valid id." };
  const { error } = await supabase
    .from("islands")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", islandId)
    .eq("workspace_id", workspace.id);
  return done(error);
}

export async function moveMemberAction(memberId: string, islandId: string): Promise<Result> {
  const { supabase, workspace } = await requireAdmin();
  if (!id.safeParse(memberId).success || !id.safeParse(islandId).success)
    return { ok: false, error: "That isn't a valid id." };
  const { error } = await supabase
    .from("members")
    .update({ island_id: islandId })
    .eq("id", memberId)
    .eq("workspace_id", workspace.id);
  return done(error);
}
