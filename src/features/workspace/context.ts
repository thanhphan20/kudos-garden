import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Shared seam for every /[workspace] page: the workspace, the signed-in guest's member row, and a server client. */
export async function getWorkspaceContext(slug: string) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/");

  // RLS only returns a workspace the caller is a member of.
  const { data: workspace } = await supabase
    .from("workspaces")
    .select("id, name, slug, rules, invite_code")
    .eq("slug", slug)
    .maybeSingle();
  if (!workspace) notFound();

  const { data: me } = await supabase
    .from("members")
    .select("id, display_name, role, island_id, palette, hidden")
    .eq("workspace_id", workspace.id)
    .eq("user_id", auth.user.id)
    .is("deleted_at", null)
    .single();
  if (!me) notFound();

  return { supabase, workspace, me };
}
