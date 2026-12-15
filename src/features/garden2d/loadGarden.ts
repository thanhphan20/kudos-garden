import { getViewerContext } from "@/features/workspace/context";
import { startOfUtcWeek, type GardenBannerData, type GardenKudos, type GardenMember } from "./data";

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
  const now = new Date().toISOString();
  const [members, kudos, banner] = await Promise.all([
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
    // RLS already hides inactive banners from everyone but admins, who can read them all, so
    // the window is filtered here too. A banner must never break the garden: an error is no banner.
    supabase
      .from("banners")
      .select("id, message, tone, link_url, updated_at")
      .eq("workspace_id", workspace.id)
      .eq("active", true)
      .or(`starts_at.is.null,starts_at.lte.${now}`)
      .or(`ends_at.is.null,ends_at.gt.${now}`)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle<GardenBannerData>()
      .then(({ data }) => data),
  ]);

  return {
    workspace,
    me,
    members,
    kudos,
    banner,
    weekStart: startOfUtcWeek(new Date()),
  };
}
