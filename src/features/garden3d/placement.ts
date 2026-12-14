/**
 * Where the signs, milestones, tools, stream and windmill stand. Pure and
 * deterministic (no three.js): the same garden seed gives the same places.
 * Lot space is x, z from the lot's middle; the camera looks from +x, +z.
 */
import { RNG, hashStr } from "./engine/rng";
import { BED_SPOTS, BED_W, LOT, MAX_PLOTS, PATH_W } from "./layout";

/** An axis-aligned footprint: middle and half sizes. */
export type Rect = { x: number; z: number; hw: number; hd: number };

export const overlaps = (a: Rect, b: Rect) =>
  Math.abs(a.x - b.x) < a.hw + b.hw - 1e-9 && Math.abs(a.z - b.z) < a.hd + b.hd - 1e-9;

/** Half the side of the part of a lot inside its paths. */
export const ROOM = LOT / 2 - PATH_W / 2;

const rect = (x: number, z: number, hw: number, hd = hw): Rect => ({ x, z, hw, hd });
const bedCount = (beds: number) => Math.max(1, Math.min(MAX_PLOTS, beds));
export const bedRects = (beds: number) => BED_SPOTS[bedCount(beds)]!.map(([x, z]) => rect(x!, z!, BED_W / 2));

/** Everything that has, or may come to have, a fixed place on a lot with this many beds. */
export function lotLayout(beds: number) {
  const n = bedCount(beds);
  const four = n >= MAX_PLOTS;
  const [bx, bz] = BED_SPOTS[n]![0]!;
  // the name sign: at the front corner of the front-most bed, never off the lot
  const reach = Math.max(...BED_SPOTS[n]!.map(([x, z]) => (x! + z!) / 2));
  const d = Math.min(ROOM - 0.25, reach + BED_W / 2 + 0.95);
  const archZ = Math.min(ROOM - 0.3, bz! + BED_W / 2 + 0.35);
  const sign = rect(d, d, 0.12);
  const scarecrow = rect(-3.3, 0, 0.45);
  // the rose arch stands along the first bed's path side: its two posts
  const arch = [rect(bx! - 1.15, archZ, 0.08), rect(bx! + 1.15, archZ, 0.08)] as const;
  const greenhouse = four ? rect(0, -3.15, 0.8, 0.65) : rect(4.6, -0.2, 0.8, 0.65);
  // four beds leave only the middle: a bird bath
  const keepsakes = four
    ? { birdhouse: rect(0, 0, 0.42) }
    : {
        birdhouse: rect(5.25, 1.8, 0.25),
        bench: rect(1.7, 5.3, 0.9, 0.27),
        fenceX: rect(ROOM - 0.3, 1.45, 0.06, 3.05),
        fenceZ: rect(1.45, ROOM - 0.3, 3.05, 0.06),
        lightPost1: rect(5.4, 3.2, 0.08),
        lightPost2: rect(3.2, 5.4, 0.08),
        gnome1: rect(3.75, 5.2, 0.17),
        gnome2: rect(4.35, 5.2, 0.17),
        gnome3: rect(5.2, 3.9, 0.17),
      };
  // stepping stones: from the front of the lot in toward the beds, stopping short of the sign
  const stones = {
    from: four ? ([0, ROOM - 0.35] as const) : ([ROOM - 0.4, ROOM - 0.4] as const),
    to: four ? ([0, 1.0] as const) : ([d + 0.5, d + 0.5] as const),
  };
  return { sign, scarecrow, arch, greenhouse, keepsakes, stones };
}

export const TOOL_KINDS = ["wheelbarrow", "wateringCan", "basket", "pots", "fence"] as const;
export type ToolKind = (typeof TOOL_KINDS)[number];
export type Tool = Rect & { kind: ToolKind; turn: boolean };

const TOOL_SIZE: Record<ToolKind, [number, number]> = {
  wheelbarrow: [0.86, 0.4],
  wateringCan: [0.5, 0.25],
  basket: [0.36, 0.36],
  pots: [0.55, 0.3],
  fence: [0.7, 0.08],
};

function reserved(beds: number): Rect[] {
  const L = lotLayout(beds);
  const path: Rect[] = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    path.push(rect(
      L.stones.from[0] + (L.stones.to[0] - L.stones.from[0]) * t,
      L.stones.from[1] + (L.stones.to[1] - L.stones.from[1]) * t,
      0.4,
    ));
  }
  return [L.sign, L.scarecrow, ...L.arch, L.greenhouse, ...Object.values(L.keepsakes), ...path];
}

/**
 * Garden tools lying about near the beds. They keep clear of the beds, the
 * paths and every place something else may be built later, so they never move
 * when a milestone arrives.
 */
export function toolSpots(seed: string, beds: number): Tool[] {
  const rng = new RNG(hashStr("tools:" + seed));
  const n = bedCount(beds);
  const taken: Rect[] = [...bedRects(n).map((b) => rect(b.x, b.z, b.hw + 0.15)), ...reserved(n)];
  const { sign } = lotLayout(n);
  const out: Tool[] = [];
  const kinds: ToolKind[] = [...TOOL_KINDS];
  const want = n < 3 ? 2 : 1;
  while (out.length < want && kinds.length) {
    const kind = kinds.splice(rng.int(kinds.length), 1)[0]!;
    const turn = rng.chance(0.5);
    const [a, b] = TOOL_SIZE[kind];
    const [hw, hd] = turn ? [b, a] : [a, b];
    for (let tries = 0; tries < 60; tries++) {
      const spot = rect(rng.range(-ROOM + hw, ROOM - hw), rng.range(-ROOM + hd, ROOM - hd), hw, hd);
      // nothing just in front of the sign, where it would hide the name
      const front = spot.x + spot.z - sign.x - sign.z;
      if (front > -0.5 && front < 2.5 && Math.abs(spot.x - spot.z) < 3) continue;
      if (taken.some((t) => overlaps(t, spot))) continue;
      taken.push(spot);
      out.push({ ...spot, kind, turn });
      break;
    }
  }
  return out;
}

// ------------------------------------------------------------- out in the countryside

export type Circle = { x: number; z: number; r: number };
export const STREAM_W = 1.1;
export const BRIDGE_LEN = 3;

/**
 * The stream flows out of the pond on the +x side of the countryside, under a
 * bridge where the track crosses, to a small pool. `wild` is the island's
 * outermost ring of lots.
 */
export function streamPlan(seed: string, wild: number) {
  const rng = new RNG(hashStr("stream:" + seed));
  const d = rng.chance(0.5) ? 1 : -1;
  const X = wild * LOT;
  const jig = () => rng.range(-0.15, 0.15);
  const knots: [number, number][] = [
    [X - 2.6, 0.9 * d],
    [X - 4.3 + jig(), 3.3 * d],
    [X - 4.7, (LOT / 2) * d],
    [X - 4.2 + jig(), 10.2 * d],
    [X - 4.8 + jig(), 13.2 * d],
    [X - 4.4 + jig(), 16.6 * d],
  ];
  // Catmull-Rom through the knots
  const points: [number, number][] = [];
  const at = (i: number) => knots[Math.max(0, Math.min(knots.length - 1, i))]!;
  for (let i = 0; i < knots.length - 1; i++) {
    for (let k = 0; k < 6; k++) {
      const t = k / 6;
      const p = [0, 1].map((c) => {
        const [a, b, e, f] = [at(i - 1)[c]!, at(i)[c]!, at(i + 1)[c]!, at(i + 2)[c]!];
        return 0.5 * (2 * b + (e - a) * t + (2 * a - 5 * b + 4 * e - f) * t * t + (3 * b - a - 3 * e + f) * t * t * t);
      });
      points.push([p[0]!, p[1]!]);
    }
  }
  points.push(at(knots.length - 1));
  const end = at(knots.length - 1);
  return {
    points,
    pool: { x: end[0], z: end[1], r: 1.15 } as Circle,
    bridge: { x: knots[2]![0], z: knots[2]![1] },
  };
}

/** The windmill: by the coast, in one of two countryside lots that hold only rocks or woods. */
export function windmillSpot(seed: string, wild: number): Circle {
  const far = wild * LOT + 1.5;
  return new RNG(hashStr("windmill:" + seed)).chance(0.5) ? { x: LOT, z: -far, r: 1.6 } : { x: -far, z: -LOT, r: 1.6 };
}

/**
 * Ground the countryside is planted around, whether or not the stream and the
 * windmill are there yet, so nothing moves when they unlock.
 */
export function countrysideReserved(seed: string, wild: number): Circle[] {
  const stream = streamPlan(seed, wild);
  const mill = windmillSpot(seed, wild);
  return [
    ...stream.points.map(([x, z]) => ({ x, z, r: STREAM_W })),
    { ...stream.pool, r: stream.pool.r + 0.4 },
    { x: stream.bridge.x, z: stream.bridge.z, r: BRIDGE_LEN / 2 + 0.3 },
    { ...mill, r: 3 },
  ];
}

// ------------------------------------------------------------- the small farm

/** Half the side of a fenced field, centred on its countryside lot. */
export const FIELD_HALF = 4.8;

/**
 * What stands in each field, from the lot's middle: the animals walk round it.
 * Sheep and goats share the paddock (a goat likes the rock); the pigs and the
 * cow have the farmyard; the horses have the corral.
 */
export const FIELDS = {
  paddock: {
    feeder: { x: -2.6, z: -2.9, r: 0.95 },
    rock: { x: 2.5, z: -1.9, r: 0.75 },
  },
  farmyard: {
    trough: { x: -2.5, z: -3.1, r: 0.9 },
    mud: { x: 2.0, z: 1.8, r: 1.6 },
    bales: { x: -3.1, z: 2.6, r: 0.9 },
  },
  corral: {
    shelter: { x: -3.1, z: -3.8, r: 1.5 },
    trough: { x: 2.9, z: -3.6, r: 0.8 },
  },
} as const;
export type Field = keyof typeof FIELDS;
export const isField = (feature: string | undefined): feature is Field =>
  feature === "paddock" || feature === "farmyard" || feature === "corral";

/**
 * The countryside lot the horses' corral takes: one next to the paddock or the
 * farmyard that only holds a small prop, clear of the ground kept for the stream
 * and the windmill. Not a lot an animal needs (hives, rocks, fairy ring).
 */
export function corralLot<L extends { a: number; b: number; feature?: string }>(
  seed: string,
  wild: number,
  lots: readonly L[],
): L | undefined {
  const reserved = countrysideReserved(seed, wild);
  const beside = [[wild, wild - 1], [wild - 1, wild], [1 - wild, wild], [-wild, wild - 1]] as const;
  for (const [a, b] of beside) {
    const lot = lots.find((l) => l.a === a && l.b === b);
    if (lot?.feature !== "flowers" && lot?.feature !== "well") continue;
    const clear = reserved.every(
      (c) =>
        Math.hypot(Math.max(0, Math.abs(c.x - a * LOT) - FIELD_HALF), Math.max(0, Math.abs(c.z - b * LOT) - FIELD_HALF)) > c.r,
    );
    if (clear) return lot;
  }
}
