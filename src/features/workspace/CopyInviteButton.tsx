"use client";

import { useState } from "react";
import { Button } from "@/components/ui";

export function CopyInviteButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    const link = `${window.location.origin}/join/${code}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      // No clipboard access (e.g. plain http): show the link to copy by hand.
      window.prompt("Copy this invite link", link);
    }
  }

  return (
    <Button variant="secondary" size="sm" onClick={copy}>
      <span aria-live="polite">{copied ? "Link copied" : "Copy invite link"}</span>
    </Button>
  );
}
