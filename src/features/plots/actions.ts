"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getWorkspaceContext } from "@/features/workspace/context";

// Matches the fallback palette for generated flowers.
const defaultPalette = ["#f2c14e", "#d9623b", "#4f6a33"];
const displayName = z
  .string({ error: "Enter a name." })
  .trim()
  .min(1, "Enter a name.")
  .max(40, "Keep the name to 40 characters or fewer.");

export async function addPerson(slug: string, formData: FormData) {
  const name = displayName.safeParse(formData.get("name"));
  if (!name.success) return { error: name.error.issues[0].message };

  const { supabase, workspace, me } = await getWorkspaceContext(slug);
  const { error } = await supabase.from("members").insert({
    workspace_id: workspace.id,
    island_id: me.island_id,
    display_name: name.data,
    user_id: null,
    palette: defaultPalette,
  });

  if (error) {
    if (error.message === "BLOCKED_WORDS")
      return { error: "That name has a word that isn't allowed here. Please choose another." };
    if (error.message === "MEMBER_LIMIT")
      return { error: "You've added enough people for today. Try again tomorrow." };
    return { error: "The person could not be added. Try again." };
  }

  revalidatePath(`/${workspace.slug}`);
  return { error: null };
}
