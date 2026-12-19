import { describe, expect, it } from "vitest";
import { planIslets } from "./islets-plan";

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
