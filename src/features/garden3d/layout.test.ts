import { describe, expect, it } from "vitest";
import {
  BED_W,
  GAP,
  ISLAND_HIGH,
  ISLAND_LOW,
  LOT,
  RIM,
  assignSlots,
  layoutGarden,
  layoutIslands,
} from "./layout";

const ids = (n: number) => Array.from({ length: n }, (_, i) => `member-${i}`);
const flowers = (n: number, big = false) =>
  Array.from({ length: n }, (_, i) => ({ id: `k${i}`, big }));

describe("layoutGarden", () => {
  it("is deterministic and keeps the input order", () => {
    expect(layoutGarden(ids(30))).toEqual(layoutGarden(ids(30)));
    expect(layoutGarden(ids(30)).plots.map((p) => p.id)).toEqual(ids(30));
  });

  it("keeps every plot where it is when people are added", () => {
    for (const n of [1, 8, 9, 24, 25, 48]) {
      expect(layoutGarden(ids(n + 1)).plots.slice(0, n)).toEqual(
        layoutGarden(ids(n)).plots,
      );
    }
  });

  it("grows the island a ring at a time, never shrinking as people join", () => {
    let last = layoutGarden([]).radius;
    for (let n = 1; n <= 60; n++) {
      const { radius } = layoutGarden(ids(n));
      expect(radius).toBeGreaterThanOrEqual(last);
      last = radius;
    }
    expect(layoutGarden(ids(9)).radius).toBeGreaterThan(
      layoutGarden(ids(8)).radius,
    );
  });

  it("gives everyone a lot of their own, off the plaza and on the island", () => {
    const { plots, radius } = layoutGarden(ids(60));
    expect(new Set(plots.map((p) => `${p.a},${p.b}`)).size).toBe(60);
    for (const p of plots) {
      expect([p.a, p.b]).not.toEqual([0, 0]);
      expect([p.x, p.z]).toEqual([p.a * LOT, p.b * LOT]);
      expect(Math.max(Math.abs(p.x), Math.abs(p.z)) + BED_W).toBeLessThan(
        radius,
      );
    }
  });
});

describe("assignSlots", () => {
  it("is determined by the owner and keeps planted flowers still", () => {
    expect(assignSlots("me", flowers(10))).toEqual(
      assignSlots("me", flowers(10)),
    );
    expect(assignSlots("me", flowers(11)).slice(0, 10)).toEqual(
      assignSlots("me", flowers(10)),
    );
  });

  it("never stacks two flowers, and digs a new bed only when the first is full", () => {
    const slots = assignSlots("me", flowers(40))!;
    expect(new Set(slots.map((s) => `${s!.bed}:${s!.qx},${s!.qy}`)).size).toBe(
      40,
    );
    expect(slots.filter((s) => s!.bed === 0)).toHaveLength(36);
    expect(slots.filter((s) => s!.bed === 1)).toHaveLength(4);
  });

  it("gives a sunflower four small places and runs out after four beds", () => {
    expect(
      assignSlots("me", flowers(10, true)).filter((s) => s?.bed === 0),
    ).toHaveLength(9);
    expect(
      assignSlots("me", flowers(150)).filter((s) => s === null),
    ).toHaveLength(6);
  });
});

describe("layoutIslands", () => {
  const gap = (p: { ox: number; oz: number }, q: { ox: number; oz: number }) =>
    Math.max(Math.abs(p.ox - q.ox), Math.abs(p.oz - q.oz));

  it("leaves a single island where it always was", () => {
    expect(layoutIslands([30])).toEqual([{ ox: 0, oz: 0, oy: 0 }]);
  });

  it("keeps every pair of islands a gap apart, whatever their sizes", () => {
    for (const halves of [
      [30, 10],
      [10, 40, 10, 10],
      Array(8).fill(20),
      [60, 12, 12, 12, 30, 5, 5, 5],
    ])
      for (const seeds of [
        [],
        halves.map((_, i) => `island-${i}`),
        halves.map((_, i) => `x${i * 7}`),
      ]) {
        const at = layoutIslands(halves, seeds);
        for (let i = 0; i < halves.length; i++) {
          for (let j = i + 1; j < halves.length; j++) {
            expect(gap(at[i]!, at[j]!)).toBeGreaterThanOrEqual(
              halves[i]! + halves[j]! + GAP - 1e-6,
            );
          }
        }
      }
  });

  it("lets seeded islands stray from the even ring, the same way every time", () => {
    const halves = Array(7).fill(20),
      seeds = halves.map((_, i) => `team-${i}`);
    const even = layoutIslands(halves),
      strayed = layoutIslands(halves, seeds);
    expect(strayed).toEqual(layoutIslands(halves, seeds));
    expect(strayed[0]).toEqual({ ox: 0, oz: 0, oy: 0 });
    const reach = strayed.slice(1).map((p) => Math.hypot(p.ox, p.oz));
    expect(Math.max(...reach) / Math.min(...reach)).toBeGreaterThan(1.1);
    expect(strayed).not.toEqual(even);
  });

  it("puts the main island at the origin and the first of the ring behind it", () => {
    const at = layoutIslands([30, 10, 10]);
    expect(at[0]).toEqual({ ox: 0, oz: 0, oy: 0 });
    expect(at[1]!.oz).toBeLessThan(0);
  });

  it("is the same for the same input", () => {
    expect(layoutIslands([20, 8, 8, 8])).toEqual(layoutIslands([20, 8, 8, 8]));
  });

  it("raises or lowers each other island, the same for the same seed, lower in front and higher behind", () => {
    const halves = Array(8).fill(20),
      seeds = halves.map((_, i) => `team-${i}`);
    const at = layoutIslands(halves, seeds);
    expect(at.map((p) => p.oy)).toEqual(layoutIslands(halves, seeds).map((p) => p.oy));
    expect(at[0]!.oy).toBe(0);
    for (const { oy } of at.slice(1)) {
      expect(oy).toBeGreaterThanOrEqual(ISLAND_LOW);
      expect(oy).toBeLessThanOrEqual(ISLAND_HIGH);
    }
    expect(new Set(at.slice(1).map((p) => p.oy.toFixed(2))).size).toBeGreaterThan(4);
    // into the picture is -x, -z: the island furthest in stands above the one nearest the front
    const far = (p: { ox: number; oz: number }) => -(p.ox + p.oz);
    const byFar = at.slice(1).sort((p, q) => far(p) - far(q));
    expect(byFar.at(-1)!.oy).toBeGreaterThan(byFar[0]!.oy);
    // another seed moves an island up or down
    expect(layoutIslands(halves, seeds.map((s) => s + "!")).map((p) => p.oy)).not.toEqual(at.map((p) => p.oy));
  });
});

describe("RIM", () => {
  it("RIM is one lot", () => expect(RIM).toBe(LOT));
});
