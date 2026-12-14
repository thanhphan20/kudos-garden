import { connection } from "next/server";
import { Suspense } from "react";
import { Garden } from "@/features/garden2d/Garden";
import {
  startOfUtcWeek,
  type GardenKudos,
  type GardenMember,
} from "@/features/garden2d/data";
import { ThankButton } from "@/features/kudos/ThankPanel";
import { getWorkspaceContext } from "@/features/workspace/context";

async function readRows<Row>(
  readPage: (
    from: number,
    to: number,
  ) => PromiseLike<{
    data: Row[] | null;
    error: { message: string } | null;
  }>,
): Promise<Row[]> {
  const pageSize = 1000;
  const rows: Row[] = [];

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await readPage(offset, offset + pageSize - 1);
    if (error) throw new Error(error.message);
    if (!data) return rows;
    rows.push(...data);
    if (data.length < pageSize) return rows;
  }
}

export default function WorkspacePage({
  params,
}: {
  params: Promise<{ workspace: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-5xl px-4 pt-8 sm:px-8 sm:pt-12">
          <p role="status" className="text-sm text-ink-2">
            Loading garden…
          </p>
        </main>
      }
    >
      <WorkspaceGarden params={params} />
    </Suspense>
  );
}

async function WorkspaceGarden({
  params,
}: {
  params: Promise<{ workspace: string }>;
}) {
  await connection();
  const { workspace: slug } = await params;
  const { supabase, workspace, me } = await getWorkspaceContext(slug);
  const [members, kudos] = await Promise.all([
    readRows<GardenMember>((from, to) =>
      supabase
        .from("members")
        .select("id, display_name, palette, hidden")
        .eq("workspace_id", workspace.id)
        .is("deleted_at", null)
        .order("display_name")
        .order("id")
        .range(from, to),
    ),
    readRows<GardenKudos>((from, to) =>
      supabase
        .from("kudos")
        .select("id, to_member, from_member, note, flower, created_at")
        .eq("workspace_id", workspace.id)
        .is("deleted_at", null)
        .order("created_at", { ascending: false })
        .order("id")
        .range(from, to),
    ),
  ]);

  return (
    <Garden
      workspaceName={workspace.name}
      slug={workspace.slug}
      members={members}
      kudos={kudos}
      weekStart={startOfUtcWeek(new Date())}
      thankButton={
        <ThankButton
          slug={workspace.slug}
          members={members.filter((member) => !member.hidden)}
          meId={me.id}
        />
      }
    />
  );
}
