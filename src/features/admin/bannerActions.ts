"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "./auth";
import { deleteBanner, makeBannerOnlyActive, saveBanner } from "./server";

function refreshBannerPaths(slug: string) {
  revalidatePath("/admin/banner");
  revalidatePath(slug === "garden" ? "/" : `/${slug}`);
}

export async function saveBannerAction(id: string | undefined, form: FormData) {
  const { supabase, workspace } = await requireAdmin();
  const result = await saveBanner(supabase, {
    id,
    workspaceId: workspace.id,
    message: form.get("message") ?? "",
    tone: form.get("tone"),
    material: form.get("material") ?? undefined,
    linkUrl: form.get("linkUrl"),
    active: form.get("active") === "on",
    startsAt: form.get("startsAt") || null,
    endsAt: form.get("endsAt") || null,
  });
  if (result.ok) refreshBannerPaths(workspace.slug);
  return result.ok ? null : result.error;
}

export async function deleteBannerAction(id: string) {
  const { supabase, workspace } = await requireAdmin();
  const result = await deleteBanner(supabase, workspace.id, id);
  if (result.ok) refreshBannerPaths(workspace.slug);
  return result.ok ? null : result.error;
}

export async function makeBannerOnlyActiveAction(id: string) {
  const { supabase, workspace } = await requireAdmin();
  const result = await makeBannerOnlyActive(supabase, workspace.id, id);
  // The first write can succeed even if turning off the other banners fails.
  refreshBannerPaths(workspace.slug);
  return result.ok ? null : result.error;
}
