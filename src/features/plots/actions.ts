"use server";

import { revalidatePath } from "next/cache";
import { getWorkspaceContext } from "@/features/workspace/context";

// Matches the fallback palette for generated flowers.
const defaultPalette = ["#f2c14e", "#d9623b", "#4f6a33"];

export async function addPerson(slug: string, formData: FormData) {
  const name = formData.get("name");
  const displayName = typeof name === "string" ? name.trim() : "";
  if (!displayName) return { error: "Enter a name." };

  const { supabase, workspace, me } = await getWorkspaceContext(slug);
  const { error } = await supabase.from("members").insert({
    workspace_id: workspace.id,
    island_id: me.island_id,
    display_name: displayName,
    user_id: null,
    palette: defaultPalette,
  });

  if (error) return { error: "The person could not be added. Try again." };

  revalidatePath(`/${workspace.slug}`);
  return { error: null };
}
