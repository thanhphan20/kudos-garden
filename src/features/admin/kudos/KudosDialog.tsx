"use client";

import { useActionState, useId, useState } from "react";
import { Button, Combobox } from "@/components/ui";
import { FlowerGlyph } from "@/features/garden2d/FlowerGlyph";
import { FlowerSchema, randomFlower, type FlowerKind } from "@/lib/ai/flower";
import { RecordDialog } from "../RecordDialog";
import { RecordSelect } from "../RecordPage";
import type { AdminKudos, AdminResult } from "../server";
import { saveKudosAction } from "./actions";
import { kudosKinds, type KudosPerson } from "./data";

export function KudosDialog({
  row,
  people,
}: {
  row?: AdminKudos;
  people: KudosPerson[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <RecordDialog
      open={open}
      onOpenChange={setOpen}
      title={row ? "Edit kudos" : "Create kudos"}
      trigger={
        <Button
          size={row ? "sm" : "md"}
          variant={row ? "secondary" : "primary"}
        >
          {row ? "Edit" : "Create kudos"}
        </Button>
      }
    >
      {open && (
        <KudosForm row={row} people={people} close={() => setOpen(false)} />
      )}
    </RecordDialog>
  );
}

function KudosForm({
  row,
  people,
  close,
}: {
  row?: AdminKudos;
  people: KudosPerson[];
  close: () => void;
}) {
  const id = useId();
  const [giver, setGiver] = useState(row?.from_member ?? "");
  const [receiver, setReceiver] = useState(row?.to_member ?? "");
  const [kind, setKind] = useState<FlowerKind>(row?.kind ?? "thanks");
  const [note, setNote] = useState(row?.note ?? "");
  const [flower, setFlower] = useState(
    () => FlowerSchema.safeParse(row?.flower).data,
  );

  function shuffle(nextReceiver = receiver, nextKind = kind) {
    const person = people.find((person) => person.id === nextReceiver);
    setFlower(
      person &&
        randomFlower({
          kind: nextKind,
          palette: person.palette,
          seed: crypto.getRandomValues(new Uint32Array(1))[0],
        }),
    );
  }

  function options(
    original: string | undefined,
    other: string,
    current: string,
  ) {
    return people
      .filter(
        (person) =>
          (!person.deleted_at || person.id === original) &&
          (person.id !== other || person.id === current),
      )
      .map((person) => ({
        value: person.id,
        label: person.label,
      }));
  }

  const [result, submit, pending] = useActionState<
    AdminResult | null,
    FormData
  >(async () => {
    if (!flower)
      return { ok: false, error: "Choose a receiver and shuffle a flower." };
    const saved = await saveKudosAction({
      id: row?.id,
      fromMemberId: giver,
      toMemberId: receiver,
      kind,
      note,
      flower,
    });
    if (saved.ok) close();
    return saved;
  }, null);

  return (
    <form action={submit} aria-busy={pending}>
      <fieldset disabled={pending} className="min-w-0">
        <p className="label">Giver</p>
        <Combobox
          idPrefix={`${id}-giver`}
          label="Giver"
          changeLabel="Change giver"
          placeholder="Find a giver"
          emptyMessage="No matching members."
          options={options(row?.from_member, receiver, giver)}
          value={giver}
          onValueChange={setGiver}
        />
        <p className="label">Receiver</p>
        <Combobox
          idPrefix={`${id}-receiver`}
          label="Receiver"
          placeholder="Find a receiver"
          emptyMessage="No matching members."
          options={options(row?.to_member, giver, receiver)}
          value={receiver}
          onValueChange={(value) => {
            setReceiver(value);
            shuffle(value);
          }}
        />
        {giver && giver === receiver && (
          <p className="err">Choose a different giver and receiver.</p>
        )}
        <label htmlFor={`${id}-kind`}>Kind</label>
        <RecordSelect
          className="capitalize"
          id={`${id}-kind`}
          value={kind}
          onChange={(event) => {
            const nextKind = kudosKinds.find(
              (value) => value === event.target.value,
            );
            if (nextKind) {
              setKind(nextKind);
              shuffle(receiver, nextKind);
            }
          }}
        >
          {kudosKinds.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </RecordSelect>
        <label htmlFor={`${id}-note`}>
          Note <span className="opt">(optional)</span>
        </label>
        <textarea
          id={`${id}-note`}
          className="field"
          rows={2}
          maxLength={80}
          aria-describedby={`${id}-note-count`}
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
        <p id={`${id}-note-count`} className="help">
          {note.length} / 80 characters
        </p>
        <div className="mt-3 flex min-h-16 items-center gap-3">
          {flower ? (
            <FlowerGlyph
              flower={flower}
              className="size-16"
              decorative={false}
            />
          ) : (
            <p className="text-sm text-ink-2">
              {receiver
                ? "Shuffle to choose a flower."
                : "Choose a receiver to preview a flower."}
            </p>
          )}
          <Button
            variant="secondary"
            size="sm"
            onClick={() => shuffle()}
            disabled={!receiver}
          >
            Shuffle
          </Button>
        </div>
        {result && !result.ok && (
          <p className="err" role="alert">
            {result.error}
          </p>
        )}
        <div className="row">
          <Button
            type="submit"
            disabled={
              pending || !giver || !receiver || giver === receiver || !flower
            }
          >
            {pending ? "Saving…" : row ? "Save changes" : "Create kudos"}
          </Button>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
        </div>
      </fieldset>
    </form>
  );
}
