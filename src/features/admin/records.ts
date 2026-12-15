import type { SupabaseClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { listAdminMembers, type AdminMember, type AdminResult } from "./server";

const batchSize = 1000;

export function revalidateAdminRecords(slug: string) {
  revalidatePath("/admin");
  revalidatePath("/admin/kudos");
  revalidatePath("/admin/members");
  revalidatePath("/");
  revalidatePath(`/${slug}`);
}

export async function loadAdminMembers(
  supabase: SupabaseClient,
  workspaceId: string,
): Promise<AdminResult<AdminMember[]>> {
  const members: AdminMember[] = [];
  for (let offset = 0; ; offset += batchSize) {
    const result = await listAdminMembers(supabase, workspaceId, {
      limit: batchSize,
      offset,
    });
    if (!result.ok) return result;
    members.push(...result.data);
    if (result.data.length < batchSize) return { ok: true, data: members };
  }
}

export async function checkAdminRows(
  supabase: SupabaseClient,
  workspaceId: string,
  table: "kudos" | "members",
  ids: string[],
) {
  const unique = [...new Set(ids)];
  const { data, error } = await supabase
    .from(table)
    .select("id")
    .eq("workspace_id", workspaceId)
    .in("id", unique);
  if (error) return "Something went wrong. Please try again.";
  if (data.length !== unique.length) {
    return table === "members"
      ? "Choose people from this garden."
      : "Some kudos are no longer available in this garden.";
  }
  return null;
}
