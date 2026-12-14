import { getViewerContext } from "@/features/workspace/context";
import { startOfUtcWeek, type GardenKudos, type GardenMember } from "./data";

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

export async function loadGarden(slug: string) {
  const { supabase, workspace, me } = await getViewerContext(slug);
  const [members, kudos] = await Promise.all([
    readRows<GardenMember>((from, to) =>
      supabase
        .from("members")
        .select("id, display_name, palette, hidden")
        .eq("workspace_id", workspace.id)
        .is("deleted_at", null)
        .order("created_at")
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

  return {
    workspace,
    me,
    members,
    kudos,
    weekStart: startOfUtcWeek(new Date()),
  };
}
