# Deploying to Vercel

## 1. Import the project
1. Vercel dashboard > Add New > Project > import the GitHub repo.
2. Framework preset: **Next.js** (auto-detected). Leave build/install/output commands at their defaults. No `vercel.json` is needed.
3. Node version comes from `engines` in `package.json` (>=22; `.nvmrc` pins 24). pnpm comes from the `packageManager` field. If the project setting under Settings > General > Node.js Version is set, make sure it is 22.x or 24.x.

## 2. Environment variables
Set for Production and Preview (Settings > Environment Variables):

| Name | Value | Where to find it |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://<ref>.supabase.co` | Supabase > Project Settings > API > Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon / publishable key | Supabase > Project Settings > API > anon (publishable) key |

Both are public by design (inlined into the browser bundle); data access is protected by RLS. Do **not** add the service-role key or `DATABASE_URL`: the app does not use them at runtime (`DATABASE_URL` is only for local drizzle-kit). `NEXT_PUBLIC_*` values are baked in at build time, so redeploy after changing them.

## 3. Database
Migrations in `supabase/` are applied manually to Supabase (SQL editor or CLI). The Vercel build never connects to the database. Apply all migrations before the first deploy.

## 4. Supabase Auth settings
Authentication > Sign In / Providers: enable **Allow anonymous sign-ins** (guest sign-in depends on it).
Authentication > URL Configuration:
- Site URL: your production URL (e.g. `https://your-app.vercel.app` or custom domain).
- Redirect URLs: add `https://your-app.vercel.app/**`, your custom domain `/**`, and for previews `https://*-<team-slug>.vercel.app/**`.
Consider enabling CAPTCHA/rate limits for anonymous sign-ins (Authentication > Attack Protection) to limit abuse.

## 5. Post-deploy checklist
- [ ] `/` loads, the 3D garden renders (WebGL) and fonts look right.
- [ ] A guest session is created (cookie `sb-...-auth-token` set) and creating a workspace / adding a person / sending kudos works.
- [ ] `/<workspace>` and `/join/<code>` work; an unknown slug shows the not-found page.
- [ ] `/dev/ui`, `/dev/garden3d`, `/dev/spike` return 404.
- [ ] `/robots.txt` responds; response headers include `X-Content-Type-Options` and no `X-Powered-By`.
- [ ] Vercel logs show no Supabase auth or env errors; Supabase Auth logs show anonymous sign-ins succeeding.
