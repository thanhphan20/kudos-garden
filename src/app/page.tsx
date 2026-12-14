import { redirect } from "next/navigation";
import { Suspense } from "react";
import { EntryScreen } from "@/features/workspace/EntryScreen";
import { GuestSignIn } from "@/features/workspace/GuestSignIn";
import { WorkspaceForm } from "@/features/workspace/WorkspaceForm";
import { isSlug } from "@/lib/slug";
import { createClient } from "@/lib/supabase/server";

export default function Home() {
  return (
    <EntryScreen title="Kudos Garden">
      <Suspense fallback={<p className="text-ink-2">Loading…</p>}>
        <Onboarding />
      </Suspense>
    </EntryScreen>
  );
}

async function Onboarding() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return <GuestSignIn />;

  // RLS only returns workspaces the guest belongs to.
  const { data: workspace, error } = await supabase
    .from("workspaces")
    .select("slug")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (workspace && isSlug(workspace.slug)) redirect(`/${workspace.slug}`);

  return <WorkspaceForm />;
}
