# Public sign-in protection

1. In the Cloudflare Turnstile dashboard, create a **Managed** widget and add the garden’s production hostname. Copy its site key and secret. [Create a Turnstile widget](https://developers.cloudflare.com/turnstile/get-started/widget-management/dashboard/)
2. In Supabase, go to **Authentication → Attack Protection**, enable CAPTCHA protection, choose **Turnstile**, and enter the widget’s secret. Supabase uses it to verify tokens for guest signup and admin sign-in. [Supabase CAPTCHA setup](https://supabase.com/docs/guides/auth/auth-captcha)
3. In the Vercel project’s environment settings, set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` to the public site key and redeploy. Keep the secret in Supabase. Leave the site key unset for local development and CI against a Supabase instance with CAPTCHA disabled.
4. In **Supabase → Authentication → Rate Limits**, start with the default of **30 anonymous sign-ins per hour per IP**. Lower it if signup abuse persists and the garden has low traffic. Check whether people share a network before lowering it. [Supabase Auth rate limits](https://supabase.com/docs/guides/auth/rate-limits)
