"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";

/** Asks a viewer's name, signs them in as a guest and gives them a plot in the default garden. */
export function JoinPrompt({
  onJoined,
  onCancel,
}: {
  onJoined?: () => void;
  onCancel?: () => void;
}) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [joining, setJoining] = useState(false);
  const [refreshing, startTransition] = useTransition();
  const pending = joining || refreshing;

  async function join(name: string) {
    const supabase = createClient();
    // Never replace an existing session: the guest would lose their gardens.
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      const { error } = await supabase.auth.signInAnonymously();
      if (error) {
        return error.code === "anonymous_provider_disabled"
          ? "Guest sign-in is turned off for this site, so you can't join yet. Ask the site owner to enable it."
          : `Could not sign you in: ${error.message}`;
      }
    }
    const { error } = await supabase.rpc("join_public_garden", {
      p_display_name: name,
    });
    if (error)
      return error.message === "INVALID_NAME"
        ? "Enter a name of 1 to 40 characters."
        : error.message === "BLOCKED_WORDS"
          ? "That name has a word that isn't allowed here. Please choose another."
          : error.message;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = String(
      new FormData(event.currentTarget).get("displayName"),
    ).trim();
    setError(undefined);
    setJoining(true);
    const failure = await join(name).catch(
      () => "Could not reach the garden. Try again.",
    );
    setJoining(false);
    if (failure) return setError(failure);
    onJoined?.();
    startTransition(() => router.refresh());
  }

  return (
    <form
      onSubmit={submit}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !pending) onCancel?.();
      }}
    >
      <label htmlFor="join-name">Your name</label>
      <input
        id="join-name"
        autoFocus
        required
        maxLength={40}
        name="displayName"
        autoComplete="name"
        className="field"
      />
      <div className="row">
        <Button type="submit" disabled={pending}>
          {pending ? "Joining…" : "Continue"}
        </Button>
        {onCancel && (
          <Button variant="secondary" onClick={onCancel} disabled={pending}>
            Cancel
          </Button>
        )}
      </div>
      {error && (
        <p role="alert" className="w-full text-sm text-alarm">
          {error}
        </p>
      )}
    </form>
  );
}
