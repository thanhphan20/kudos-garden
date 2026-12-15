"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui";
import { FormHoneypot, useFormSpamCheck } from "@/components/ui/FormSpamCheck";
import { Turnstile, type TurnstileHandle } from "@/components/ui/Turnstile";
import { createClient } from "@/lib/supabase/client";
import { captchaError, turnstileSiteKey } from "@/lib/turnstile";

/** Asks a viewer's name, signs them in as a guest and gives them a plot in the default garden. */
export function JoinPrompt({
  onJoined,
  onCancel,
}: {
  onJoined?: () => void;
  onCancel?: () => void;
}) {
  const router = useRouter();
  const shouldDrop = useFormSpamCheck();
  const turnstile = useRef<TurnstileHandle>(null);
  const [captchaToken, setCaptchaToken] = useState<string>();
  const [error, setError] = useState<string>();
  const [joining, setJoining] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [refreshing, startTransition] = useTransition();
  const pending = joining || refreshing;

  async function join(name: string) {
    const supabase = createClient();
    // Never replace an existing session: the guest would lose their gardens.
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      if (turnstileSiteKey && !captchaToken) return captchaError;
      try {
        const { error } = await supabase.auth.signInAnonymously(
          captchaToken ? { options: { captchaToken } } : undefined,
        );
        if (error?.code === "captcha_failed") return captchaError;
        if (error?.code === "anonymous_provider_disabled") {
          return "Guest sign-in is turned off for this site, so you can't join yet. Ask the site owner to enable it.";
        }
        if (error) return `Could not sign you in: ${error.message}`;
      } finally {
        turnstile.current?.reset();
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
    if (pending) return;
    const form = new FormData(event.currentTarget);
    if (shouldDrop(form)) return setSubmitted(true);
    const name = String(form.get("displayName")).trim();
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

  if (submitted) return <p role="status">You’ve joined the garden.</p>;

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
      <FormHoneypot />
      <Turnstile ref={turnstile} onToken={setCaptchaToken} />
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
