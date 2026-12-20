# Island rim terrain — design

Date: 2026-12-20 · Status: approved

## Intent

Islands today are a flat, rounded square slab: the garden (plaza and plots) in the middle, one ring of
countryside lots around it, then the cliff. The user wants islands to feel like real places with natural
landforms — snowy and icy mountains on the snow island, beaches on the tropical island, desert dunes on the
oasis — by **expanding each island with a new belt of terrain around its edge**. Purely to look at.

## Goals

- Every island except the main (central) one gets a new outer **rim belt** around the existing slab; the island grows by the belt's width. **Revised 2026-12-20 (user):** the main island keeps its old edge, river and waterfall (`rimOf(tid)` in layout.ts).
- Three themes get their own terrain (mockup: `.superpowers/brainstorm/337-1797779262/content/terrain-edges.html`):
  - **snow** — rounded snow mountains with pointed blue ice spikes among them, a few snowy pines, low drifts in front.
  - **tropical** — sand sloping down into a ring of shallow turquoise water around the island's edge, a white
    surf line, then the cliff ("option A"). Low grey rocks and palms toward the back.
  - **oasis** — rippled dunes in front; big dunes and red flat-topped mesas (with a darker stratum line) behind;
    a few cacti.
- The other nine themes get one shared placeholder: gentle grassy hills in the island's `ground` colour.
- Tall terrain sits at the **back** of the island (into the picture, i.e. toward local −x / −z, see `VIEW_F`);
  the front stays low so nothing hides the garden.

## Non-goals

- Nothing lives on the rim: no animal navigation, no perches, no flowers or growth tied to thanks.
- No per-theme terrain for the other nine themes yet (later, one theme at a time, once these three are seen).
- No waterfalls spilling off the tropical beach (option B was rejected).

## Anti-goals (fails even if it "works")

- The garden, countryside, river, paths, plots or animals change in any way.
- Mountains hide the garden, the hub's world tree, or a neighbouring island from the default camera.
- A visible seam (colour or height step) where the old lawn meets the rim.
- Bridges between islands or the river's exits blocked by terrain.

## Constraints found in the code

- `I.half` (model, `model.ts` → `islandHalf(ring)`) drives island spacing (`layoutIslands`), islets
  (`planIslets`, at `half * 1.3`), lost islets, atmosphere radius, cull sphere, camera fit, `islandAt`, lower clouds
  (`cliffDepth(island.half)`).
- The scenery's own half (`buildScenery`: `(wild + 0.5) * LOT + 2`), `planRiver`, `NavGrid(sc.half)` and
  `scenery.inside` are separate and must stay unchanged.
- Bridges (`scenery.ts` ~line 761) find each shore by walking out until `scenery.inside` fails — they start at the
  old lawn edge and will now cross the rim.
- The river (wet for farm/lake, a dry bed otherwise) runs east–west across the island and leaves at both ends
  (`stage.ts` passes `scenery.river.exit`), with waterfalls at the wet exits.
- Islands rotate only ±8° (`islandAngle`), so "back" in local coordinates is stable enough.
- Islands float in the sky; there is no sea below. Any water on the rim is on the island itself.
- Rendering is through `Sheet` (`addStatic`, crayon/pencil strokes) with the hand-drawn palette; follow the
  existing kits (`engine/themes/*-kit.ts`) for shapes and colours.

## Approaches

1. **Rim as its own layer outside the old slab (chosen).** A new module builds the rim like islets/atmosphere
   are built (pure seeded plan + a builder, rebuilt on a key, added to the island's `lift`). The model's `half`
   grows by the rim width so spacing, islets, clouds and camera follow automatically; scenery internals are
   untouched. Cost: the join between old lawn and rim must be matched by hand (colour and height).
2. **Fold the rim into the island's ground.** Extend `cutTurf`/`drawCliffs` so the turf becomes a heightfield out
   to the new edge. Perfectly seamless, but rewrites the most intricate code (river, turf, cliffs) and risks the
   vignette tests. Rejected: the rim is decorative, so the working code should not move.

The user picked approach 1.

## Design

- **Width:** one constant `RIM` ≈ one lot (13.4 m). Model `half = islandHalf(ring) + RIM`. `islandHalf` itself
  and every scenery/river/nav use of it stay as they are.
- **Plan (pure, seeded, tested):** `planRim(tid, innerHalf, theme, gaps)` → list of landform placements
  (kind, local x/z, size, height, rotation) inside the belt between the old edge and the new edge, following the
  rounded-square outline. Same inputs → same plan. Heights scale up toward the back and fall off toward the front.
- **Gaps:** directions where nothing tall may stand:
  - each bridge direction (reuse the `blocked` angle list `Island.sync` already builds for islets) — the rim there
    is low, flat ground under the bridge;
  - both river exits. **Revised 2026-12-20 (user):** the river must still reach the island's edge and fall off it,
    as before the rim. A **wet** river continues across the rim as a water channel (rim ground cut for it, banks
    like the lawn's) to the new outer edge, and the waterfall, side streams and rainbow fall from the new edge
    down the new outer cliff. A **dry** bed continues across the rim at full width, opaque, to where the theme's
    ground ends (the outer edge, or the waterline on the tropical rim). The earlier "pool / fading channel" call is
    dropped: it hid the main island's waterfall and drew translucent beige wedges.
- **Height budget** *(builder-check call, mine)*: tallest peaks ≈ 18 m (snow), mesas ≈ 10 m, tropical rocks ≈ 4 m,
  placeholder hills ≈ 3 m. Height falls off **gradually** (smooth cone) toward gap directions, not a hard cut.
  Acceptance is visual: on the default camera, with the main island and its neighbours in view, no rim terrain
  covers a garden, the world tree, or a neighbour's lawn. Tune down if it does.
- **Builder:** `buildRim(...)` turns the plan into meshes: the belt's ground (theme ground colour at the join so it
  blends into the lawn), the landforms, and a new outer cliff for the bigger outline (reuse `drawCliffs` with the
  new coast and the theme's `cliff` colours) so the old cliff is hidden inside it.
- **Tropical water:** a flat water band at the outer part of the belt with a white dashed surf line, the sand
  sloping into it.
- **Camera (user's decision):** the focus framing grows to take in the whole rim — `fitPoints`, `islandFit`,
  bounds all keep using the bigger model `half`. The garden looks ~25% smaller on screen; that is accepted.
  Clicks on the rim select that island (`islandAt`/`islandUnder` on `half`) — my call.
- **Wiring:** `Island.sync` rebuilds the rim when `tid | half | theme | gaps` changes; `cull` shows it when the island
  is on screen (like islets/atmosphere); dispose on rebuild.

## Calls left to the builder

- Exact landform counts, sizes, colours within each theme's palette, mesh resolution.
- Whether the rim ground is one ribbon mesh or tiles, as long as there is no seam.
- How low/flat the bridge gap is, as long as the bridge deck stays clearly above it.
- Placeholder hill shape for the other nine themes.
