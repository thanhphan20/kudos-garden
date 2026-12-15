"use client";

import { useActionState, useId, useState } from "react";
import { Button, Combobox } from "@/components/ui";
import { RecordDialog } from "../RecordDialog";
import type { AdminMember, AdminResult } from "../server";
import { mergeMembersAction } from "./actions";

export type MemberKudosCounts = Record<
  string,
  { given: number; received: number; total: number }
>;

export function MergeDialog({
  members,
  counts,
}: {
  members: AdminMember[];
  counts: MemberKudosCounts;
}) {
  const [open, setOpen] = useState(false);
  return (
    <RecordDialog
      open={open}
      onOpenChange={setOpen}
      title="Merge duplicates"
      trigger={
        <Button
          disabled={
            members.length < 2 || !members.some((member) => !member.deleted_at)
          }
        >
          Merge duplicates
        </Button>
      }
    >
      {open && (
        <MergeForm
          members={members}
          counts={counts}
          close={() => setOpen(false)}
        />
      )}
    </RecordDialog>
  );
}

function MergeForm({
  members,
  counts,
  close,
}: {
  members: AdminMember[];
  counts: MemberKudosCounts;
  close: () => void;
}) {
  const id = useId();
  const [keepId, setKeepId] = useState("");
  const [removeId, setRemoveId] = useState("");
  const [confirming, setConfirming] = useState(false);
  const keep = members.find(
    (member) => member.id === keepId && !member.deleted_at,
  );
  const remove = members.find((member) => member.id === removeId);
  const nameCounts = new Map<string, number>();
  for (const { display_name } of members) {
    nameCounts.set(display_name, (nameCounts.get(display_name) ?? 0) + 1);
  }
  const options = members.map((member) => ({
    label: mergeLabel(member, (nameCounts.get(member.display_name) ?? 0) > 1),
    value: member.id,
    deleted: Boolean(member.deleted_at),
  }));
  const total = counts[removeId]?.total ?? 0;
  const [result, submit, pending] = useActionState<
    AdminResult | null,
    FormData
  >(async () => {
    if (!confirming || !keep || !remove) return null;
    const merged = await mergeMembersAction({ keepId, removeId });
    if (merged.ok) close();
    return merged;
  }, null);

  if (confirming && keep && remove) {
    return (
      <form action={submit} aria-busy={pending}>
        <p>
          Move {total} kudos from{" "}
          <strong>
            {options.find((option) => option.value === removeId)?.label}
          </strong>{" "}
          to{" "}
          <strong>
            {options.find((option) => option.value === keepId)?.label}
          </strong>
          . The removed member will be marked deleted. Kudos between these
          members will be soft-deleted.
        </p>
        {result && !result.ok && (
          <p className="err" role="alert">
            {result.error}
          </p>
        )}
        <div className="row">
          <Button
            variant="secondary"
            onClick={() => setConfirming(false)}
            disabled={pending}
          >
            Back
          </Button>
          <Button type="submit" variant="danger" disabled={pending}>
            {pending ? "Merging…" : "Confirm merge"}
          </Button>
        </div>
      </form>
    );
  }

  return (
    <div>
      <p className="label">Keep member</p>
      <Combobox
        idPrefix={`${id}-keep`}
        options={options.filter(
          (option) => !option.deleted && option.value !== removeId,
        )}
        label="Member to keep"
        changeLabel="Change member to keep"
        placeholder="Find the member to keep"
        emptyMessage="No matching members."
        value={keepId}
        onValueChange={setKeepId}
      />
      <p className="label">Remove member</p>
      <Combobox
        idPrefix={`${id}-remove`}
        options={options.filter((option) => option.value !== keepId)}
        label="Member to remove"
        changeLabel="Change member to remove"
        placeholder="Find the duplicate to remove"
        emptyMessage="No matching members."
        value={removeId}
        onValueChange={setRemoveId}
      />
      {keep && remove && (
        <p className="help" role="status">
          {total} kudos will move to {keep.display_name}, including soft-deleted
          kudos.
        </p>
      )}
      <div className="row">
        <Button disabled={!keep || !remove} onClick={() => setConfirming(true)}>
          Review merge
        </Button>
        <Button variant="secondary" onClick={close}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

function mergeLabel(member: AdminMember, repeated: boolean) {
  const deleted = member.deleted_at ? " (deleted)" : "";
  if (!repeated) return `${member.display_name}${deleted}`;
  const account = member.has_account ? "account" : "no account";
  return `${member.display_name}${deleted} · ${account} · ${member.id.slice(0, 8)}`;
}
