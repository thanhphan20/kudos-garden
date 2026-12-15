"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui";
import { RecordDialog } from "../RecordDialog";
import type { AdminMember, AdminResult } from "../server";
import { purgeMemberAction, setMemberDeletedAction } from "./actions";

type Mode = "delete" | "restore" | "purge";

const copy: Record<Mode, { button: string; busy: string; title: string; text: string }> = {
  delete: {
    button: "Delete",
    busy: "Deleting…",
    title: "Delete",
    text: "They will disappear from the garden and from the pickers. Their kudos stay, and you can restore them later.",
  },
  restore: {
    button: "Restore",
    busy: "Restoring…",
    title: "Restore",
    text: "They will be back in the garden and the pickers.",
  },
  purge: {
    button: "Delete permanently",
    busy: "Deleting…",
    title: "Permanently delete",
    text: "This removes them for good and cannot be undone. Only members without any kudos can be removed this way.",
  },
};

/** One button with a confirm dialog. The database enforces who may do what; errors come back as messages. */
export function DeleteMemberDialog({
  member,
  mode,
}: {
  member: Pick<AdminMember, "id" | "display_name">;
  mode: Mode;
}) {
  const [open, setOpen] = useState(false);
  const { button, title } = copy[mode];
  return (
    <RecordDialog
      open={open}
      onOpenChange={setOpen}
      title={`${title} ${member.display_name}?`}
      trigger={
        <Button
          size="sm"
          variant="secondary"
          aria-label={`${button} ${member.display_name}`}
        >
          {button}
        </Button>
      }
    >
      {open && (
        <ConfirmForm member={member} mode={mode} close={() => setOpen(false)} />
      )}
    </RecordDialog>
  );
}

function ConfirmForm({
  member,
  mode,
  close,
}: {
  member: Pick<AdminMember, "id">;
  mode: Mode;
  close: () => void;
}) {
  const { button, busy, text } = copy[mode];
  const [result, submit, pending] = useActionState<AdminResult | null, FormData>(
    async () => {
      const done =
        mode === "purge"
          ? await purgeMemberAction({ id: member.id })
          : await setMemberDeletedAction({
              id: member.id,
              deleted: mode === "delete",
            });
      if (done.ok) close();
      return done;
    },
    null,
  );

  return (
    <form action={submit} aria-busy={pending}>
      <p>{text}</p>
      {result && !result.ok && (
        <p role="alert" className="err">
          {result.error}
        </p>
      )}
      <div className="row">
        <Button variant="secondary" onClick={close} disabled={pending}>
          Cancel
        </Button>
        <Button
          type="submit"
          variant={mode === "restore" ? "primary" : "danger"}
          disabled={pending}
        >
          {pending ? busy : button}
        </Button>
      </div>
    </form>
  );
}
