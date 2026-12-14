"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui";
import { isSlug } from "@/lib/slug";
import { createClient } from "@/lib/supabase/client";

const messages: Record<string, string> = {
  INVALID_INVITE: "This invite link is not valid. Ask your team for a new one.",
  INVALID_NAME: "Please fill in every name.",
};

function Field({ label, name, maxLength }: { label: string; name: string; maxLength: number }) {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium">
      {label}
      <input name={name} required maxLength={maxLength} className="min-h-10 border border-[var(--line)] bg-white px-3 font-normal" />
    </label>
  );
}

/** Creates a workspace, or joins one when an invite code is given. */
export function WorkspaceForm({ code }: { code?: string }) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(undefined);
    const form = new FormData(event.currentTarget);
    const p_display_name = String(form.get("displayName"));
    const supabase = createClient();
    const { data, error } = await (
      code
        ? supabase.rpc("join_workspace", { p_code: code, p_display_name })
        : supabase.rpc("create_workspace", { p_name: String(form.get("workspaceName")), p_display_name })
    );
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

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Field label="Your name" name="displayName" maxLength={40} />
      {!code && <Field label="Workspace name" name="workspaceName" maxLength={60} />}
      {error && <p role="alert" className="text-sm text-alarm">{error}</p>}
      <Button type="submit" disabled={pending}>
        {code ? "Join the garden" : "Create the garden"}
      </Button>
    </form>
  );
}
