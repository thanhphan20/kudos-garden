import { describe, expect, it } from "vitest";
import { LOT, PATH_W } from "./layout";
import { buildModel } from "./model";
import {
  BRIDGE_LEN,
  ROOM,
  STREAM_W,
  bedRects,
  countrysideReserved,
  corralLot,
  FIELD_HALF,
  lotLayout,
  overlaps,
  streamPlan,
  toolSpots,
  windmillSpot,
  type Rect,
} from "./placement";

const BEDS = [1, 2, 3, 4];
const SEEDS = Array.from({ length: 80 }, (_, i) => `person-${i}`);

function fixed(beds: number): [string, Rect][] {
  const L = lotLayout(beds);
  return [
    ["sign", L.sign],
    ["scarecrow", L.scarecrow],
    ["arch", L.arch[0]],
    ["arch2", L.arch[1]],
    ["greenhouse", L.greenhouse],
    ...Object.entries(L.keepsakes),
  ];
}

const inside = (r: Rect) => Math.abs(r.x) + r.hw <= ROOM + 1e-9 && Math.abs(r.z) + r.hd <= ROOM + 1e-9;

describe("lot placement", () => {
  it.each(BEDS)("keeps everything off the paths, beds and each other with %i beds", (beds) => {
    const things = fixed(beds);
    for (const [name, r] of things) {
      expect(inside(r), `${name} is on the lot`).toBe(true);
      for (const bed of bedRects(beds)) expect(overlaps(r, bed), `${name} is off the beds`).toBe(false);
    }
    for (let i = 0; i < things.length; i++) {
      for (let j = i + 1; j < things.length; j++) {
        expect(overlaps(things[i]![1], things[j]![1]), `${things[i]![0]} / ${things[j]![0]}`).toBe(false);
      }
    }
  });

  it.each(BEDS)("scatters tools clear of everything with %i beds", (beds) => {
    let placed = 0;
    for (const seed of SEEDS) {
      const tools = toolSpots(seed, beds);
      placed += tools.length;
      for (const [i, tool] of tools.entries()) {
        expect(inside(tool)).toBe(true);
        for (const bed of bedRects(beds)) expect(overlaps(tool, bed)).toBe(false);
        for (const [name, r] of fixed(beds)) expect(overlaps(tool, r), `${seed} ${tool.kind} / ${name}`).toBe(false);
        for (const other of tools.slice(i + 1)) expect(overlaps(tool, other)).toBe(false);
      }
    }
    expect(placed).toBeGreaterThan(SEEDS.length / 2);
  });

  it("is the same on every visit and differs between gardens", () => {
    expect(toolSpots("an", 1)).toEqual(toolSpots("an", 1));
    expect(toolSpots("an", 1)).not.toEqual(toolSpots("binh", 1));
    expect(streamPlan("main", 3)).toEqual(streamPlan("main", 3));
    expect(windmillSpot("main", 3)).toEqual(windmillSpot("main", 3));
  });
});

describe("countryside placement", () => {
  // the lanes run between lots, at (k - 0.5) * LOT both ways
  const toLane = (v: number) => Math.abs(v - (Math.round(v / LOT + 0.5) - 0.5) * LOT);

  it.each([2, 3, 4, 6])("crosses a lane only under the bridge (ring %i)", (wild) => {
    for (const seed of SEEDS.slice(0, 20)) {
      const { points, pool, bridge } = streamPlan(seed, wild);
      expect(toLane(bridge.z)).toBeCloseTo(0);
      for (const [x, z] of points) {
        const onLane = toLane(x) < (PATH_W + STREAM_W) / 2 || toLane(z) < (PATH_W + STREAM_W) / 2;
        if (onLane) expect(Math.hypot(x - bridge.x, z - bridge.z)).toBeLessThan(BRIDGE_LEN);
      }
      expect(toLane(pool.x)).toBeGreaterThan(pool.r);
      expect(toLane(pool.z)).toBeGreaterThan(pool.r);
    }
  });

  it.each([2, 3, 4, 6])("keeps the windmill off the lanes and the stream (ring %i)", (wild) => {
    for (const seed of SEEDS.slice(0, 20)) {
      const mill = windmillSpot(seed, wild);
      expect(toLane(mill.x)).toBeGreaterThan(mill.r + PATH_W / 2);
      expect(toLane(mill.z)).toBeGreaterThan(mill.r + PATH_W / 2);
      for (const [x, z] of streamPlan(seed, wild).points) {
        expect(Math.hypot(x - mill.x, z - mill.z)).toBeGreaterThan(mill.r + STREAM_W);
      }
      expect(countrysideReserved(seed, wild).length).toBeGreaterThan(10);
    }
  });
});

describe("the horses' corral", () => {
  const members = (n: number) =>
    Array.from({ length: n }, (_, i) => ({ id: `m${i}`, display_name: `M ${i}`, palette: ["#d9623b"], hidden: false }));

  it("takes a small-prop lot next to the farm, clear of the stream and the windmill, whatever the seed", () => {
    for (const n of [1, 10, 30, 60]) {
      const { lots, wild } = buildModel(members(n), [], 0).islands[0]!;
      // as the countryside was before the corral took one of its lots
      const before = lots.map((l) =>
        l.feature === "corral" ? { ...l, feature: l.a === wild || l.b !== wild ? "flowers" : "well" } : l,
      );
      for (const seed of ["main", "a", "b", "c", "d", "e", "f", "g"]) {
        const lot = corralLot(seed, wild, before)!;
        expect(["flowers", "well"]).toContain(lot.feature);
        // one lot along from the paddock or the farmyard
        const farm = [wild, -wild].map((a) => Math.abs(lot.a - a) + Math.abs(lot.b - wild));
        expect(Math.min(...farm)).toBe(1);
        for (const c of countrysideReserved(seed, wild)) {
          const dx = Math.max(0, Math.abs(c.x - lot.a * LOT) - FIELD_HALF),
            dz = Math.max(0, Math.abs(c.z - lot.b * LOT) - FIELD_HALF);
          expect(Math.hypot(dx, dz)).toBeGreaterThan(c.r);
        }
      }
    }
  });

  it("never takes a lot with a large prop or one an animal needs", () => {
    const taken = ["pond", "woods", "orchard", "shed", "paddock", "farmyard", "hives", "rocks", "fairy", "picnic"];
    for (const feature of taken) {
      const lots = [[2, 1], [1, 2], [-1, 2], [-2, 1]].map(([a, b]) => ({ a: a!, b: b!, feature }));
      expect(corralLot("main", 2, lots)).toBeUndefined();
    }
  });
});
