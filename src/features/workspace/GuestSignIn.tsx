"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

/** Signs the visitor in as an anonymous guest, then re-renders the server page. */
export function GuestSignIn() {
  const router = useRouter();
  const started = useRef(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    // Strict Mode runs effects twice; a second sign-in would create a second guest.
    if (started.current) return;
    started.current = true;
    const supabase = createClient();
    (async () => {
      // Never replace an existing session: the guest would lose their workspaces.
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        const { error } = await supabase.auth.signInAnonymously();
        if (error) return setError(error.message);
      }
      router.refresh();
    })();
  }, [router]);

  return error ? (
    <p role="alert" className="text-alarm">
      Could not sign you in: {error}. Reload the page to try again.
    </p>
  ) : (
    <p role="status" className="text-ink-2">
      Signing you in as a guest… If this does not go away, reload the page.
    </p>
  );
}
