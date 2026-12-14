import { z } from "zod";
import { kindEnum } from "../../lib/db/schema";

const thankFormSchema = z.object({
  toMemberId: z.uuid({ error: "Choose someone to thank." }),
  kind: z.enum(kindEnum.enumValues, { error: "Choose a kind of thanks." }),
  note: z
    .string({ error: "Enter a note as text." })
    .max(80, "Keep the note to 80 characters.")
    .transform((note) => note.trim() || undefined)
    .optional(),
});

export function parseThankForm(formData: FormData) {
  const parsed = thankFormSchema.safeParse({
    toMemberId: formData.get("toMemberId"),
    kind: formData.get("kind"),
    note: formData.get("note") ?? undefined,
  });

  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0].message };
  }

  return { ok: true as const, data: parsed.data };
}
