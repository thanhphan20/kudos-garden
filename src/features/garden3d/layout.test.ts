import { describe, expect, it } from "vitest";
import { BED_W, LOT, assignSlots, layoutGarden } from "./layout";

const ids = (n: number) => Array.from({ length: n }, (_, i) => `member-${i}`);
const flowers = (n: number, big = false) => Array.from({ length: n }, (_, i) => ({ id: `k${i}`, big }));

describe("layoutGarden", () => {
  it("is deterministic and keeps the input order", () => {
    expect(layoutGarden(ids(30))).toEqual(layoutGarden(ids(30)));
    expect(layoutGarden(ids(30)).plots.map((p) => p.id)).toEqual(ids(30));
  });

  it("keeps every plot where it is when people are added", () => {
    for (const n of [1, 8, 9, 24, 25, 48]) {
      expect(layoutGarden(ids(n + 1)).plots.slice(0, n)).toEqual(layoutGarden(ids(n)).plots);
    }
  });

  it("grows the island a ring at a time, never shrinking as people join", () => {
    let last = layoutGarden([]).radius;
    for (let n = 1; n <= 60; n++) {
      const { radius } = layoutGarden(ids(n));
      expect(radius).toBeGreaterThanOrEqual(last);
      last = radius;
    }
    expect(layoutGarden(ids(9)).radius).toBeGreaterThan(layoutGarden(ids(8)).radius);
  });

  it("gives everyone a lot of their own, off the plaza and on the island", () => {
    const { plots, radius } = layoutGarden(ids(60));
    expect(new Set(plots.map((p) => `${p.a},${p.b}`)).size).toBe(60);
    for (const p of plots) {
      expect([p.a, p.b]).not.toEqual([0, 0]);
      expect([p.x, p.z]).toEqual([p.a * LOT, p.b * LOT]);
      expect(Math.max(Math.abs(p.x), Math.abs(p.z)) + BED_W).toBeLessThan(radius);
    }
  });
});

describe("assignSlots", () => {
  it("is determined by the owner and keeps planted flowers still", () => {
    expect(assignSlots("me", flowers(10))).toEqual(assignSlots("me", flowers(10)));
    expect(assignSlots("me", flowers(11)).slice(0, 10)).toEqual(assignSlots("me", flowers(10)));
  });

  it("never stacks two flowers, and digs a new bed only when the first is full", () => {
    const slots = assignSlots("me", flowers(40))!;
    expect(new Set(slots.map((s) => `${s!.bed}:${s!.qx},${s!.qy}`)).size).toBe(40);
    expect(slots.filter((s) => s!.bed === 0)).toHaveLength(36);
    expect(slots.filter((s) => s!.bed === 1)).toHaveLength(4);
  });

  it("gives a sunflower four small places and runs out after four beds", () => {
    expect(assignSlots("me", flowers(10, true)).filter((s) => s?.bed === 0)).toHaveLength(9);
    expect(assignSlots("me", flowers(150)).filter((s) => s === null)).toHaveLength(6);
  });
});
