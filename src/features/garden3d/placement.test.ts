import { describe, expect, it } from "vitest";
import { LOT, PATH_W } from "./layout";
import {
  BRIDGE_LEN,
  ROOM,
  STREAM_W,
  bedRects,
  countrysideReserved,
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
