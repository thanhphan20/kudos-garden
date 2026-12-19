import { Panel } from "@/components/ui";
import { requireAdmin } from "@/features/admin/auth";
import { MAX_ISLANDS } from "@/features/kudos/island-picker";
import { IslandRow, NewIslandForm } from "./IslandControls";

export default async function AdminIslandsPage() {
  const { supabase, workspace } = await requireAdmin();
  const [islands, members] = await Promise.all([
    supabase
      .from("islands")
      .select("id, name, theme")
      .eq("workspace_id", workspace.id)
      .is("deleted_at", null)
      .order("created_at")
      .order("id"),
    supabase.from("members").select("island_id").eq("workspace_id", workspace.id).is("deleted_at", null),
  ]);
  const counts = new Map<string, number>();
  for (const row of members.data ?? []) counts.set(row.island_id, (counts.get(row.island_id) ?? 0) + 1);

  return (
    <div className="mx-auto grid max-w-4xl gap-5">
      <header>
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Islands</h1>
        <p className="mt-2 max-w-xl text-ink-2">
          One island per team, up to 8. The first island is the main one and can&apos;t be deleted. An island can only
          be deleted once no one is on it.
        </p>
      </header>
      {islands.error ? (
        <p role="alert" className="err">
          Couldn&apos;t load islands.
        </p>
      ) : (
        <Panel aria-label="Islands" className="p-3 sm:p-4">
          <ul className="divide-y divide-[var(--line)]">
            {islands.data.map((island) => (
              <IslandRow key={island.id} island={island} members={counts.get(island.id) ?? 0} />
            ))}
          </ul>
          {islands.data.length < MAX_ISLANDS ? (
            <NewIslandForm />
          ) : (
            <p className="pt-3 text-sm text-ink-2">This garden has the maximum of {MAX_ISLANDS} islands.</p>
          )}
        </Panel>
      )}
    </div>
  );
}
