"use client";

import { useActionState, useId, useState } from "react";
import { Button } from "@/components/ui";
import { RecordDialog } from "../RecordDialog";
import { RecordSelect } from "../RecordPage";
import type { AdminMember, AdminResult } from "../server";
import { saveMemberAction } from "./actions";

const roles = [
  "member",
  "admin",
  "owner",
] as const satisfies readonly AdminMember["role"][];

export function MemberDialog({
  member,
  isOwner,
}: {
  member: AdminMember;
  isOwner: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <RecordDialog
      open={open}
      onOpenChange={setOpen}
      title={`Manage ${member.display_name}`}
      trigger={
        <Button
          size="sm"
          variant="secondary"
          aria-label={`Manage ${member.display_name}`}
        >
          Manage
        </Button>
      }
    >
      {open && (
        <MemberForm
          member={member}
          isOwner={isOwner}
          close={() => setOpen(false)}
        />
      )}
    </RecordDialog>
  );
}

function MemberForm({
  member,
  isOwner,
  close,
}: {
  member: AdminMember;
  isOwner: boolean;
  close: () => void;
}) {
  const id = useId();
  const [original] = useState(member);
  const wasBanned = Boolean(original.banned_at);
  const [name, setName] = useState(original.display_name);
  const [hidden, setHidden] = useState(original.hidden);
  const [role, setRole] = useState(original.role);
  const [banned, setBanned] = useState(wasBanned);
  const canChangeBan =
    (isOwner || original.role === "member") && (role !== "owner" || wasBanned);
  const changes = {
    displayName: name.trim() !== original.display_name ? name : undefined,
    hidden: hidden !== original.hidden ? hidden : undefined,
    role: isOwner && role !== original.role ? role : undefined,
    banned: banned !== wasBanned && canChangeBan ? banned : undefined,
  };
  const changed = Object.values(changes).some((value) => value !== undefined);

  const [result, submit, pending] = useActionState<
    AdminResult | null,
    FormData
  >(async () => {
    const saved = await saveMemberAction({ id: original.id, ...changes });
    if (saved.ok) close();
    return saved;
  }, null);

  return (
    <form action={submit} aria-busy={pending}>
      <fieldset disabled={pending} className="min-w-0">
        <label htmlFor={`${id}-name`}>Display name</label>
        <input
          id={`${id}-name`}
          className="field"
          required
          maxLength={40}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <label htmlFor={`${id}-hidden`}>Plot visibility</label>
        <RecordSelect
          id={`${id}-hidden`}
          value={hidden ? "hidden" : "shown"}
          onChange={(event) => setHidden(event.target.value === "hidden")}
        >
          <option value="shown">Shown</option>
          <option value="hidden">Hidden</option>
        </RecordSelect>
        {isOwner && (
          <>
            <label htmlFor={`${id}-role`}>Role</label>
            <RecordSelect
              className="capitalize"
              id={`${id}-role`}
              value={role}
              onChange={(event) => {
                const nextRole = roles.find(
                  (value) => value === event.target.value,
                );
                if (nextRole) setRole(nextRole);
              }}
            >
              {roles.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </RecordSelect>
          </>
        )}
        {canChangeBan && (
          <>
            <label htmlFor={`${id}-banned`}>Ban status</label>
            <RecordSelect
              id={`${id}-banned`}
              value={banned ? "banned" : "allowed"}
              onChange={(event) => setBanned(event.target.value === "banned")}
            >
              <option value="allowed">Unbanned</option>
              <option value="banned">Banned</option>
            </RecordSelect>
          </>
        )}
        {result && !result.ok && (
          <p className="err" role="alert">
            {result.error}
          </p>
        )}
        <div className="row">
          <Button type="submit" disabled={pending || !changed || !name.trim()}>
            {pending ? "Saving…" : "Save changes"}
          </Button>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
        </div>
      </fieldset>
    </form>
  );
}
