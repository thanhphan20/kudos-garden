"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { captchaError, turnstileSiteKey } from "@/lib/turnstile";

export type LoginState = { error: string | null };

const credentials = z.object({
  email: z.string().trim().pipe(z.email()),
  password: z.string().min(1).max(256),
});

/** Signs an admin in with email and password. Guests stay anonymous: they never see this. */
export async function signInAction(_: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = credentials.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: "Enter your email and password." };
  const token = formData.get("captchaToken");
  const captchaToken = turnstileSiteKey && typeof token === "string" ? token : undefined;
  if (turnstileSiteKey && !captchaToken) return { error: captchaError };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    ...parsed.data,
    ...(captchaToken && { options: { captchaToken } }),
  });
  if (error) {
    if (error.code === "captcha_failed") return { error: captchaError };
    return {
      error:
        error.code === "invalid_credentials"
          ? "That email and password don't match."
          : error.code === "email_not_confirmed"
            ? "This email address isn't confirmed yet. Ask the garden owner."
            : error.status === 429
              ? "Too many attempts. Wait a minute and try again."
              : "Could not sign you in. Try again.",
    };
  }
  // /admin decides whether this account is an admin.
  redirect("/admin");
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}
