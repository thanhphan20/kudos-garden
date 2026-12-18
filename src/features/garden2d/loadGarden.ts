import { getViewerContext } from "@/features/workspace/context";
import { bannerMaterial } from "./banner";
import {
  startOfUtcWeek,
  type GardenBannerData,
  type GardenIsland,
  type GardenKudos,
  type GardenMember,
} from "./data";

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
  async function readBanner() {
    const columns = "id, message, tone, link_url, updated_at";
    // Admins can read inactive banners, so apply the live window here too.
    const query = (select: string) =>
      supabase
        .from("banners")
        .select(select)
        .eq("workspace_id", workspace.id)
        .eq("active", true)
        .or(`starts_at.is.null,starts_at.lte.${now}`)
        .or(`ends_at.is.null,ends_at.gt.${now}`)
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle<GardenBannerData>();
    const result = await query(`${columns}, material`);
    const { data } = result.error ? await query(columns) : result;
    return data && { ...data, material: bannerMaterial(data.material) };
  }
  const [islands, members, kudos, banner] = await Promise.all([
    readRows<GardenIsland>((from, to) =>
      supabase
        .from("islands")
        .select("id, name, colour, theme, created_at")
        .eq("workspace_id", workspace.id)
        .is("deleted_at", null)
        .order("created_at")
        .order("id")
        .range(from, to),
    ),
    readRows<GardenMember>((from, to) =>
      supabase
        .from("members")
        .select("id, display_name, palette, hidden, island_id, island_chosen_at")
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
    readBanner(),
  ]);

  return {
    workspace,
    me,
    islands,
    members,
    kudos,
    banner,
    weekStart: startOfUtcWeek(new Date()),
  };
}
