"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui";
import { PersonAvatar } from "@/components/ui/GardenChrome";
import { addPerson } from "./actions";

export function AddPersonForm({
  slug,
  onAdded,
  onCancel,
}: {
  slug: string;
  onAdded: () => void;
  onCancel: () => void;
}) {
  return (
    <AddPersonFields
      save={(formData) => addPerson(slug, formData)}
      onAdded={onAdded}
      onCancel={onCancel}
    />
  );
}

export function AddPersonFields({
  save,
  onAdded,
  onCancel,
}: {
  save: (formData: FormData) => Promise<{ error: string | null }>;
  onAdded: () => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState("");
  const [error, submit, pending] = useActionState(
    async (_previous: string | null, formData: FormData) => {
      const result = await save(formData).catch(() => ({
        error: "The person could not be added. Try again.",
      }));
      if (!result.error) onAdded();
      return result.error;
    },
    null,
  );

  return (
    <form action={submit}>
      <label htmlFor="add-q">Who</label>
      <input
        id="add-q"
        className="field"
        type="search"
        required
        maxLength={40}
        name="name"
        autoComplete="off"
        placeholder="Type a name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        aria-describedby="add-hint"
      />
      <p className="help" id="add-hint">
        You can add someone by name.
      </p>
      {name.trim() && (
        <>
          <p className="label" id="add-list-label">
            Suggestions
          </p>
          <ul className="add-results" aria-labelledby="add-list-label">
            <li>
              <PersonAvatar name={name} />
              <span className="who">{name.trim()}</span>
              <Button
                type="submit"
                size="sm"
                variant="quiet"
                disabled={pending}
              >
                {pending ? "Adding…" : "Add"}
              </Button>
            </li>
          </ul>
        </>
      )}
      {error && (
        <p className="err" role="alert">
          {error}
        </p>
      )}
      <div className="row">
        <Button id="add-done" onClick={onCancel} disabled={pending}>
          Done
        </Button>
      </div>
    </form>
  );
}
