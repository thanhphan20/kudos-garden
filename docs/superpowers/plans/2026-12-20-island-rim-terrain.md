# Island Rim Terrain Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Grow every island by a decorative rim belt of natural terrain: snow mountains + ice spikes (snow), sand beach into a shallow water ring (tropical), dunes + mesas (oasis), gentle hills (all other themes).

**Architecture:** A pure seeded planner (`rim-plan.ts`) places landforms in the belt between the old coast and a new outer coast. A builder (`rim.ts`) draws the belt's ground, a new outer cliff and the landforms, with one per-theme draw file each for snow/tropical/oasis. `Island.sync` builds it like islets/atmosphere. The model's `half` grows by `RIM`, so spacing, islets, clouds and camera follow; scenery, river and nav are not touched.

**Tech Stack:** TypeScript, three.js, the project's `Sheet` hand-drawn renderer, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-20-island-rim-terrain-design.md`

## Global Constraints

- Rim width: `RIM = LOT` (13.4 m), exported from `src/features/garden3d/layout.ts`.
- Model `half = islandHalf(ring) + RIM`. `islandHalf`, `buildScenery`, `planRiver`, `NavGrid`, `scenery.inside` stay unchanged.
- Max heights (m): snowPeak 18, iceSpike 12, mesa 10, dune 6, rock 4, hill 3, pine/palm/cactus are props (no cap beyond their size).
- Tall terrain at the back: "back" is into the picture, local −x and −z (`VIEW_F`). `backness(x, z, outer) = clamp(0.5 - (x + z) / (2 * Math.SQRT2 * outer) , 0, 1)` scaled to 0 (front) … 1 (back).
- Heights fall off smoothly (smoothstep, not a hard cut) to ≤ 1 m toward gap directions (bridges/neighbours, river exits).
- Outer cliff is one closed outline (no notch). River continues across the rim to the new edge (wet: water channel + waterfall from the new edge; dry: opaque bed) — see spec, revised 2026-12-20.
- Nothing lives on the rim: no nav, perches, flowers.
- Workers: at most 1 headless browser, close it after use. Do not change files outside your task's list.
- Every task ends green on: `pnpm vitest run src/features/garden3d` and `pnpm typecheck`.

## Review Focus

1. Bridges between islands: deck must stay above rim ground across the whole belt — Task 2 test asserts gap-direction forms are ≤ 1 m.
2. River exits on wet islands (farm main island!) — waterfall must not poke out of the rim; Task 3 adds exit angles to the gaps, Task 7 verifies visually.
3. Island at the smallest ring (ring 1) and largest seen (ring 4): forms stay inside the belt — Task 2 test loops ring 1..4.
4. Unknown / legacy theme string → hills, not a crash — Task 2 test.
5. Mountains hiding neighbouring islands on the default camera — Task 7 visual check, tune `RIM_MAX_H`.

---

### Task 1: Rim width in the model and shared coast helper  — **Claude Sonnet**

**Files:**
- Modify: `src/features/garden3d/layout.ts` (add `RIM`)
- Modify: `src/features/garden3d/model.ts:229` (`half: islandHalf(ring) + RIM`)
- Modify: `src/features/garden3d/engine/river-island.ts` (add `coastOf`)
- Modify: `src/features/garden3d/engine/scenery.ts:349-357` (use `coastOf`)
- Test: `src/features/garden3d/layout.test.ts`, `src/features/garden3d/engine/river-island.test.ts`

**Interfaces:**
- Produces: `export const RIM: number` (layout.ts); `export function coastOf(half: number, rr: number): [number, number][]` (river-island.ts) — the 36-point rounded square exactly as `buildScenery` builds it today (4 quarters × 9 points, same `hash2(q, i, 5)` wobble).

- [ ] **Step 1: Failing tests**
  - `layout.test.ts`: `it("RIM is one lot")` → `expect(RIM).toBe(LOT)`.
  - `model.test.ts` (or layout.test if model test setup is heavy): an island built by `buildModel` with 1 member has `half === islandHalf(1) + RIM`.
  - `river-island.test.ts`: `coastOf(34.5, 9.5)` has length 36, and every point satisfies `max(|x|,|z|) <= 34.5 + 0.5`; `coastOf(h, r)` is deterministic.
- [ ] **Step 2:** `pnpm vitest run src/features/garden3d/layout.test.ts src/features/garden3d/engine/river-island.test.ts` → FAIL.
- [ ] **Step 3:** Implement. Move the `pts` loop from `buildScenery` into `coastOf` and call it there (`const pts = coastOf(half, rr)`); scenery output must be byte-identical.
- [ ] **Step 4:** `pnpm vitest run src/features/garden3d && pnpm typecheck` → PASS (vignette/theme tests prove scenery unchanged).
- [ ] **Step 5:** Commit `feat(garden3d): rim width in island model and shared coast helper`.

### Task 2: Pure rim planner — **GPT-6.2-sol (codex)**

**Files:**
- Create: `src/features/garden3d/engine/rim-plan.ts`
- Test: `src/features/garden3d/engine/rim-plan.test.ts`

**Interfaces:**
- Consumes: `RIM` (Task 1), `RNG` from `./rng`.
- Produces:
```ts
export type RimKind = "snowPeak" | "iceSpike" | "pine" | "drift" | "rock" | "palm" | "dune" | "mesa" | "cactus" | "hill";
export type RimForm = { kind: RimKind; x: number; z: number; r: number; h: number; rot: number };
export type RimGap = [angle: number, halfWidth: number]; // local angle = Math.atan2(z, x), same convention as planIslets' blocked
export const RIM_MAX_H: Record<"snowPeak" | "iceSpike" | "mesa" | "dune" | "rock" | "hill", number>;
export function backness(x: number, z: number, outer: number): number;      // 0 front … 1 back
export function gapFalloff(angle: number, gaps: RimGap[]): number;           // 0 inside a gap … 1 clear, smoothstep over [halfWidth, halfWidth + 0.25]
export function inBelt(x: number, z: number, inner: number, rr: number, margin: number): boolean; // outside coastOf(inner, rr) and inside coastOf(inner+RIM, rr+RIM), each by margin
export function planRim(tid: string, inner: number, rr: number, theme: string, gaps: RimGap[]): RimForm[];
```
- Theme mix: snow → snowPeak (main mass), iceSpike, pine, drift; tropical → rock, palm; oasis → dune, mesa, cactus; any other string → hill (+ a few rock).
- Heights: big forms get `h = max * lerp(0.35, 1, backness) * gapFalloff`; front-side big forms may be swapped for low kinds (drift / dune ripple / hill).

- [ ] **Step 1: Failing tests** (`rim-plan.test.ts`), for `ring` 1..4 with `inner = (ring + 1.5) * LOT + 2`, `rr = 9.5`, themes `snow|tropical|oasis|farm|"nonsense"`:
  - deterministic: `planRim(...)` deep-equals a second call.
  - every form `inBelt(f.x, f.z, inner, rr, f.r * 0.5)`.
  - every form with a cap in `RIM_MAX_H` has `f.h <= RIM_MAX_H[f.kind]`.
  - mean `h` of forms with `backness > 0.5` > mean `h` with `backness < 0.5` (snow, oasis).
  - with `gaps = [[0, 0.3], [Math.PI, 0.3]]`: every form whose angle is within 0.3 of a gap has `h <= 1`.
  - kinds: snow contains `snowPeak` and `iceSpike`; tropical has no `snowPeak|mesa`; oasis contains `dune` and `mesa`; farm and `"nonsense"` only `hill|rock`.
- [ ] **Step 2:** `pnpm vitest run src/features/garden3d/engine/rim-plan.test.ts` → FAIL.
- [ ] **Step 3:** Implement. Walk the belt mid-line (`coastOf(inner + RIM/2, rr + RIM/2)`, resampled every ~3 m), jitter inward/outward by RNG (`"rim:" + tid`), then filter by `inBelt`.
- [ ] **Step 4:** test + typecheck → PASS.
- [ ] **Step 5:** Commit `feat(garden3d): seeded rim terrain planner`.

### Task 3: Rim builder core + wiring (ground, outer cliff, hills, pool/channel) — **GPT-6.2-sol (codex)**

Depends on Tasks 1–2.

**Files:**
- Create: `src/features/garden3d/engine/rim.ts`
- Create stubs: `src/features/garden3d/engine/rim-snow.ts`, `rim-tropical.ts`, `rim-oasis.ts` (each `export const SNOW_RIM: RimTheme = { draw: {} }` etc.)
- Modify: `src/features/garden3d/engine/world.ts` (`Island` constructor, `sync`, `cull`)
- Test: `src/features/garden3d/engine/rim.test.ts`

**Interfaces:**
- Consumes: `planRim`, `RimForm`, `RimGap`, `RIM`, `coastOf`, `drawCliffs`, `cutTurf`/`ribbon` as useful, `Sheet`, kit shapes (`ball`, `cone`, `cyl`, `merge`), `tree`/`boulder` from `scenery`.
- Produces:
```ts
export type RimDraw = (S: Sheet, Tr: Sheet, f: RimForm, rng: RNG) => void;
export type RimGround = (S: Sheet, inner: [number, number][], outer: [number, number][], rng: RNG) => void; // replaces default ground
export type RimTheme = { draw: Partial<Record<RimKind, RimDraw>>; ground?: RimGround };
export function buildRim(tid: string, inner: number, rr: number, theme: string, gaps: RimGap[], river: RiverPlan, ground: string | null, cliff: string[] | null):
  { group: THREE.Group; dispose(): void };
```
- Default ground: ribbon between `coastOf(inner, rr)` and `coastOf(inner + RIM, rr + RIM)` at y = 0, coloured with the theme's `ground` (same colour as the lawn at the join, no seam).
- Outer cliff: `drawCliffs(S, coastOf(inner + RIM, rr + RIM), { ...river, half: inner + RIM, dry: true }, cliff, tid, theme)`.
- Default draws for every kind (a hill mound / boulder / tree) so the stubs render something; theme files override by kind.
- River: dry → a fading strip of the bed colour from each exit across the belt; wet → a still water disc (r ≈ exit width + 1.5) at each exit at `WATER_Y`. Exit points: `river.points[0]` and `river.exit`.
- Wiring in `Island.sync` (after the islets block, reusing its `blocked` list): `gaps = [...blocked, ...exitGaps]` where `exitGaps = [river.points[0], river.exit].map(p => [Math.atan2(p.z, p.x), Math.atan2(p.width + 2, inner)])`. Key `tid|half|theme|gaps(2dp)`; rebuild + dispose on change; `this.place(this.rim)`; in `cull`: `if (this.rim) this.rim.group.visible = onScreen`.

- [ ] **Step 1: Failing test** `rim.test.ts`: for themes `snow|tropical|oasis|farm`, `buildRim("t", 34.5, 9.5, theme, [], planRiver(1, 2), null, null)` returns a group with ≥ 1 child; `dispose()` removes it from a parent and does not throw. Also with `{...river, dry: false}` vs dry, both build.
- [ ] **Step 2:** run → FAIL.
- [ ] **Step 3:** Implement `rim.ts`, the three stubs, and the `world.ts` wiring.
- [ ] **Step 4:** `pnpm vitest run src/features/garden3d && pnpm typecheck` → PASS.
- [ ] **Step 5:** Commit `feat(garden3d): build island rim belt with outer cliff`.

### Task 4: Snow rim — **Claude Sonnet**   *(parallel with 5, 6; after 3)*

**Files:** Modify `src/features/garden3d/engine/rim-snow.ts` only. Test: add a case to `rim.test.ts` is not needed; visual check in Task 7.

**Interfaces:** Consumes `RimTheme`, `RimDraw`, `RimForm` (Task 3). Produces `SNOW_RIM.draw` for `snowPeak`, `iceSpike`, `pine`, `drift`.

- [ ] **Step 1:** Implement: `snowPeak` — rounded snow mountain (lit `#eef4f9` / shaded `#b9d0e6`, white cap), sized by `f.r`, `f.h`; `iceSpike` — pointed blue hex shards (reuse look of `snow-kit.ts` `ice`/`deepIce`); `pine` — `tree(Tr, "snowpine", …)`; `drift` — low flattened snow ball. Match `snow-kit.ts` palette and halftone styles.
- [ ] **Step 2:** `pnpm vitest run src/features/garden3d && pnpm typecheck` → PASS.
- [ ] **Step 3:** Commit `feat(garden3d): snow mountains and ice spikes on the snow rim`.

### Task 5: Tropical rim (beach + water ring) — **GPT-6.2-sol (codex)**   *(parallel with 4, 6)*

**Files:** Modify `src/features/garden3d/engine/rim-tropical.ts` only.

**Interfaces:** Produces `TROPICAL_RIM` with `ground` and `draw.rock`, `draw.palm`.

- [ ] **Step 1:** Implement `ground`: sand (`#f4e1ae`) from the inner coast (y = 0, blending into the lawn colour `#efd98f`) sloping to y ≈ −0.3 at ~65 % of the belt; from there to the outer coast a flat shallow-water band (`#9fe0d8` inner → `#58c7c9` outer) at `WATER_Y`, with a white dashed surf stroke along ~80 % of the belt. `rock` — low grey boulders (`#a8a08a`/`#7f7866`); `palm` — palm tree (reuse `tree(Tr, "palm", …)`).
- [ ] **Step 2:** tests + typecheck → PASS.
- [ ] **Step 3:** Commit `feat(garden3d): beach and shallow water ring on the tropical rim`.

### Task 6: Oasis rim — **Claude Sonnet**   *(parallel with 4, 5)*

**Files:** Modify `src/features/garden3d/engine/rim-oasis.ts` only.

**Interfaces:** Produces `OASIS_RIM.draw` for `dune`, `mesa`, `cactus`.

- [ ] **Step 1:** Implement: `dune` — asymmetric sand mound (lit `#efc27a`, slip face `#d99a52`) plus a few ripple strokes; `mesa` — flat-topped red rock (`#d07a48` / `#a8553a`, top `#e09a62`) with one darker stratum stroke `#8c4630`; `cactus` — as in `islets.ts` `decorate('cactus')`. Match `oasis-kit.ts` styles.
- [ ] **Step 2:** tests + typecheck → PASS.
- [ ] **Step 3:** Commit `feat(garden3d): dunes and mesas on the oasis rim`.

### Task 7: Visual check and height tuning — **Claude Sonnet**   *(after 4–6)*

**Files:** May modify `RIM_MAX_H` in `rim-plan.ts` and sizes in `rim-*.ts`; nothing else.

- [ ] **Step 1:** `pnpm dev`, open `/dev/garden3d` (demo themes include snow, tropical, oasis, farm) in ONE headless Playwright browser; screenshot the default view and each of the snow/tropical/oasis/farm islands focused. Close the browser.
- [ ] **Step 2:** Check against the spec's anti-goals: no rim terrain over a garden, the world tree or a neighbour's lawn; no seam at the lawn/rim join; bridges clear above the rim; no waterfall poking out of a wet island's rim; tropical reads as beach → water → cliff.
- [ ] **Step 3:** Tune and re-check (max 3 rounds). Keep `rim-plan.test.ts` green.
- [ ] **Step 4:** Commit `fix(garden3d): tune rim heights` (if anything changed); attach screenshots paths in the report.
