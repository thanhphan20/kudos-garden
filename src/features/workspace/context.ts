import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * A garden anyone allowed to see it may render: members, and everyone for a public one.
 * `me` is null for a viewer who has not joined.
 */
export async function getViewerContext(slug: string) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();

  // RLS only returns workspaces that are public or the caller's own.
  const { data: workspace, error } = await supabase
    .from("workspaces")
    .select("id, name, slug, rules, invite_code")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!workspace) {
    if (!auth.user) redirect("/");
    notFound();
  }
  if (!auth.user) return { supabase, workspace, me: null };

  // Clients cannot read members.user_id, so the database finds the caller's row.
  const { data: meId, error: meError } = await supabase.rpc("my_member_id", { ws: workspace.id });
  if (meError) throw new Error(meError.message);
  if (!meId) return { supabase, workspace, me: null };

  const { data: me } = await supabase
    .from("members")
    .select("id, display_name, role, island_id, palette, hidden")
    .eq("id", meId)
    .single();
  return { supabase, workspace, me };
}

/** Shared seam for member-only pages and actions: the workspace, the caller's member row, and a server client. */
export async function getWorkspaceContext(slug: string) {
  const { supabase, workspace, me } = await getViewerContext(slug);
  if (!me) notFound();
  return { supabase, workspace, me };
}
