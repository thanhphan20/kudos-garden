import { Suspense } from "react";
import { EntryScreen } from "@/features/workspace/EntryScreen";
import { GuestSignIn } from "@/features/workspace/GuestSignIn";
import { WorkspaceForm } from "@/features/workspace/WorkspaceForm";
import { createClient } from "@/lib/supabase/server";

export default function Join({ params }: { params: Promise<{ code: string }> }) {
  return (
    <EntryScreen title="Join the garden">
      <Suspense fallback={<p className="text-ink-2">Loading…</p>}>
        <JoinForm params={params} />
      </Suspense>
    </EntryScreen>
  );
}

async function JoinForm({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  return auth.user ? <WorkspaceForm code={code} /> : <GuestSignIn />;
}
