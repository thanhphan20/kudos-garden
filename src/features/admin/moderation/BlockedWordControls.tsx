"use client";

import { useActionState, useId, useState } from "react";
import { Button } from "@/components/ui";
import type { AdminResult } from "../server";
import { addBlockedWordsAction, removeBlockedWordAction } from "./actions";

export function AddWordsForm() {
  const id = useId();
  const [text, setText] = useState("");
  const [result, submit, pending] = useActionState<AdminResult<number> | null, FormData>(
    async () => {
      const added = await addBlockedWordsAction({ text });
      if (added.ok) setText("");
      return added;
    },
    null,
  );

  return (
    <form action={submit} aria-busy={pending} className="grid gap-2">
      <label htmlFor={id} className="text-sm font-semibold">
        Add words
      </label>
      <textarea
        id={id}
        className="field min-h-24"
        value={text}
        onChange={(event) => setText(event.target.value)}
        aria-describedby={`${id}-help`}
        placeholder="One word or phrase per line, or separated by commas"
      />
      <p id={`${id}-help`} className="help">
        Up to 40 characters each. Whole words only; words of 5 or more letters
        also match inside longer ones. Case and accents are ignored, except for
        entries written with accents, which only match as written.
      </p>
      {result && !result.ok && (
        <p role="alert" className="err">
          {result.error}
        </p>
      )}
      {result?.ok && (
        <p role="status" className="help">
          {result.data === 0
            ? "Those words were already on the list."
            : `Added ${result.data} ${result.data === 1 ? "word" : "words"}.`}
        </p>
      )}
      <div className="row">
        <Button type="submit" disabled={pending || !text.trim()}>
          {pending ? "Adding…" : "Add to list"}
        </Button>
      </div>
    </form>
  );
}

export function RemoveWordButton({ word }: { word: string }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  return (
    <>
      <Button
        size="sm"
        variant="secondary"
        disabled={pending}
        aria-label={`Remove ${word}`}
        onClick={async () => {
          setPending(true);
          const result = await removeBlockedWordAction({ word });
          setPending(false);
          setError(result.ok ? null : result.error);
        }}
      >
        {pending ? "Removing…" : "Remove"}
      </Button>
      {error && (
        <span role="alert" className="err ml-2">
          {error}
        </span>
      )}
    </>
  );
}
