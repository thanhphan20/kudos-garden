"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Turnstile, type TurnstileHandle } from "@/components/ui/Turnstile";
import { createClient } from "@/lib/supabase/client";
import { captchaError, turnstileSiteKey } from "@/lib/turnstile";

/** Signs the visitor in as an anonymous guest, then re-renders the server page. */
export function GuestSignIn() {
  const router = useRouter();
  const started = useRef(false);
  const turnstile = useRef<TurnstileHandle>(null);
  const [captchaToken, setCaptchaToken] = useState<string>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    // Strict Mode runs effects twice; a second sign-in would create a second guest.
    if (started.current || (turnstileSiteKey && !captchaToken)) return;
    started.current = true;
    const supabase = createClient();
    (async () => {
      // Never replace an existing session: the guest would lose their workspaces.
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        try {
          const { error } = await supabase.auth.signInAnonymously(
            captchaToken ? { options: { captchaToken } } : undefined,
          );
          if (error) return setError(error.code === "captcha_failed" ? captchaError : error.message);
        } finally {
          turnstile.current?.reset();
        }
      }
      router.refresh();
    })().catch(() => setError("Could not reach the garden."));
  }, [captchaToken, router]);

  return (
    <>
      <Turnstile ref={turnstile} onToken={setCaptchaToken} />
      {error ? (
        <p role="alert" className="text-alarm">
          {error} Reload the page to try signing in again.
        </p>
      ) : (
        <p role="status" className="text-ink-2">
          Signing you in as a guest…
        </p>
      )}
    </>
  );
}
