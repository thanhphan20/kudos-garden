"use client";

import { useActionState, useRef, useState } from "react";
import { Button } from "@/components/ui";
import { Turnstile, type TurnstileHandle } from "@/components/ui/Turnstile";
import { turnstileSiteKey } from "@/lib/turnstile";
import { signInAction, type LoginState } from "./actions";

export function LoginForm() {
  const turnstile = useRef<TurnstileHandle>(null);
  const [captchaToken, setCaptchaToken] = useState<string>();
  const [state, action, pending] = useActionState<LoginState, FormData>(
    turnstileSiteKey
      ? async (previous, formData) => {
          try {
            return await signInAction(previous, formData);
          } finally {
            turnstile.current?.reset();
          }
        }
      : signInAction,
    { error: null },
  );
  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm font-medium">
        Email
        <input
          name="email"
          type="email"
          required
          autoComplete="username"
          className="min-h-10 border border-[var(--line)] bg-white px-3 font-normal"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Password
        <input
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="min-h-10 border border-[var(--line)] bg-white px-3 font-normal"
        />
      </label>
      <Turnstile ref={turnstile} onToken={setCaptchaToken} />
      {captchaToken && <input type="hidden" name="captchaToken" value={captchaToken} />}
      {state.error && (
        <p role="alert" className="text-sm text-alarm">
          {state.error}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
