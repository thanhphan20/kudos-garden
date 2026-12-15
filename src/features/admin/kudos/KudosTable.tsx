"use client";

import { useActionState, useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { FlowerGlyph } from "@/features/garden2d/FlowerGlyph";
import { RecordDialog } from "../RecordDialog";
import { RecordDate } from "../RecordPage";
import type { AdminKudos } from "../server";
import { changeKudosAction } from "./actions";
import type { KudosPerson } from "./data";
import { KudosDialog } from "./KudosDialog";

export function KudosTable({
  rows,
  people,
}: {
  rows: AdminKudos[];
  people: KudosPerson[] | null;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );
  const [pending, startTransition] = useTransition();
  const names = new Map(
    people?.map((person) => [person.id, person.display_name]),
  );
  const checked = rows.filter((row) => selected.includes(row.id));
  const active = checked.filter((row) => !row.deleted_at).map((row) => row.id);
  const deleted = checked.filter((row) => row.deleted_at).map((row) => row.id);
  const allChecked = checked.length === rows.length;

  async function change(
    ids: string[],
    operation: "delete" | "restore" | "purge",
  ) {
    const result = await changeKudosAction({ ids, operation });
    if (result.ok) {
      setSelected((current) => current.filter((id) => !ids.includes(id)));
      const verb =
        operation === "restore"
          ? "restored"
          : operation === "purge"
            ? "permanently deleted"
            : "deleted";
      setMessage({ ok: true, text: `${result.data} kudos ${verb}.` });
    }
    return result;
  }

  function setDeleted(ids: string[], operation: "delete" | "restore") {
    setMessage(null);
    startTransition(async () => {
      const result = await change(ids, operation);
      if (!result.ok) setMessage({ ok: false, text: result.error });
    });
  }

  return (
    <>
      {message && (
        <p
          role={message.ok ? "status" : "alert"}
          className={message.ok ? "mb-3 text-sm" : "err mb-3"}
        >
          {message.text}
        </p>
      )}
      {rows.length === 0 ? (
        <p className="text-ink-2">No kudos match these filters.</p>
      ) : (
        <>
          {checked.length > 0 && (
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <p className="mr-2 text-sm">{checked.length} selected</p>
              {active.length > 0 && (
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={pending}
                  onClick={() => setDeleted(active, "delete")}
                >
                  Delete selected ({active.length})
                </Button>
              )}
              {deleted.length > 0 && (
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={pending}
                  onClick={() => setDeleted(deleted, "restore")}
                >
                  Restore selected ({deleted.length})
                </Button>
              )}
              {deleted.length === checked.length && (
                <PurgeDialog
                  count={deleted.length}
                  disabled={pending}
                  purge={() => change(deleted, "purge")}
                />
              )}
            </div>
          )}
          <div
            className="overflow-x-auto"
            tabIndex={0}
            role="region"
            aria-label="Kudos table"
          >
            <table className="w-full min-w-[49rem] text-left text-sm">
              <thead className="border-b border-[var(--line)] text-ink-2">
                <tr>
                  <th scope="col" className="p-2">
                    <input
                      type="checkbox"
                      aria-label="Select all kudos on this page"
                      checked={allChecked}
                      ref={(input) => {
                        if (input)
                          input.indeterminate =
                            checked.length > 0 && !allChecked;
                      }}
                      disabled={pending}
                      onChange={(event) =>
                        setSelected(
                          event.target.checked ? rows.map((row) => row.id) : [],
                        )
                      }
                    />
                  </th>
                  <th scope="col" className="p-2">
                    Flower
                  </th>
                  <th scope="col" className="p-2">
                    Giver → Receiver
                  </th>
                  <th scope="col" className="p-2">
                    Kind
                  </th>
                  <th scope="col" className="p-2">
                    Note
                  </th>
                  <th scope="col" className="p-2">
                    Created
                  </th>
                  <th scope="col" className="p-2">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {rows.map((row) => {
                  const giver = names.get(row.from_member) ?? "Unknown member";
                  const receiver = names.get(row.to_member) ?? "Unknown member";
                  return (
                    <tr key={row.id}>
                      <td className="p-2">
                        <input
                          type="checkbox"
                          aria-label={`Select ${row.kind} from ${giver} to ${receiver}`}
                          checked={selected.includes(row.id)}
                          disabled={pending}
                          onChange={(event) => {
                            const checked = event.target.checked;
                            setSelected((current) =>
                              checked
                                ? [...current, row.id]
                                : current.filter((id) => id !== row.id),
                            );
                          }}
                        />
                      </td>
                      <td className="p-2">
                        <FlowerGlyph
                          flower={row.flower}
                          className="size-10"
                          decorative={false}
                        />
                      </td>
                      <td className="min-w-32 p-2 wrap-anywhere">
                        {giver} → {receiver}
                      </td>
                      <td className="p-2 capitalize">{row.kind}</td>
                      <td className="max-w-64 p-2 whitespace-pre-wrap wrap-anywhere">
                        {row.note || "—"}
                      </td>
                      <td className="p-2">
                        <RecordDate value={row.created_at} />
                        {row.deleted_at && (
                          <span className="mt-1 block w-fit bg-[var(--wash)] px-2 py-0.5 text-xs font-semibold">
                            Deleted
                          </span>
                        )}
                      </td>
                      <td className="p-2">
                        <div className="flex flex-wrap gap-1">
                          {people && <KudosDialog row={row} people={people} />}
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={pending}
                            onClick={() =>
                              setDeleted(
                                [row.id],
                                row.deleted_at ? "restore" : "delete",
                              )
                            }
                          >
                            {row.deleted_at ? "Restore" : "Delete"}
                          </Button>
                          {row.deleted_at && (
                            <PurgeDialog
                              count={1}
                              disabled={pending}
                              purge={() => change([row.id], "purge")}
                            />
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}

function PurgeDialog({
  count,
  disabled,
  purge,
}: {
  count: number;
  disabled: boolean;
  purge: () => ReturnType<typeof changeKudosAction>;
}) {
  const [open, setOpen] = useState(false);
  return (
    <RecordDialog
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button size="sm" variant="secondary" disabled={disabled}>
          Delete permanently
        </Button>
      }
      title={`Permanently delete ${count} kudos?`}
      description="This cannot be undone."
    >
      {open && <PurgeForm purge={purge} close={() => setOpen(false)} />}
    </RecordDialog>
  );
}

function PurgeForm({
  purge,
  close,
}: {
  purge: () => ReturnType<typeof changeKudosAction>;
  close: () => void;
}) {
  const [result, submit, pending] = useActionState<
    Awaited<ReturnType<typeof changeKudosAction>> | null,
    FormData
  >(async () => {
    const result = await purge();
    if (result.ok) close();
    return result;
  }, null);

  return (
    <form action={submit} aria-busy={pending}>
      {result && !result.ok && (
        <p role="alert" className="err">
          {result.error}
        </p>
      )}
      <div className="row">
        <Button variant="secondary" onClick={close} disabled={pending}>
          Cancel
        </Button>
        <Button variant="danger" type="submit" disabled={pending}>
          {pending ? "Deleting…" : "Delete permanently"}
        </Button>
      </div>
    </form>
  );
}
