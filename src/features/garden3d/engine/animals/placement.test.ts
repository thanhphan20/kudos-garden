import { describe, expect, it, vi } from "vitest";
import { ANIMALS, ANIMAL_STEP } from "../../unlocks";
import { chooseFlower, extendTrail, followTrail, koiCurve, lilyPads, spawnCounts, type Trail } from "./placement";

describe("animal populations", () => {
  it("adds one species at each existing milestone and keeps previous counts stable", () => {
    const seed = "island:3:4:main";
    const full = spawnCounts(ANIMAL_STEP * ANIMALS.length, seed);
    expect(full.hens).toBeGreaterThanOrEqual(4);
    expect(full.hens).toBeLessThanOrEqual(5);
    ANIMALS.forEach((animal, index) => {
      const threshold = (index + 1) * ANIMAL_STEP;
      expect(spawnCounts(threshold - 1, seed)[animal]).toBe(0);
      const counts = spawnCounts(threshold, seed);
      expect(Object.keys(counts).filter((key) => counts[key as typeof animal] > 0)).toEqual(
        ANIMALS.slice(0, index + 1),
      );
      expect(counts[animal]).toBe(full[animal]);
    });
    expect(spawnCounts(500, seed)).toEqual(full);
  });

  it("weights a plot of four blooms eight times as much as a plot of one", () => {
    const plots = [["a"], ["b", "c", "d", "e"]];
    expect(chooseFlower(plots, () => 0.1)).toBe("a");
    expect(chooseFlower(plots, () => 0.13)).toBe("b");
    expect(chooseFlower([], () => 0.5)).toBeUndefined();
  });
});

describe("garden habitat placement", () => {
  const pond = { x: 2, z: -3, a: 3.4, b: 2.6 };
  it("recreates the same pad positions and keeps fish inside the irregular bank", () => {
    const pads = lilyPads(pond, 0, 0);
    expect(pads).toHaveLength(5);
    expect(lilyPads(pond, 0, 0)).toEqual(pads);
    expect(lilyPads(pond, 0, 1)).not.toEqual(pads);
    for (const [x, y, z] of pads) {
      expect(y).toBe(0.1);
      expect(Math.hypot((x - pond.x) / pond.a, (z - pond.z) / pond.b)).toBeLessThan(0.64);
    }
    for (let a = 0; a < 2 * Math.PI; a += 0.04) {
      const [x, z] = koiCurve(pond, a, 0.13);
      expect(Math.hypot((x - pond.x) / pond.a, (z - pond.z) / pond.b)).toBeLessThan(0.66);
    }
  });

  it("keeps the hen's route and her trailing chicks on paths", async () => {
    vi.stubGlobal("window", {});
    const { NavGrid } = await import("../critters").finally(() => vi.unstubAllGlobals());
    const nav = new NavGrid(4, 0.5);
    nav.each((x: number, z: number) => (Math.abs(x) < 0.51 || Math.abs(z) < 0.51 ? 2 : 1));
    nav.disc(2, 2, 1);
    expect(nav.route(3, 3, 3, 0, [0, 1, 1], 2)).toBeNull();
    const route = nav.route(3, 0, 0, 3, [0, 1, 1], 2) as [number, number][];
    expect(route.length).toBeGreaterThan(2);
    const trail: Trail = [];
    for (const point of route) extendTrail(trail, point);
    const length = trail.at(-1)!.distance;
    for (let s = 0; s < length; s += 0.025) {
      const { x, z } = followTrail(trail, s);
      expect(nav.at(x, z)).toBe(2);
    }
  });
});
