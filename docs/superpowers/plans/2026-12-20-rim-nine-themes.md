# Rim Terrain for Nine Themes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give farm, orchard, fairy, lake, meadow, camp, zen, lighthouse and greenhouse islands their own rim terrain, leaving the main island rimless.

**Architecture:** Extend the existing rim system: new `RimKind`s + per-theme mixes and placement in `engine/rim-plan.ts`; a shared water-ring ground (`engine/rim-water.ts`) factored out of `rim-tropical.ts`; one `engine/rim-<theme>.ts` per theme registered in `engine/rim.ts`.

**Tech Stack:** TypeScript, three.js, the project's `Sheet` renderer, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-20-rim-nine-themes-design.md` (extends `2026-12-20-island-rim-terrain-design.md`)

## Global Constraints

- Main island: no rim, unchanged (`rimOf("main") === 0` in `layout.ts`). Do not touch `rimOf`, `model.ts`, `world.ts` rim gating, river/scenery code beyond what Task 1 names.
- All rules of the first rim spec hold (tall at back via `backness`, `gapFalloff` to ≤ 1 m in gaps, forms inside `inBelt`, river crosses the rim).
- Snow, tropical, oasis must look exactly as now (tropical only changes by refactor — same output).
- Each worker edits only its task's files. At most ONE headless browser per worker, closed after use; Playwright MCP does not work — use the project's Playwright from a throwaway script under `.superpowers/`. Dev server needs dummy `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` env vars; use the port given in the task; stop only your own server (never a broad `taskkill node.exe`).
- Every task ends green: `pnpm vitest run src/features/garden3d` and `pnpm typecheck`.
- Commit on the worker branch ending with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`; no push.

## Review Focus

1. Lake island has a wet river: the channel must meet the lake ring's water with no ground or seam over it — Task 1 test + Task 11 visual.
2. Theme passed as main's theme: main must still get no rim — already covered by `model.test.ts`; Task 11 checks visually with `?islands=8` (main is zen).
3. Water props (lily pads, sea stacks) must sit in the water band, land props must not — Task 1 test on placement bands.
4. Unknown theme string still falls back to hills — keep the existing `"nonsense"` test.
5. Tall forms (karst 16 m, granite 15 m) must not hide neighbouring islands — Task 11 visual, tune `RIM_MAX_H`.

---

### Task 1: Planner kinds, shared water ring, theme registry — **GPT-6.2-sol**

**Files:** Modify `engine/rim-plan.ts`, `engine/rim-plan.test.ts`, `engine/rim.ts`, `engine/rim.test.ts`, `engine/rim-tropical.ts`. Create `engine/rim-water.ts` and nine stubs `engine/rim-{farm,orchard,fairy,lake,meadow,camp,zen,lighthouse,greenhouse}.ts`.

**Interfaces (produces):**
```ts
// rim-plan.ts — RimKind gains:
"fieldHill" | "hedge" | "hayBale"            // farm
| "orchardHill" | "fruitTree" | "autumnTree" // orchard
| "mossMound" | "giantMushroom" | "crystal"  // fairy
| "willow" | "reeds" | "lilyPads"            // lake (+ "hill")
| "flowerHill" | "loneTree"                  // meadow
| "granitePeak"                              // camp (+ "pine", "rock")
| "karst" | "bamboo"                         // zen
| "headland" | "seaStack"                    // lighthouse
| "terrace" | "cropRows"                     // greenhouse
// RIM_MAX_H gains: granitePeak 15, karst 16, giantMushroom 9, headland 6, seaStack 5, terrace 5,
//                  fieldHill 4, orchardHill 4, flowerHill 4, mossMound 3
export type RimBand = "land" | "shore" | "water";
export const WATER_THEMES: ReadonlySet<string>; // "tropical", "lake", "lighthouse"
export function bandOf(kind: RimKind): RimBand;  // lilyPads, seaStack → water; reeds → shore; else land
// rim-water.ts
export type WaterRing = { lawn: string; sand: string; shallows: string; deep: string; foam: string; shore?: number; surf?: number };
export function waterRingGround(colours: WaterRing): RimGround; // exactly today's tropical ground, parameterised
// rim.ts: themes map registers all 12; each stub exports e.g. `export const FARM_RIM: RimTheme = { draw: {} }`
//         (LAKE_RIM and LIGHTHOUSE_RIM stubs already set `ground: waterRingGround({...})` with their colours:
//          lake sand "#cfe0c0", shallows "#9fd6e0", deep "#5aa6c8"; lighthouse sand "#b9b9af", shallows "#5f95b8", deep "#2f6f9e")
```
- Placement across the belt by band in a water theme: land forms on the dry part (as tropical props now), shore at the waterline, water in the water band. Non-water themes: all land, as now.
- Generalise the river crossing in `rim.ts` so a wet river (lake) crosses a water-ring ground: the channel runs from the lawn bank into the ring's water at `WATER_Y`, no ground over it; the falls still come from the outer edge.

- [ ] **Step 1: Failing tests** in `rim-plan.test.ts`, looping ring 1..4 as the existing tests do:
  - per theme, the kinds produced ⊆ that theme's set above (farm `{fieldHill, hedge, hayBale}`, … camp `{granitePeak, pine, rock}`, lake `{willow, reeds, lilyPads, hill}`) and each set's tallest kind appears;
  - every capped kind `h <= RIM_MAX_H[kind]`; mean `h` back > front for camp, zen, fairy;
  - lake/lighthouse: every `bandOf(f.kind) === "water"` form lies in the outer 35 % of the belt, every `"land"` form in the inner 60 %.
  - `rim.test.ts`: `buildRim` builds for all 12 themes with a dry and a wet river; for `"lake"` with a wet river it throws nothing and adds a group.
  - existing snow/tropical/oasis/`"nonsense"` tests still pass unchanged.
- [ ] **Step 2:** run → FAIL. **Step 3:** implement. **Step 4:** tests + typecheck PASS.
- [ ] **Step 5:** Commit `feat(garden3d): rim kinds, shared water ring and registry for nine themes`.

### Tasks 2–10: one theme each (after Task 1; run in parallel, ≤ 4 at a time)

Each task edits **only** `engine/rim-<theme>.ts` and fills `draw` for its kinds per the spec table, in the style and palette of that theme's kit under `engine/themes/` and `themes.ts`. Reuse `tree(Tr, kind, …)`, `boulder`, kit shapes (`ball`, `cone`, `cyl`, `box`, `merge`) and existing kit pieces where they fit (e.g. mushrooms in `fairy-kit.ts`, bamboo in `zen-kit.ts`). Step list for each:

- [ ] **Step 1:** implement the draws.
- [ ] **Step 2:** visual check on `/dev/garden3d?islands=N` (find the island with your theme in `DEMO_THEMES` in `src/app/dev/garden3d/Garden3DDemo.tsx`; if it is not among the demo islands, temporarily change your local copy of `DEMO_THEMES` to include it but do NOT commit that change), screenshot to `E:/Repository/kudos-garden/.superpowers/rim-shots/nine-<theme>.png`, up to 2 rounds.
- [ ] **Step 3:** tests + typecheck PASS; commit `feat(garden3d): <theme> rim`.

| Task | Theme | Kinds | Model | Dev port |
|---|---|---|---|---|
| 2 | farm | fieldHill (hill + crop stripes), hedge, hayBale | Claude Sonnet | 3102 |
| 3 | orchard | orchardHill (hill + fruit-tree rows), fruitTree, autumnTree | Claude Sonnet | 3103 |
| 4 | meadow | flowerHill (hill + wildflower dots), loneTree | Claude Sonnet | 3104 |
| 5 | greenhouse | terrace (stepped green bands on terracotta), cropRows | Claude Sonnet | 3105 |
| 6 | camp | granitePeak (grey, light snow cap), pine, rock | Claude Sonnet | 3106 |
| 7 | fairy | mossMound, giantMushroom, crystal | GPT-6.2-sol | 3107 |
| 8 | lake | willow, reeds, lilyPads, hill (ground from Task 1) | GPT-6.2-sol | 3108 |
| 9 | zen | karst (tall pillar, tree-topped, mist band stroke), bamboo | GPT-6.2-sol | 3109 |
| 10 | lighthouse | headland (grey rock, grass top), seaStack (ground from Task 1) | GPT-6.2-sol | 3110 |

### Task 11: Visual check across all themes — **Claude Sonnet** (after 2–10)

**Files:** may tune `RIM_MAX_H`/sizes in `rim-plan.ts` and `rim-*.ts` only.
- [ ] **Step 1:** `?islands=8` default view (main must have no rim) and each of the nine themes focused (temporarily widen `DEMO_THEMES` locally, not committed); screenshots `E:/Repository/kudos-garden/.superpowers/rim-shots/nine-final-<view>.png`.
- [ ] **Step 2:** check the first spec's anti-goals + Review Focus 1, 2, 5; tune (≤ 3 rounds); tests green.
- [ ] **Step 3:** commit `fix(garden3d): tune nine-theme rims`; report remaining issues.
