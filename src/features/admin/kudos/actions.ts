"use server";

import { z } from "zod";
import { requireAdmin } from "../auth";
import { checkAdminRows, revalidateAdminRecords } from "../records";
import {
  adminCreateKudos,
  adminPurgeKudos,
  adminSetKudosDeleted,
  adminUpdateKudos,
  createKudosSchema,
  invalidAdminInput,
  purgeKudosSchema,
  type AdminResult,
} from "../server";

const saveSchema = createKudosSchema
  .omit({ workspaceId: true })
  .extend({ id: z.uuid().optional() });
const changeSchema = purgeKudosSchema.extend({
  operation: z.enum(["delete", "restore", "purge"]),
});

export async function saveKudosAction(
  input: z.input<typeof saveSchema>,
): Promise<AdminResult> {
  const { supabase, workspace } = await requireAdmin();
  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) return invalidAdminInput(parsed.error);
  const { id, ...fields } = parsed.data;
  if (fields.fromMemberId === fields.toMemberId) {
    return { ok: false, error: "Choose a different giver and receiver." };
  }
  if (id) {
    const error = await checkAdminRows(supabase, workspace.id, "kudos", [id]);
    if (error) return { ok: false, error };
  }
  const result = id
    ? await adminUpdateKudos(supabase, { id, ...fields })
    : await adminCreateKudos(supabase, {
        workspaceId: workspace.id,
        ...fields,
      });
  if (!result.ok) return result;
  revalidateAdminRecords(workspace.slug);
  return { ok: true, data: null };
}

export async function changeKudosAction(
  input: z.input<typeof changeSchema>,
): Promise<AdminResult<number>> {
  const { supabase, workspace } = await requireAdmin();
  const parsed = changeSchema.safeParse(input);
  if (!parsed.success) return invalidAdminInput(parsed.error);
  const { ids, operation } = parsed.data;
  const error = await checkAdminRows(supabase, workspace.id, "kudos", ids);
  if (error) return { ok: false, error };
  const result =
    operation === "purge"
      ? await adminPurgeKudos(supabase, { ids })
      : await adminSetKudosDeleted(supabase, {
          ids,
          deleted: operation === "delete",
        });
  if (result.ok) revalidateAdminRecords(workspace.slug);
  return result;
}
