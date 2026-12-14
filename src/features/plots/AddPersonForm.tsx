"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui";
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
  const [name, setName] = useState("");
  const [error, submit, pending] = useActionState(
    async (_previous: string | null, formData: FormData) => {
      const result = await addPerson(slug, formData);
      if (!result.error) onAdded();
      return result.error;
    },
    null,
  );

  return (
    <form id="add" action={submit}>
      <label className="block text-sm font-medium">
        Name
        <input
          autoFocus
          required
          maxLength={40}
          name="name"
          autoComplete="off"
          value={name}
          onChange={(event) => setName(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "add-person-error" : undefined}
          className="mt-1 block min-h-10 w-full border border-[var(--line)] bg-white px-3"
        />
      </label>
      {error && (
        <p
          id="add-person-error"
          role="alert"
          className="mt-2 text-sm text-alarm"
        >
          {error}
        </p>
      )}
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Adding…" : "Add person"}
        </Button>
      </div>
    </form>
  );
}
