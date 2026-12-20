/** Pure, deterministic placement, moved from the prototype (30-plot.js, 50-garden.js). No three.js. */
import { hashStr, RNG } from "./engine/rng";

/** Every bed is 3 x 3 tiles of 1.5 m; a person can have up to four beds on their lot. */
export const BED_N = 3;
export const MAX_PLOTS = 4;
export const TILE = 1.5;
export const BED_W = BED_N * TILE;
export const LOT = 13.4;
/** Width of the rim terrain belt around each island's lawn: one lot. */
export const RIM = LOT;
/** The main island keeps its old edge (the user found a rim round it too empty); every other island has one. */
export const rimOf = (tid: string) => (tid === "main" ? 0 : RIM);

export const PATH_W = 1.5;
export const SQUARE_R = 5.7;
export const SQUARE_LAMPS = [[3.4, 3.4], [-3.4, 3.4], [3.4, -3.4], [-3.4, -3.4]];

export const lotCentre = (a: number, b: number) => [a * LOT, b * LOT] as const;

/** Where the beds stand on a lot, for one to four of them (x, z from the lot's middle). */
const SPREAD = (BED_W + 1.8) / 2; // a person's beds stand well apart, with lawn to walk between
export const BED_SPOTS: readonly (readonly (readonly [number, number])[])[] = [
  [],
  [[0, 0]],
  [[-SPREAD, SPREAD], [SPREAD, -SPREAD]],
  [[-SPREAD, SPREAD], [SPREAD, -SPREAD], [-SPREAD, -SPREAD]],
  [[-SPREAD, SPREAD], [SPREAD, -SPREAD], [-SPREAD, -SPREAD], [SPREAD, SPREAD]],
];

/** Lots around the plaza, nearest ring first, each starting from the front of the picture. */
export function lotCells(ringMax: number) {
  const cells: { a: number; b: number; ring: number; ang: number }[] = [];
  for (let a = -ringMax; a <= ringMax; a++) {
    for (let b = -ringMax; b <= ringMax; b++) {
      if (!a && !b) continue;
      const ring = Math.max(Math.abs(a), Math.abs(b));
      let ang = Math.atan2(a - b, a + b);
      if (ang < 0) ang += Math.PI * 2;
      cells.push({ a, b, ring, ang: ang + ring * 10 });
    }
  }
  return cells.sort((p, q) => p.ang - q.ang);
}

export const ringFor = (n: number) => {
  let r = 1;
  while ((2 * r + 1) ** 2 - 1 < n) r++;
  return r;
};

/** Rings of countryside around the plots. */
export const WILD = 1;
/** Half the side of the island's ground slab. */
export const islandHalf = (ring: number) => (ring + WILD + 0.5) * LOT + 2;

/**
 * Person i gets lot i, so pass ids in join order (oldest first): appending
 * never moves an existing plot.
 */
export function layoutGarden(memberIds: readonly string[]) {
  const ring = ringFor(memberIds.length);
  const cells = lotCells(ring);
  const plots = memberIds.map((id, i) => {
    const { a, b } = cells[i]!;
    const [x, z] = lotCentre(a, b);
    return { id, a, b, x, z };
  });
  return { ring, radius: islandHalf(ring), plots };
}

// ---------------------------------------------------------------- places in a bed
// Small flowers sit on odd quarter-tiles from a bed's middle; a sunflower takes
// the four around an even one.

export type Slot = { bed: number; qx: number; qy: number };
const SLOT_MAX = 2 * BED_N - 1;

function hash2(x: number, y: number, s: number) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function slotOrder(owner: string, bed: number) {
  const h = hashStr(`${owner}#${bed}`);
  // Three spots along the back are kept for sunflowers.
  const E = SLOT_MAX - 1;
  const KEEP = [[-E, -E], [-E, 0], [0, -E]] as const;
  const kept = (x: number, y: number) => KEEP.some(([kx, ky]) => Math.abs(x - kx) === 1 && Math.abs(y - ky) === 1);
  const small: number[][] = [];
  for (let x = -SLOT_MAX; x <= SLOT_MAX; x += 2) {
    for (let y = -SLOT_MAX; y <= SLOT_MAX; y += 2) {
      small.push([x, y, kept(x, y) ? 1 : 0, Math.max(Math.abs(x), Math.abs(y)), hash2(x, y, h)]);
    }
  }
  small.sort((a, b) => a[2]! - b[2]! || a[3]! - b[3]! || a[4]! - b[4]!);
  const big: number[][] = [];
  for (let x = -E; x <= E; x += 2) {
    for (let y = -E; y <= E; y += 2) {
      big.push([x, y, KEEP.findIndex(([kx, ky]) => kx === x && ky === y), hash2(y, x, h)]);
    }
  }
  big.sort((a, b) => Number(b[2]! >= 0) - Number(a[2]! >= 0) || a[0]! + a[1]! - (b[0]! + b[1]!) || a[3]! - b[3]!);
  return { small, big };
}

const AROUND = [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const;

/**
 * Places for one person's flowers, given oldest first so planted ones stay put.
 * A new bed is dug only when the earlier ones are full; null once all four are.
 */
export function assignSlots(owner: string, flowers: readonly { big: boolean }[]): (Slot | null)[] {
  const taken = new Set<string>();
  const orders = Array.from({ length: MAX_PLOTS }, (_, bed) => slotOrder(owner, bed));
  return flowers.map(({ big }) => {
    const cells = (x: number, y: number) => (big ? AROUND.map(([dx, dy]) => [x + dx, y + dy]) : [[x, y]]);
    for (let bed = 0; bed < MAX_PLOTS; bed++) {
      for (const [x, y] of big ? orders[bed]!.big : orders[bed]!.small) {
        const keys = cells(x!, y!).map(([cx, cy]) => `${bed}:${cx},${cy}`);
        if (keys.some((key) => taken.has(key))) continue;
        keys.forEach((key) => taken.add(key));
        return { bed, qx: x!, qy: y! };
      }
    }
    return null;
  });
}

/** The clear gap, in metres, between two islands' ground slabs. */
export const GAP = 12;

/** How far each island may stray from an even ring: ±25% in distance, ±12° in angle. */
const STRAY_R = 0.25;
const STRAY_ANGLE = (12 * Math.PI) / 180;
const unit = (salt: string, seed: string) => new RNG(salt + seed).f();
/** The others stand between 8 m below and 10 m above the main island's lawn. */
export const ISLAND_LOW = -8;
export const ISLAND_HIGH = 10;

/**
 * Where each island stands. The first (the main one) is at the origin; the others sit round a ring round it,
 * starting behind it (negative z), so the lawn with the banner in front stays clear. Each island with a
 * `seed` strays a little from the even ring, always the same way for the same seed, so the cluster looks
 * natural. The ring is the smallest that keeps every pair of slabs (squares of half-side `half`, as
 * islandHalf gives) GAP apart.
 *
 * Each of the others also stands higher or lower (oy): mostly by how far into the picture it is, so the
 * ones in front sit low and the ones behind high and they hide each other less, plus a little of its seed.
 */
export function layoutIslands(halves: readonly number[], seeds: readonly string[] = []): { ox: number; oz: number; oy: number }[] {
  const others = halves.length - 1;
  if (others <= 0) return halves.map(() => ({ ox: 0, oz: 0, oy: 0 }));
  // the direction and reach of each of the others, and the origin for the main island
  const point = (i: number) => {
    if (i === 0) return [0, 0] as const;
    const seed = seeds[i];
    const stray = (salt: string) => (seed === undefined ? 0 : unit(salt, seed) * 2 - 1);
    const t = (2 * Math.PI * (i - 1)) / others + stray("angle:") * STRAY_ANGLE;
    const reach = 1 + stray("reach:") * STRAY_R;
    return [Math.sin(t) * reach, -Math.cos(t) * reach] as const;
  };
  // every pair is scaled by the same radius, so the needed radius is the largest ratio
  let radius = 0;
  for (let i = 0; i < halves.length; i++) {
    for (let j = i + 1; j < halves.length; j++) {
      const [ax, az] = point(i);
      const [bx, bz] = point(j);
      const apart = Math.max(Math.abs(ax - bx), Math.abs(az - bz));
      radius = Math.max(radius, (halves[i]! + halves[j]! + GAP) / apart);
    }
  }
  const mid = (ISLAND_HIGH + ISLAND_LOW) / 2, swing = (ISLAND_HIGH - ISLAND_LOW) / 2;
  return halves.map((_, i) => {
    const [x, z] = point(i);
    // into the picture is -x and -z (see VIEW_F)
    const far = -(x + z) * Math.SQRT1_2;
    const jitter = seeds[i] === undefined ? 0 : unit("height:", seeds[i]) * 2 - 1;
    const oy = i === 0 ? 0 : mid + swing * Math.max(-1, Math.min(1, 0.6 * far + 0.4 * jitter));
    // + 0 turns a -0 into 0
    return { ox: x * radius + 0, oz: z * radius + 0, oy: oy + 0 };
  });
}
