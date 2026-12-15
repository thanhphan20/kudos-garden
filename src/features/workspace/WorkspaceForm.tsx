"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui";
import { FormHoneypot, useFormSpamCheck } from "@/components/ui/FormSpamCheck";
import { isSlug } from "@/lib/slug";
import { createClient } from "@/lib/supabase/client";

const messages: Record<string, string> = {
  INVALID_INVITE: "This invite link is not valid. Ask your team for a new one.",
  INVALID_NAME: "Please enter your name.",
  BLOCKED_WORDS: "That name has a word that isn't allowed here. Please choose another.",
};

/** Joins the garden an invite code belongs to. */
export function WorkspaceForm({ code }: { code: string }) {
  const router = useRouter();
  const shouldDrop = useFormSpamCheck();
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    if (shouldDrop(form)) return setSubmitted(true);
    setPending(true);
    setError(undefined);
    const p_display_name = String(form.get("displayName"));
    const { data, error } = await createClient().rpc("join_workspace", { p_code: code, p_display_name });
    if (error) {
      setError(messages[error.message] ?? error.message);
      setPending(false);
      return;
    }
    const { slug } = data as { slug: string };
    if (!isSlug(slug)) {
      setError("This garden has an invalid address.");
      setPending(false);
      return;
    }
    router.push(`/${slug}`);
  }

  if (submitted) return <p role="status">You’ve joined the garden.</p>;

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm font-medium">
        Your name
        <input name="displayName" required maxLength={40} className="min-h-10 border border-[var(--line)] bg-white px-3 font-normal" />
      </label>
      <FormHoneypot />
      {error && <p role="alert" className="text-sm text-alarm">{error}</p>}
      <Button type="submit" disabled={pending}>
        Join the garden
      </Button>
    </form>
  );
}
