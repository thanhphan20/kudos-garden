import { describe, expect, it } from "vitest";
import { planIslets, planLostIslets } from "./islets-plan";

describe("planIslets", () => {
  it("is deterministic, 1-4 islets for main and clear of blocked directions", () => {
    const blocked: [number, number][] = [[0, 0.6]];
    const a = planIslets("main", 30, blocked);
    expect(a).toEqual(planIslets("main", 30, blocked));
    expect(a.length).toBeGreaterThanOrEqual(1);
    expect(a.length).toBeLessThanOrEqual(4);
    for (const p of a) {
      expect(p.w).toBeGreaterThanOrEqual(2);
      expect(p.w).toBeLessThanOrEqual(6);
      expect(Math.abs(Math.atan2(p.z, p.x))).toBeGreaterThan(0.6);
    }
  });
  it("gives about 55% of islands a cluster", () => {
    const n = 2000;
    let some = 0;
    for (let i = 0; i < n; i++) {
      const c = planIslets("team-" + i, 30).length;
      expect(c).toBeLessThanOrEqual(4);
      if (c) some++;
    }
    expect(some / n).toBeGreaterThan(0.5);
    expect(some / n).toBeLessThan(0.6);
  });
});

describe("planLostIslets", () => {
  const islands = [
    { tid: "main", ox: 0, oz: 0, oy: 0, half: 31 },
    { tid: "east", ox: 110, oz: 0, oy: -3, half: 27 },
    { tid: "north", ox: 0, oz: 110, oy: 5, half: 25 },
    { tid: "west", ox: -110, oz: 0, oy: 2, half: 28 },
    { tid: "south", ox: 0, oz: -110, oy: -4, half: 26 },
  ];
  const bridges = islands.slice(1).map(island => ({ a: "main", b: island.tid }));

  it("places a few stable, unowned islets without intersecting island shores or bridges", () => {
    const result = planLostIslets(islands, bridges);
    expect(result).toEqual(planLostIslets([...islands].reverse(), [...bridges].reverse()));
    expect(result.length).toBeGreaterThanOrEqual(2);
    expect(result.length).toBeLessThanOrEqual(4);
    for (const p of result) {
      for (const island of islands) expect(Math.hypot(p.x - island.ox, p.z - island.oz))
        .toBeGreaterThanOrEqual(island.half + p.w / 2 + 6);
      for (const bridge of bridges) {
        const end = islands.find(island => island.tid === bridge.b)!;
        const t = Math.max(0, Math.min(1, (p.x * end.ox + p.z * end.oz) / (end.ox ** 2 + end.oz ** 2)));
        expect(Math.hypot(p.x - t * end.ox, p.z - t * end.oz)).toBeGreaterThanOrEqual(p.w / 2 + 6);
      }
    }
    for (let i = 0; i < result.length; i++) for (let j = i + 1; j < result.length; j++) {
      const a = result[i]!, b = result[j]!;
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual((a.w + b.w) / 2 + 8);
    }
  });

  it("waits for at least two satellite islands", () => {
    expect(planLostIslets(islands.slice(0, 2), bridges.slice(0, 1))).toEqual([]);
  });
});
