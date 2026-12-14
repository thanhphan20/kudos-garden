/**
 * Which little scene stands on each bare lawn cell. Pure and deterministic
 * (no three.js); the drawing is in ./engine/vignettes.
 */
import { RNG, hashStr } from "./engine/rng";

export const VIGNETTES = [
  "wildflowers",
  "picnic",
  "bench",
  "birdbath",
  "pumpkins",
  "hayBales",
  "logPile",
  "firePit",
  "gnomes",
  "orchard",
] as const;
export type Vignette = (typeof VIGNETTES)[number];

/**
 * Everything a vignette draws stays inside this cylinder at the middle of its
 * cell: clear of the paths, and too small to hide a neighbour's sign or beds.
 */
export const VIGNETTE_R = 3;
export const VIGNETTE_H = 3.8;

/** About one cell in this many stays plain lawn. */
const CALM = 4;

/**
 * Only bare lawn gets one: not plots, the square or the countryside (which has
 * its own scenes, the stream, the windmill and the animals' homes), nor a lot
 * with a pond.
 */
export function vignetteFor(lot: { a: number; b: number; kind: string; pond?: boolean }): Vignette | null {
  if (lot.kind !== "meadow" || lot.pond) return null;
  if (new RNG(hashStr(`vignette:${lot.a},${lot.b}`)).int(CALM) === 0) return null;
  // stepping through the list by position, so neighbours never match
  const n = VIGNETTES.length;
  return VIGNETTES[(((lot.a + 6 * lot.b) % n) + n) % n]!;
}
