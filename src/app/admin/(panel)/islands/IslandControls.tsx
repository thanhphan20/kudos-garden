"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { RecordSelect } from "@/features/admin/RecordPage";
import { THEME_IDS, THEMES } from "@/features/garden3d/themes";
import { createIslandAction, deleteIslandAction, moveMemberAction, saveIslandAction } from "./actions";

type Result = { ok: true } | { ok: false; error: string };

function useRun() {
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const run = (action: () => Promise<Result>) => {
    setError("");
    start(async () => {
      const result = await action().catch(() => ({ ok: false as const, error: "Something went wrong. Please try again." }));
      if (!result.ok) setError(result.error);
    });
  };
  return { error, pending, run };
}

export function NewIslandForm() {
  const [name, setName] = useState("");
  const [theme, setTheme] = useState<string>(THEME_IDS[0]);
  const { error, pending, run } = useRun();
  return (
    <form
      className="flex flex-wrap items-end gap-3 pt-3"
      onSubmit={(event) => {
        event.preventDefault();
        run(async () => {
          const result = await createIslandAction({ name, theme });
          if (result.ok) setName("");
          return result;
        });
      }}
    >
      <label className="grid min-w-40 flex-1 gap-1 text-sm font-semibold">
        New island name
        <input className="field" value={name} maxLength={40} required onChange={(e) => setName(e.target.value)} />
      </label>
      <label className="grid gap-1 text-sm font-semibold">
        Theme
        <RecordSelect value={theme} onChange={(e) => setTheme(e.target.value)}>
          {THEME_IDS.map((id) => (
            <option key={id} value={id}>
              {THEMES[id].emoji} {THEMES[id].label}
            </option>
          ))}
        </RecordSelect>
      </label>
      <Button type="submit" disabled={pending || !name.trim()}>
        Create island
      </Button>
      {error && (
        <p role="alert" className="err w-full">
          {error}
        </p>
      )}
    </form>
  );
}

export function IslandRow({
  island,
  members,
}: {
  island: { id: string; name: string; theme: string };
  members: number;
}) {
  const [name, setName] = useState(island.name);
  const [theme, setTheme] = useState(island.theme);
  const { error, pending, run } = useRun();
  const dirty = name.trim() !== island.name || theme !== island.theme;
  return (
    <li className="grid gap-2 py-3">
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          run(() => saveIslandAction({ id: island.id, name, theme }));
        }}
      >
        <label className="grid min-w-40 flex-1 gap-1 text-sm font-semibold">
          Name
          <input className="field" value={name} maxLength={40} required onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          Theme
          <RecordSelect value={theme} onChange={(e) => setTheme(e.target.value)}>
            {THEME_IDS.map((id) => (
              <option key={id} value={id}>
                {THEMES[id].emoji} {THEMES[id].label}
              </option>
            ))}
          </RecordSelect>
        </label>
        <Button type="submit" variant="secondary" disabled={pending || !dirty} aria-label={`Save ${island.name}`}>
          Save
        </Button>
        <Button
          type="button"
          variant="danger"
          disabled={pending}
          aria-label={`Delete ${island.name}`}
          onClick={() => run(() => deleteIslandAction(island.id))}
        >
          Delete
        </Button>
      </form>
      <p className="text-sm text-ink-2">
        {members} {members === 1 ? "member" : "members"}
      </p>
      {error && (
        <p role="alert" className="err">
          {error}
        </p>
      )}
    </li>
  );
}

export function MemberIslandSelect({
  memberId,
  memberName,
  islandId,
  islands,
}: {
  memberId: string;
  memberName: string;
  islandId: string;
  islands: { id: string; name: string }[];
}) {
  const { error, pending, run } = useRun();
  return (
    <>
      <RecordSelect
        aria-label={`Island for ${memberName}`}
        value={islandId}
        disabled={pending}
        onChange={(e) => run(() => moveMemberAction(memberId, e.target.value))}
      >
        {islands.map((island) => (
          <option key={island.id} value={island.id}>
            {island.name}
          </option>
        ))}
      </RecordSelect>
      {error && (
        <p role="alert" className="err">
          {error}
        </p>
      )}
    </>
  );
}
