"use server";

import type { z } from "zod";
import { requireAdmin } from "../auth";
import { checkAdminRows, revalidateAdminRecords } from "../records";
import {
  adminMergeMembers,
  adminPurgeMember,
  adminSetMember,
  adminSetMemberDeleted,
  invalidAdminInput,
  mergeMembersSchema,
  purgeMemberSchema,
  setMemberDeletedSchema,
  setMemberSchema,
  type AdminResult,
} from "../server";

export async function saveMemberAction(
  input: z.input<typeof setMemberSchema>,
): Promise<AdminResult> {
  const { supabase, workspace, isOwner } = await requireAdmin();
  const parsed = setMemberSchema.safeParse(input);
  if (!parsed.success) return invalidAdminInput(parsed.error);
  if (parsed.data.role && !isOwner)
    return { ok: false, error: "Only an owner can change roles." };
  const error = await checkAdminRows(supabase, workspace.id, "members", [
    parsed.data.id,
  ]);
  if (error) return { ok: false, error };
  const result = await adminSetMember(supabase, parsed.data);
  if (result.ok) revalidateAdminRecords(workspace.slug);
  return result;
}

export async function mergeMembersAction(
  input: z.input<typeof mergeMembersSchema>,
): Promise<AdminResult> {
  const { supabase, workspace } = await requireAdmin();
  const parsed = mergeMembersSchema.safeParse(input);
  if (!parsed.success) return invalidAdminInput(parsed.error);
  const { keepId, removeId } = parsed.data;
  if (keepId === removeId)
    return { ok: false, error: "Choose two different members." };
  const error = await checkAdminRows(supabase, workspace.id, "members", [
    keepId,
    removeId,
  ]);
  if (error) return { ok: false, error };
  const result = await adminMergeMembers(supabase, parsed.data);
  if (result.ok) revalidateAdminRecords(workspace.slug);
  return result;
}

/** Soft delete (`deleted: true`) or restore. Their kudos stay as they are. */
export async function setMemberDeletedAction(
  input: z.input<typeof setMemberDeletedSchema>,
): Promise<AdminResult> {
  const { supabase, workspace } = await requireAdmin();
  const parsed = setMemberDeletedSchema.safeParse(input);
  if (!parsed.success) return invalidAdminInput(parsed.error);
  const error = await checkAdminRows(supabase, workspace.id, "members", [
    parsed.data.id,
  ]);
  if (error) return { ok: false, error };
  const result = await adminSetMemberDeleted(supabase, parsed.data);
  if (result.ok) revalidateAdminRecords(workspace.slug);
  return result;
}

/** Permanent: only a deleted member with no kudos who is not an owner. */
export async function purgeMemberAction(
  input: z.input<typeof purgeMemberSchema>,
): Promise<AdminResult> {
  const { supabase, workspace } = await requireAdmin();
  const parsed = purgeMemberSchema.safeParse(input);
  if (!parsed.success) return invalidAdminInput(parsed.error);
  const error = await checkAdminRows(supabase, workspace.id, "members", [
    parsed.data.id,
  ]);
  if (error) return { ok: false, error };
  const result = await adminPurgeMember(supabase, parsed.data);
  if (result.ok) revalidateAdminRecords(workspace.slug);
  return result;
}
