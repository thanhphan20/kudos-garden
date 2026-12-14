# Kudos Garden

Every thank-you grows a flower in a shared, isometric 3D garden. Each person gets a raised-bed plot with a wooden name sign, and the garden fills with life as more gratitude is planted.

![Kudos Garden reference](docs/reference/thumb.jpg)

## Features

- **Shared 3D garden** drawn with three.js (React Three Fiber). One default garden lives at `/` and is open to everyone, no login needed.
- **Guest access.** Visitors sign in anonymously through Supabase Auth. The app asks for a name the first time you press "Thank someone". There is no OAuth and no email.
- **Plots and flowers.** Each person has a raised-bed plot with a wooden name sign. Each kudos plants a flower on the recipient's plot.
- **Plot panel** with flower portraits (who gave it, when, and the note).
- **Rules enforced in the database.** Daily give and receive limits and weekly shout limits are checked in Postgres by RLS and `SECURITY DEFINER` RPCs such as `create_kudos`, not in the client.
- **Unlocks driven by gratitude** (values live in `src/features/garden3d/unlocks.ts`):
  - Animals: one more species for every 20 flowers in the garden (bees, birds, frogs, koi, hens, hedgehog, snail, owls, eagle).
  - Always there, no unlock: dogs (a Pomeranian among them), cats in four coats, bunnies, ducks, and a small farm of sheep, goats, pigs and a cow in two fenced countryside fields, with horses and a foal in a corral next to them.
  - Garden decor: tools and signs from the start, lanterns at 30 flowers, a windmill at 60, a stream with a bridge at 100.
  - Plot milestones (per plot): scarecrow at 10 flowers, rose arch at 25, greenhouse at 50.
  - Lawn vignettes: bare lawn cells are filled with small scenes (picnic, bench, birdbath, firepit and more).
- **Private workspaces and invites.** Besides the default garden, `/[workspace]` and `/join/[code]` support other gardens joined by invite link.
- **Dev previews** under `/dev/*` (`garden3d`, `spike`, `ui`). They are dev-only and return 404 in production.

## Tech stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, three.js with `@react-three/fiber` and `drei`, Supabase (Postgres, Auth, RLS) via `@supabase/ssr`, Drizzle ORM and drizzle-kit, TanStack Query, Zustand, Zod, Radix UI, Vitest with PGlite, Playwright.

## Getting started

### Prerequisites

- Node.js 20.9 or newer (required by Next.js 16)
- pnpm 9 (`packageManager` is `pnpm@9.4.0`)
- A Supabase project

### Setup

```bash
pnpm install
cp .env.example .env.local
```

Fill in `.env.local`:

| Variable | Where to find it |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase dashboard, Project Settings, API, Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Same page, the `anon` / publishable key |
| `DATABASE_URL` | Project Settings, Database, connection string. Only needed by `drizzle-kit` (`pnpm db:generate`) |

Never commit `.env.local`.

### Database

1. Apply every file in `supabase/migrations/` to your project, in order (`0000` to `0004`). Use the SQL editor, `supabase db push`, or `psql`. `0004_default_garden.sql` creates the shared default garden with slug `garden`.
2. Optional: run `supabase/seed.sql` to fill the default garden with demo people and kudos. It is idempotent and skips if the garden already has kudos.
3. In the Supabase dashboard, go to Authentication, Sign In / Providers, and enable **Anonymous sign-ins**. Guests cannot enter the garden without it.

### Run

```bash
pnpm dev
```

Open http://localhost:3000.

> This repo uses a Next.js version with breaking changes. See `AGENTS.md` and `node_modules/next/dist/docs/` before changing framework-level code.

## Scripts

| Script | What it does |
| --- | --- |
| `pnpm dev` | Start the Next.js dev server |
| `pnpm build` | Production build |
| `pnpm start` | Serve the production build |
| `pnpm lint` | Run ESLint |
| `pnpm typecheck` | Type-check with `tsc --noEmit` |
| `pnpm test` | Run unit and database tests once with Vitest |
| `pnpm e2e` | Run Playwright end-to-end tests (`e2e/`) |
| `pnpm format` | Format the repo with Prettier |
| `pnpm db:generate` | Generate Drizzle migrations from the schema |

## Project structure

```
src/
  app/                 Routes: / (default garden), [workspace], join/[code], dev/*
  components/ui/       Shared UI: dialogs, garden chrome, overlays
  features/
    garden3d/          three.js scene, layout, placement, unlocks, vignettes
    garden2d/          Garden mount, flower glyphs, garden loading
    kudos/             Thank panel, form, create-kudos action and server code
    plots/             Plot panel, people panel, flower portraits
    workspace/         Entry screen, guest sign-in, invites
  lib/                 Supabase clients, Drizzle schema, flower schema, slugs
supabase/
  migrations/          Schema, RLS and RPCs (create_kudos, ...)
  seed.sql             Optional demo data
e2e/                   Playwright tests
docs/                  UI map and reference prototype
```

## Testing

Unit tests run with Vitest (`pnpm test`). The kudos server tests (`createKudos.test.ts`, `rls.test.ts`) use PGlite, an in-process Postgres, to apply the real SQL migrations and check RLS policies and the `create_kudos` rules, so no Supabase project is needed. Pure logic such as layout, placement, unlocks and vignettes has its own unit tests. Playwright covers the main flow with `pnpm e2e`.

## Deployment

Kudos Garden deploys on Vercel. Set the two `NEXT_PUBLIC_SUPABASE_*` variables in the project settings. Details will live in `docs/deploy-vercel.md`.

## Credits and license

Design reference: `docs/reference/kudos-garden.html`.

License: TBD
