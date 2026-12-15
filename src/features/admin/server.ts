// Typed access to the admin RPCs (migration 0005), with zod schemas for their inputs.
// Call these from server actions, after `const { supabase, workspace } = await requireAdmin()`.
// The database checks is_admin() on every call; the schemas only give friendly errors.
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { FlowerSchema } from "../../lib/ai/flower";
import { kindEnum, roleEnum } from "../../lib/db/schema";
import { BANNER_LIMIT, BANNER_MATERIALS, bannerGraphemes, bannerMaterial, type BannerMaterial } from "../garden2d/banner";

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
  SELF_DELETE: "You can't delete yourself.",
  ALREADY_ACTIVE: "This person has already rejoined, so they can't be restored.",
  MEMBER_NOT_DELETED: "Delete this member first.",
  MEMBER_IS_OWNER: "An owner can't be deleted permanently.",
  MEMBER_HAS_KUDOS: "This member has kudos, so they can only be deleted, not removed for good.",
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
export const setMemberDeletedSchema = z.object({ id: uuid, deleted: z.boolean() });
export const purgeMemberSchema = z.object({ id: uuid });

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

/** Soft delete (`deleted: true`) or restore. Their kudos stay as they are. */
export async function adminSetMemberDeleted(
  supabase: SupabaseClient,
  input: z.input<typeof setMemberDeletedSchema>,
): Promise<AdminResult> {
  const parsed = setMemberDeletedSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { error } = await supabase.rpc("admin_set_member_deleted", {
    p_id: parsed.data.id,
    p_deleted: parsed.data.deleted,
  });
  return error ? fail(error.message) : { ok: true, data: null };
}

/** Permanent. Only a deleted member who is not an owner and has no kudos. */
export async function adminPurgeMember(
  supabase: SupabaseClient,
  input: z.input<typeof purgeMemberSchema>,
): Promise<AdminResult> {
  const parsed = purgeMemberSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { error } = await supabase.rpc("admin_purge_member", { p_id: parsed.data.id });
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

// ───────── blocked words ─────────
// A plain table behind admin-only RLS (migration 0009); the database matches them, see contains_blocked_word.

const wordError = "Enter words of 1 to 40 characters.";
export const blockedWordSchema = z.string().trim().toLowerCase().min(1, wordError).max(40, wordError);
export const addBlockedWordsSchema = z.object({
  words: z.array(blockedWordSchema).min(1, "Enter at least one word.").max(100, "Add at most 100 words at a time."),
});
export const removeBlockedWordSchema = z.object({ word: blockedWordSchema });

/** Words separated by commas or new lines, without repeats. */
export function splitBlockedWords(text: string) {
  return [...new Set(text.split(/[,\n\r]+/).map((word) => word.trim().toLowerCase()).filter(Boolean))];
}

export type BlockedWord = { word: string; created_at: string };

const blockedWordFailure = (error: { code: string; message: string }) =>
  error.code === "42501" ? fail("FORBIDDEN") : error.code === "23514" ? { ok: false as const, error: wordError } : fail(error.message);

export async function listBlockedWords(
  supabase: SupabaseClient,
  workspaceId: string,
  { search = "", limit = 50, offset = 0 }: { search?: string; limit?: number; offset?: number } = {},
): Promise<({ ok: true; data: BlockedWord[]; total: number }) | { ok: false; error: string }> {
  let query = supabase
    .from("blocked_words")
    .select("word, created_at", { count: "exact" })
    .eq("workspace_id", workspaceId);
  // % and _ are wildcards in ilike, and \ escapes them.
  if (search) query = query.ilike("word", `%${search.replace(/[\\%_]/g, "\\$&")}%`);
  const { data, error, count } = await query.order("word").range(offset, offset + limit - 1);
  if (error?.code === "PGRST103" && offset > 0) return { ok: true, data: [], total: count ?? 0 };
  return error ? blockedWordFailure(error) : { ok: true, data: data ?? [], total: count ?? 0 };
}

/** Words already on the list are skipped. `data` is how many were new. */
export async function addBlockedWords(
  supabase: SupabaseClient,
  workspaceId: string,
  input: z.input<typeof addBlockedWordsSchema>,
): Promise<AdminResult<number>> {
  const parsed = addBlockedWordsSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { data, error } = await supabase
    .from("blocked_words")
    .upsert(
      [...new Set(parsed.data.words)].map((word) => ({ workspace_id: workspaceId, word })),
      { onConflict: "workspace_id,word", ignoreDuplicates: true },
    )
    .select("word");
  return error ? blockedWordFailure(error) : { ok: true, data: data.length };
}

export async function removeBlockedWord(
  supabase: SupabaseClient,
  workspaceId: string,
  input: z.input<typeof removeBlockedWordSchema>,
): Promise<AdminResult> {
  const parsed = removeBlockedWordSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { error } = await supabase
    .from("blocked_words")
    .delete()
    .eq("workspace_id", workspaceId)
    .eq("word", parsed.data.word);
  return error ? blockedWordFailure(error) : { ok: true, data: null };
}

// ───────── banner ─────────
// Banners are plain table rows; RLS lets only the workspace's admins write them.

const bannerDate = z.iso.datetime({ offset: true, error: "Enter a valid date and time." }).nullish();
const bannerErrors = {
  banners_message_length: `Enter a message of 1 to ${BANNER_LIMIT} characters.`,
  banners_material_check: "Choose Straw, Wood, Hedge or Flowers.",
  banners_tone: "Choose Info, Success or Warning.",
  banners_link_url: "Enter an http:// or https:// link of up to 500 characters, without spaces.",
  banners_window: "The end must be after the start.",
};

function bannerFailure(error: { code: string; message: string }): AdminResult<never> {
  if (error.code === "23514") {
    for (const [constraint, message] of Object.entries(bannerErrors)) {
      if (error.message.includes(constraint)) return { ok: false, error: message };
    }
  }
  if (error.code === "PGRST116") return { ok: false, error: "This banner is no longer available." };
  return fail(error.code === "42501" ? "FORBIDDEN" : error.message);
}

export const bannerSchema = z
  .object({
    id: uuid.optional(),
    workspaceId: uuid,
    message: z
      .string()
      .trim()
      .normalize()
      .min(1, "Enter a message.")
      .refine((message) => !/[\r\n\u2028\u2029]/u.test(message), "Enter a single line.")
      .refine((message) => bannerGraphemes(message).length <= BANNER_LIMIT && [...message].length <= 200, bannerErrors.banners_message_length),
    tone: z.enum(["info", "success", "warning"], bannerErrors.banners_tone).default("info"),
    material: z.enum(BANNER_MATERIALS, bannerErrors.banners_material_check).default("straw"),
    linkUrl: z
      .string()
      .trim()
      .regex(/^https?:\/\/\S+$/i, bannerErrors.banners_link_url)
      .refine((link) => [...link].length <= 500, bannerErrors.banners_link_url)
      .nullish()
      .or(z.literal("").transform(() => null)),
    active: z.boolean().default(false),
    startsAt: bannerDate,
    endsAt: bannerDate,
  })
  .refine((b) => !b.startsAt || !b.endsAt || new Date(b.endsAt) > new Date(b.startsAt), {
    message: bannerErrors.banners_window,
    path: ["endsAt"],
  });

export type AdminBanner = {
  id: string;
  workspace_id: string;
  message: string;
  tone: "info" | "success" | "warning";
  material: BannerMaterial;
  link_url: string | null;
  active: boolean;
  starts_at: string | null;
  ends_at: string | null;
  created_at: string;
  updated_at: string;
};

export async function listBanners(
  supabase: SupabaseClient,
  workspaceId: string,
  { limit, offset }: { limit: number; offset: number },
): Promise<AdminResult<{ banners: AdminBanner[]; asOf: number }>> {
  const { data, error } = await supabase
    .from("banners")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .order("id")
    .range(offset, offset + limit - 1)
    .returns<(Omit<AdminBanner, "material"> & { material?: BannerMaterial })[]>();
  if (error && error.code !== "PGRST103") return bannerFailure(error);
  const banners = (data ?? []).map((row) => ({ ...row, material: bannerMaterial(row.material) }));
  return { ok: true, data: { banners, asOf: Date.now() } };
}

/** Inserts, or updates when `id` is given. */
export async function saveBanner(
  supabase: SupabaseClient,
  input: unknown,
): Promise<AdminResult<AdminBanner>> {
  const parsed = bannerSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { id, workspaceId, message, tone, material, linkUrl, active, startsAt, endsAt } = parsed.data;
  const row = {
    workspace_id: workspaceId,
    message,
    tone,
    link_url: linkUrl ?? null,
    active,
    starts_at: startsAt ?? null,
    ends_at: endsAt ?? null,
  };
  const write = (values: typeof row & { material?: BannerMaterial }) =>
    (id
      ? supabase.from("banners").update(values).eq("id", id).eq("workspace_id", workspaceId)
      : supabase.from("banners").insert(values)
    ).select().single<AdminBanner>();
  let { data, error } = await write({ ...row, material });
  if (error && ["PGRST204", "42703"].includes(error.code) && error.message.includes("material")) {
    if (material !== "straw") return { ok: false, error: "Straw is available until the banner material migration is applied." };
    ({ data, error } = await write(row));
  }
  if (error) return bannerFailure(error);
  if (!data) return { ok: false, error: "This banner is no longer available." };
  return { ok: true, data: { ...data, material: bannerMaterial(data.material) } };
}

export async function deleteBanner(supabase: SupabaseClient, workspaceId: string, id: string): Promise<AdminResult> {
  if (!uuid.safeParse(id).success) return { ok: false, error: "Choose a valid banner." };
  const { error } = await supabase.from("banners").delete().eq("workspace_id", workspaceId).eq("id", id);
  return error ? bannerFailure(error) : { ok: true, data: null };
}

export async function makeBannerOnlyActive(
  supabase: SupabaseClient,
  workspaceId: string,
  id: string,
): Promise<AdminResult> {
  if (!uuid.safeParse(id).success) return { ok: false, error: "Choose a valid banner." };
  const banners = () => supabase.from("banners");
  const { data: selected, error: selectionError } = await banners()
    .update({ active: true })
    .eq("workspace_id", workspaceId)
    .eq("id", id)
    .select("updated_at")
    .single<{ updated_at: string }>();
  if (selectionError) return bannerFailure(selectionError);

  // Activate first so a failed second write does not switch off the whole garden.
  // Skip newer writes so concurrent requests cannot deactivate each other's selections.
  const { error } = await banners()
    .update({ active: false })
    .eq("workspace_id", workspaceId)
    .eq("active", true)
    .neq("id", id)
    .lt("updated_at", selected.updated_at);
  if (error) {
    return { ok: false, error: "This banner was activated, but other banners could not be turned off. Try again." };
  }

  const { data, error: checkError } = await banners()
    .select("id")
    .eq("workspace_id", workspaceId)
    .eq("active", true)
    .limit(2);
  return !checkError && data.length === 1 && data[0].id === id
    ? { ok: true, data: null }
    : { ok: false, error: "Could not confirm this is the only active banner. Try again." };
}
