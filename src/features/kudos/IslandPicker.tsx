"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { THEME_IDS, THEMES, type ThemeId } from "@/features/garden3d/themes";
import type { GardenIsland } from "@/features/garden2d/data";
import { chooseIslandAction, createIslandAction } from "./actions";
import { MAX_ISLANDS } from "./island-picker";

const NEW = "new";

/** "Which island is yours?" A radiogroup of the existing teams plus "New team…". */
export function IslandPicker({
  slug,
  islands,
  onDone,
}: {
  slug: string;
  islands: readonly GardenIsland[];
  onDone: () => void;
}) {
  const [choice, setChoice] = useState<string>(islands[0]?.id ?? NEW);
  const [name, setName] = useState("");
  const [theme, setTheme] = useState<ThemeId>("farm");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const canCreate = islands.length < MAX_ISLANDS;

  function submit() {
    setError("");
    start(async () => {
      const result =
        choice === NEW
          ? await createIslandAction(slug, name, theme).catch(failed)
          : await chooseIslandAction(slug, choice).catch(failed);
      if (result.ok) onDone();
      else setError(result.error);
    });
  }

  return (
    <form
      id="island-picker"
      aria-busy={pending}
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <fieldset role="radiogroup" aria-labelledby="ip-title">
        <legend id="ip-title">Which island is yours?</legend>
        {islands.map((island, index) => {
          const theme = THEMES[island.theme as ThemeId];
          return (
            <label className="choice" key={island.id}>
              <input
                type="radio"
                name="island"
                value={island.id}
                checked={choice === island.id}
                autoFocus={index === 0}
                onChange={() => setChoice(island.id)}
              />
              <span className="box" aria-hidden="true" />
              <span>
                {theme?.emoji ?? "🏝️"} {island.name}
                {theme && `: ${theme.label}`}
              </span>
            </label>
          );
        })}
        {canCreate && (
          <label className="choice">
            <input
              type="radio"
              name="island"
              value={NEW}
              checked={choice === NEW}
              onChange={() => setChoice(NEW)}
            />
            <span className="box" aria-hidden="true" />
            <span>➕ New team…</span>
          </label>
        )}
      </fieldset>

      {choice === NEW && (
        <>
          <label htmlFor="ip-name">Team name</label>
          <input
            className="field"
            id="ip-name"
            type="text"
            maxLength={40}
            autoComplete="off"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <fieldset role="radiogroup" aria-labelledby="ip-theme">
            <legend id="ip-theme">Theme</legend>
            {THEME_IDS.map((id) => (
              <label className="choice" key={id}>
                <input
                  type="radio"
                  name="theme"
                  value={id}
                  checked={theme === id}
                  onChange={() => setTheme(id)}
                />
                <span className="box" aria-hidden="true" />
                <span>
                  {THEMES[id].emoji} {THEMES[id].label}
                </span>
              </label>
            ))}
          </fieldset>
        </>
      )}

      {error && (
        <p className="err" role="alert">
          {error}
        </p>
      )}
      <div className="row stick">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : choice === NEW ? "Create team" : "Join this island"}
        </Button>
      </div>
    </form>
  );
}

const failed = () => ({
  ok: false as const,
  error: "Couldn’t save that. Check your connection and try again.",
});
