// Typed access to the admin RPCs (migration 0005), with zod schemas for their inputs.
// Call these from server actions, after `const { supabase, workspace } = await requireAdmin()`.
// The database checks is_admin() on every call; the schemas only give friendly errors.
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { FlowerSchema } from "../../lib/ai/flower";
import { kindEnum, roleEnum } from "../../lib/db/schema";

export type AdminResult<T = null> = { ok: true; data: T } | { ok: false; error: string };

const MESSAGES: Record<string, string> = {
  FORBIDDEN: "You don't have permission to do that.",
  LAST_OWNER: "A garden needs at least one owner.",
  BAD_TARGET: "That person isn't in this garden.",
  SELF_KUDOS: "Someone can't thank themselves.",
  NOTE_TOO_LONG: "Keep the note to 80 characters.",
  BAD_FLOWER: "That flower isn't valid.",
  INVALID_NAME: "Enter a name of 1 to 40 characters.",
  NOT_DELETED: "Only deleted kudos can be removed for good. Delete them first.",
  TOO_MANY: "Select at most 500 at a time.",
};

const fail = (message: string): { ok: false; error: string } => ({
  ok: false,
  error: MESSAGES[message] ?? "Something went wrong. Please try again.",
});

const invalid = (error: z.ZodError) => {
  const issue = error.issues[0];
  if (issue.path[0] === "flower") return fail("BAD_FLOWER");
  return { ok: false as const, error: MESSAGES[issue.message] ?? issue.message };
};
export { invalid as invalidAdminInput };

const uuid = z.uuid("That isn't a valid id.");
const ids = z.array(uuid).min(1, "Select at least one.").max(500, "TOO_MANY");

// ───────── kudos ─────────

const kudosFields = {
  fromMemberId: uuid,
  toMemberId: uuid,
  kind: z.enum(kindEnum.enumValues),
  note: z.string().trim().max(80, "NOTE_TOO_LONG").nullish(),
  flower: FlowerSchema,
};
export const createKudosSchema = z.object({ workspaceId: uuid, ...kudosFields });
export const updateKudosSchema = z.object({ id: uuid, ...kudosFields });
export const setKudosDeletedSchema = z.object({ ids, deleted: z.boolean() });
export const purgeKudosSchema = z.object({ ids });

export type AdminKudos = {
  id: string;
  workspace_id: string;
  to_member: string;
  from_member: string;
  kind: (typeof kindEnum.enumValues)[number];
  note: string | null;
  flower: Record<string, unknown>;
  deleted_at: string | null;
  created_at: string;
};

/** No give/receive/shout limits apply. */
export async function adminCreateKudos(
  supabase: SupabaseClient,
  input: z.input<typeof createKudosSchema>,
): Promise<AdminResult<AdminKudos>> {
  const parsed = createKudosSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { workspaceId, fromMemberId, toMemberId, kind, note, flower } = parsed.data;
  const { data, error } = await supabase.rpc("admin_create_kudos", {
    p_workspace: workspaceId,
    p_from: fromMemberId,
    p_to: toMemberId,
    p_kind: kind,
    p_note: note || null,
    p_flower: flower,
  });
  return error ? fail(error.message) : { ok: true, data };
}

export async function adminUpdateKudos(
  supabase: SupabaseClient,
  input: z.input<typeof updateKudosSchema>,
): Promise<AdminResult<AdminKudos>> {
  const parsed = updateKudosSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { id, fromMemberId, toMemberId, kind, note, flower } = parsed.data;
  const { data, error } = await supabase.rpc("admin_update_kudos", {
    p_id: id,
    p_from: fromMemberId,
    p_to: toMemberId,
    p_kind: kind,
    p_note: note || null,
    p_flower: flower,
  });
  return error ? fail(error.message) : { ok: true, data };
}

/** Soft delete (`deleted: true`) or restore, in bulk. `data` is how many rows changed. */
export async function adminSetKudosDeleted(
  supabase: SupabaseClient,
  input: z.input<typeof setKudosDeletedSchema>,
): Promise<AdminResult<number>> {
  const parsed = setKudosDeletedSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { data, error } = await supabase.rpc("admin_set_kudos_deleted", {
    p_ids: parsed.data.ids,
    p_deleted: parsed.data.deleted,
  });
  return error ? fail(error.message) : { ok: true, data };
}

/** Permanent. Only kudos that are already soft-deleted. `data` is how many rows were removed. */
export async function adminPurgeKudos(
  supabase: SupabaseClient,
  input: z.input<typeof purgeKudosSchema>,
): Promise<AdminResult<number>> {
  const parsed = purgeKudosSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { data, error } = await supabase.rpc("admin_purge_kudos", { p_ids: parsed.data.ids });
  return error ? fail(error.message) : { ok: true, data };
}

/** Admins also see soft-deleted kudos here (RLS); everyone else never does. Newest first. */
export async function listAdminKudos(
  supabase: SupabaseClient,
  {
    workspaceId, status = "all", limit = 50, offset = 0, search, giver, receiver, memberId,
    kind, since, through,
  }: {
    workspaceId: string;
    status?: "active" | "deleted" | "all";
    limit?: number;
    offset?: number;
    search?: string;
    giver?: string;
    receiver?: string;
    memberId?: string;
    kind?: AdminKudos["kind"];
    since?: string;
    through?: string;
  },
): Promise<({ ok: true; data: AdminKudos[]; total: number }) | { ok: false; error: string }> {
  let query = search
    ? supabase.rpc("admin_search_kudos", { p_workspace: workspaceId, p_search: search }, { count: "exact" })
    : supabase.from("kudos").select("*", { count: "exact" }).eq("workspace_id", workspaceId);
  if (status === "active") query = query.is("deleted_at", null);
  if (status === "deleted") query = query.not("deleted_at", "is", null);
  if (giver) query = query.eq("from_member", giver);
  if (receiver) query = query.eq("to_member", receiver);
  if (memberId) query = query.or(`from_member.eq.${memberId},to_member.eq.${memberId}`);
  if (kind) query = query.eq("kind", kind);
  if (since) query = query.gte("created_at", since);
  if (through) query = query.lte("created_at", through);
  const ordered = query.order("created_at", { ascending: false }).order("id");
  const { data, error, count } = await ordered.range(offset, offset + limit - 1);
  if (error?.code === "PGRST103" && offset > 0) {
    // The last page can disappear when an admin removes or filters out its final row.
    const first = await ordered.range(0, 0);
    if (!first.error) return { ok: true, data: [], total: first.count ?? 0 };
  }
  return error ? fail(error.message) : { ok: true, data: data ?? [], total: count ?? 0 };
}

// ───────── members ─────────

// Omit (or null) a field to leave it unchanged.
export const setMemberSchema = z.object({
  id: uuid,
  displayName: z.string().trim().min(1, "INVALID_NAME").max(40, "INVALID_NAME").nullish(),
  hidden: z.boolean().nullish(),
  role: z.enum(roleEnum.enumValues).nullish(),
  banned: z.boolean().nullish(),
});
export const mergeMembersSchema = z.object({ keepId: uuid, removeId: uuid });

export type AdminMember = {
  id: string;
  display_name: string;
  role: (typeof roleEnum.enumValues)[number];
  hidden: boolean;
  banned_at: string | null;
  deleted_at: string | null;
  created_at: string;
  /** False for people added by name, who have nobody signed in as them. */
  has_account: boolean;
};

export async function adminSetMember(
  supabase: SupabaseClient,
  input: z.input<typeof setMemberSchema>,
): Promise<AdminResult> {
  const parsed = setMemberSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { id, displayName, hidden, role, banned } = parsed.data;
  const { error } = await supabase.rpc("admin_set_member", {
    p_id: id,
    p_display_name: displayName ?? null,
    p_hidden: hidden ?? null,
    p_role: role ?? null,
    p_banned: banned ?? null,
  });
  return error ? fail(error.message) : { ok: true, data: null };
}

/** Moves `removeId`'s kudos to `keepId`, then soft-deletes `removeId`. */
export async function adminMergeMembers(
  supabase: SupabaseClient,
  input: z.input<typeof mergeMembersSchema>,
): Promise<AdminResult> {
  const parsed = mergeMembersSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (parsed.data.keepId === parsed.data.removeId) return fail("BAD_TARGET");
  const { error } = await supabase.rpc("admin_merge_members", {
    p_keep: parsed.data.keepId,
    p_remove: parsed.data.removeId,
  });
  return error ? fail(error.message) : { ok: true, data: null };
}

/** Every member including deleted and banned ones, oldest first. user_id and email are never returned. */
export async function listAdminMembers(
  supabase: SupabaseClient,
  workspaceId: string,
  { limit = 1000, offset = 0 }: { limit?: number; offset?: number } = {},
): Promise<AdminResult<AdminMember[]>> {
  const { data, error } = await supabase
    .rpc("admin_list_members", { p_workspace: workspaceId })
    .range(offset, offset + limit - 1);
  return error ? fail(error.message) : { ok: true, data: data ?? [] };
}

// ───────── banner ─────────
// Banners are plain table rows; RLS lets only the workspace's admins write them.

const when = z.iso.datetime({ offset: true }).nullish();
export const bannerSchema = z
  .object({
    id: uuid.optional(),
    workspaceId: uuid,
    message: z.string().trim().min(1, "Enter a message.").max(200, "Keep the message to 200 characters."),
    tone: z.enum(["info", "success", "warning"]).default("info"),
    linkUrl: z
      .string()
      .trim()
      .max(500, "Keep the link under 500 characters.")
      .regex(/^https?:\/\/\S+$/i, "The link must start with http:// or https://")
      .nullish()
      .or(z.literal("").transform(() => null)),
    active: z.boolean().default(false),
    startsAt: when,
    endsAt: when,
  })
  .refine((b) => !b.startsAt || !b.endsAt || new Date(b.endsAt) > new Date(b.startsAt), {
    message: "The end must be after the start.",
    path: ["endsAt"],
  });

export type AdminBanner = {
  id: string;
  workspace_id: string;
  message: string;
  tone: "info" | "success" | "warning";
  link_url: string | null;
  active: boolean;
  starts_at: string | null;
  ends_at: string | null;
  created_at: string;
  updated_at: string;
};

export async function listBanners(supabase: SupabaseClient, workspaceId: string): Promise<AdminResult<AdminBanner[]>> {
  const { data, error } = await supabase
    .from("banners")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("updated_at", { ascending: false });
  return error ? fail(error.message) : { ok: true, data: data ?? [] };
}

/** Inserts, or updates when `id` is given. */
export async function saveBanner(
  supabase: SupabaseClient,
  input: z.input<typeof bannerSchema>,
): Promise<AdminResult<AdminBanner>> {
  const parsed = bannerSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { id, workspaceId, message, tone, linkUrl, active, startsAt, endsAt } = parsed.data;
  const row = {
    workspace_id: workspaceId,
    message,
    tone,
    link_url: linkUrl ?? null,
    active,
    starts_at: startsAt ?? null,
    ends_at: endsAt ?? null,
  };
  const { data, error } = await (id
    ? supabase.from("banners").update(row).eq("id", id).eq("workspace_id", workspaceId)
    : supabase.from("banners").insert(row)
  )
    .select()
    .single();
  return error ? fail(error.code === "42501" || error.code === "PGRST116" ? "FORBIDDEN" : error.message) : { ok: true, data };
}

export async function deleteBanner(supabase: SupabaseClient, id: string): Promise<AdminResult> {
  if (!uuid.safeParse(id).success) return fail("BAD_TARGET");
  const { error } = await supabase.from("banners").delete().eq("id", id);
  return error ? fail(error.message) : { ok: true, data: null };
}
