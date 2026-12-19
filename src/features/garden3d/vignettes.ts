/**
 * Which little scene stands on each bare lawn cell and beside the smaller
 * countryside props. Pure and deterministic (no three.js); the drawing is in
 * ./engine/vignettes.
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
/** What a calm cell gets instead of a whole scene. */
export const ACCENTS = ["rocks", "flowerPatch"] as const;
export type Accent = (typeof ACCENTS)[number];

/** Each scene is drawn within this radius, then grown by VIGNETTE_SCALE. */
export const VIGNETTE_BASE_R = 3;
export const VIGNETTE_SCALE = 1.6;
/**
 * A grown scene stays within VIGNETTE_R of its middle (clear of the paths) and
 * under VIGNETTE_H; whatever is taller than VIGNETTE_LOW (the trees) stays
 * within VIGNETTE_TALL_R. So it hides no neighbour's sign or beds.
 */
export const VIGNETTE_R = VIGNETTE_BASE_R * VIGNETTE_SCALE;
export const VIGNETTE_H = 4.3;
export const VIGNETTE_LOW = 2.6;
export const VIGNETTE_TALL_R = 3.8;
/** Sizes tried, largest first, for a scene beside a countryside prop. */
export const SIDE_SCALES = [1.2, 1, 0.8, 0.65] as const;

/** About one bare cell in this many is calm: an accent, not a scene. */
const CALM = 7;

type Lot = { a: number; b: number; kind: string; pond?: boolean; feature?: string };

// stepping through a list by position, so neighbours never match
const byPosition = <T>(list: readonly T[], { a, b }: Lot) =>
  list[(((a + 6 * b) % list.length) + list.length) % list.length]!;

/**
 * Only bare lawn gets one: not plots, the square or the countryside, nor a lot
 * with a pond.
 */
export function vignetteFor(lot: Lot, names: readonly string[] = VIGNETTES): string | null {
  if (lot.kind !== "meadow" || lot.pond) return null;
  if (new RNG(hashStr(`vignette:${lot.a},${lot.b}`)).int(CALM) === 0) {
    return ACCENTS[Math.abs(lot.a + lot.b) % ACCENTS.length]!;
  }
  return byPosition(names, lot);
}

// countryside props that already fill their lot
const LARGE = ["pond", "woods", "orchard", "shed", "paddock", "farmyard", "corral"];
// not a second of the same, and no stone bird bath where the snail looks for a rock
const NOT_BESIDE: Record<string, readonly Vignette[]> = {
  picnic: ["picnic", "bench"],
  flowers: ["wildflowers"],
  rocks: ["birdbath"],
};

/** The smaller scene beside a countryside lot's own prop, if it has room for one. */
export function wildVignetteFor(lot: Lot, names: readonly string[] = VIGNETTES): string | null {
  if (lot.kind !== "wild" || !lot.feature || LARGE.includes(lot.feature)) return null;
  const not = NOT_BESIDE[lot.feature] ?? [];
  return byPosition(names.filter((v) => !(not as readonly string[]).includes(v)), lot);
}

const EDGES = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

/**
 * A themed island's scenes by cell ("a,b"): what vignetteFor and wildVignetteFor give the farm, but seeded by the
 * island too, so two islands of one theme differ. Each scene is one no edge neighbour has, and the least used so far
 * (bare lawn first), so every scene is out before any comes twice and no row or column repeats the next.
 */
export function islandScenes(lots: readonly Lot[], names: readonly string[], seed: string): Map<string, string> {
  const rng = new RNG(hashStr(`scenes:${seed}`));
  const picks = new Map<string, string>();
  const used = new Map(names.map((n) => [n, 0]));
  const wants = (lot: Lot) =>
    lot.kind === "meadow" ? !lot.pond : lot.kind === "wild" && !!lot.feature && !LARGE.includes(lot.feature);
  const order = lots.filter(wants).sort((p, q) => (p.kind === q.kind ? 0 : p.kind === "meadow" ? -1 : 1) || p.b - q.b || p.a - q.a);
  for (const lot of order) {
    const key = `${lot.a},${lot.b}`;
    if (lot.kind === "meadow" && new RNG(hashStr(`vignette:${seed}:${key}`)).int(CALM) === 0) {
      picks.set(key, ACCENTS[rng.int(ACCENTS.length)]!);
      continue;
    }
    const near = EDGES.map(([da, db]) => picks.get(`${lot.a + da},${lot.b + db}`));
    const not: readonly string[] = NOT_BESIDE[lot.feature ?? ""] ?? [];
    const open = names.filter((n) => !near.includes(n));
    const fit = open.filter((n) => !not.includes(n));
    const pool = fit.length ? fit : open.length ? open : names;
    if (!pool.length) continue;
    const least = Math.min(...pool.map((n) => used.get(n)!));
    const pick = rng.pick(pool.filter((n) => used.get(n) === least)) as string;
    used.set(pick, least + 1);
    picks.set(key, pick);
  }
  return picks;
}
