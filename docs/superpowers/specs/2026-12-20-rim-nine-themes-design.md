# Rim terrain for the remaining nine themes — short design

Date: 2026-12-20 · Status: approved (user picked "all 9 themes", mockup approved)
Extends: `2026-12-20-island-rim-terrain-design.md` (all its rules hold: decorative only, tall at the back,
smooth falloff to ≤ 1 m toward bridges/neighbours and river exits, river crosses the rim and falls from the new edge).

## Intent

Every theme an admin can pick should come with its own rim, so any new island looks finished. Snow, tropical and
oasis are done; this covers the other nine. **The main (central) island stays exactly as it is — no rim**
(`rimOf("main") === 0`), whatever its theme.

## Per theme (mockup: `.superpowers/brainstorm/1846-1797783228/content/rim-nine-themes.html`)

| Theme | Rim |
|---|---|
| farm | rolling grass hills with striped crop fields on their slopes, hedgerows, hay bales in front |
| orchard | hills planted with rows of fruit trees (red fruit), autumn orange-leaved trees at the back |
| fairy | giant mushrooms (pink/red caps, white spots) on mossy mounds at the back, purple crystal clusters |
| lake | fresh-water ring round the edge (tropical-style ground in lake colours), reeds and lily pads at the shore, weeping willows on low mounds behind |
| meadow | gentle hills covered in wildflowers (yellow/purple/white), one big lone tree on a hilltop |
| camp | grey granite mountains with light snow on top, dense pines at their foot, boulders in front |
| zen | tall limestone karst pillars topped with trees (ink-painting style), mist bands across them, bamboo clumps in front |
| lighthouse | dark-blue sea ring with white surf, grey grassy headlands at the back, sea stacks standing in the water |
| greenhouse | terraced green hills on red terracotta earth, straight crop rows in front |

## Approach

Same as the first three (only sensible way — the system exists): new `RimKind`s and per-theme mixes in
`rim-plan.ts`, one `rim-<theme>.ts` per theme registered in `rim.ts`. The tropical water-ring ground is factored
into a shared helper so lake and lighthouse reuse it with their own colours. Lake has a **wet** river, so the
shared river-crossing code must work with a water-ring ground and a wet river (the channel joins the ring's water).

## Left to the builder

Exact kind names, sizes, counts and colours within each theme's palette (`themes.ts` ground/cliff/path, the theme
kit under `engine/themes/`), and how props are placed across the belt (land / shore / water).
