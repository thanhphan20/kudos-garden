import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const ADMIN_WORKSPACE = "garden";

/**
 * Who is looking at /admin, decided on the server. Only a signed-in, non-anonymous user who is an
 * active (not deleted, not banned) owner or admin member of the workspace passes: is_admin() checks
 * the members row, so a guest or a plain email account never does.
 */
export const getAdminContext = cache(async (slug: string = ADMIN_WORKSPACE) => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user || user.is_anonymous) return { status: "signed-out" as const };

  const { data: workspace } = await supabase
    .from("workspaces")
    .select("id, name, slug")
    .eq("slug", slug)
    .maybeSingle();
  if (!workspace) return { status: "forbidden" as const, email: user.email ?? null };

  const [admin, owner] = await Promise.all([
    supabase.rpc("is_admin", { ws: workspace.id }),
    supabase.rpc("is_owner", { ws: workspace.id }),
  ]);
  if (admin.data !== true) return { status: "forbidden" as const, email: user.email ?? null };

  return {
    status: "ok" as const,
    supabase,
    workspace,
    email: user.email ?? null,
    isOwner: owner.data === true,
  };
});

/**
 * Call at the top of every admin page, server action and route handler: layouts do not re-render
 * on client navigation, so the layout alone is not a guard. The database re-checks every write.
 */
export async function requireAdmin(slug?: string) {
  const context = await getAdminContext(slug);
  if (context.status === "signed-out") redirect("/admin/login");
  if (context.status === "forbidden") notFound();
  return context;
}
