import type { SupabaseClient } from "@supabase/supabase-js";
import type { AdminKudos, AdminResult } from "../server";

export const kudosKinds = [
  "thanks",
  "kudos",
  "shout",
] as const satisfies readonly AdminKudos["kind"][];

export type KudosPerson = {
  id: string;
  display_name: string;
  label: string;
  deleted_at: string | null;
  palette: string[];
};

export async function listKudosPeople(
  supabase: SupabaseClient,
  workspaceId: string,
): Promise<AdminResult<KudosPerson[]>> {
  const people: Omit<KudosPerson, "label">[] = [];
  const limit = 1000;
  for (let offset = 0; ; offset += limit) {
    const { data, error } = await supabase
      .from("members")
      .select("id, display_name, deleted_at, palette")
      .eq("workspace_id", workspaceId)
      .order("display_name")
      .order("id")
      .range(offset, offset + limit - 1);
    if (error)
      return { ok: false, error: "Couldn't load the members of this garden." };
    people.push(
      ...data.map((person) => ({
        ...person,
        palette: Array.isArray(person.palette)
          ? person.palette.filter(
              (color): color is string => typeof color === "string",
            )
          : [],
      })),
    );
    if (data.length < limit) break;
  }
  const nameCounts = new Map<string, number>();
  for (const { display_name } of people) {
    nameCounts.set(display_name, (nameCounts.get(display_name) ?? 0) + 1);
  }
  return {
    ok: true,
    data: people.map((person) => {
      const deleted = person.deleted_at ? " (deleted)" : "";
      const repeated = (nameCounts.get(person.display_name) ?? 0) > 1;
      const suffix = repeated ? ` · ${person.id.slice(0, 8)}` : "";
      return { ...person, label: `${person.display_name}${deleted}${suffix}` };
    }),
  };
}
