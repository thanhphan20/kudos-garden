import { afterAll, describe, expect, it, vi } from "vitest";
import { dryRiver, planRiver } from "../river";
import { coastOf, planHangingRoots, planUndersideFalls, riverMotion } from "./river-island";

vi.hoisted(() => vi.stubGlobal("window", {}));
afterAll(() => vi.unstubAllGlobals());

const coast = (half: number): [number, number][] => Array.from({ length: 36 }, (_, i) => {
  const angle = i * Math.PI * 2 / 36;
  return [Math.cos(angle) * half, Math.sin(angle) * half];
});

describe("island underside", () => {
  const wet = planRiver(1);
  const dry = dryRiver(wet);

  it("plans hanging roots deterministically per island and varies their density by theme", () => {
    const outline = coast(wet.half);
    const a = planHangingRoots(outline, dry, "team-a", "fairy");
    expect(a).toEqual(planHangingRoots(outline, dry, "team-a", "fairy"));
    expect(a).not.toEqual(planHangingRoots(outline, dry, "team-b", "fairy"));
    expect(a.length).toBeGreaterThan(planHangingRoots(outline, dry, "team-a", "snow").length);
    expect(a.some(root => root.vine)).toBe(true);
    expect(a.every(root => root.path.at(-1)![1] < root.path[0]![1] - 2)).toBe(true);
  });

  it("keeps roots clear of the river exit and only adds side falls to wet islands", () => {
    const outline = coast(wet.half);
    const roots = planHangingRoots(outline, wet, "team-a", "lake");
    expect(roots.every(({ path }) => {
      const [x, , z] = path[0]!;
      return Math.abs(x - wet.exit.x) >= 1.8 || Math.abs(z - wet.exit.z) >= wet.exit.width + 1.7;
    })).toBe(true);
    expect(planUndersideFalls(dry, "team-a")).toEqual([]);
    const falls = planUndersideFalls(wet, "team-a");
    expect(falls).toEqual(planUndersideFalls(wet, "team-a"));
    expect(falls).not.toEqual(planUndersideFalls(wet, "team-b"));
    expect(falls.map(fall => Math.sign(fall.offset))).toEqual([-1, 1]);
    expect(falls.every(fall => Math.abs(fall.offset) > wet.exit.width)).toBe(true);
  });

  it("places the new falls inside the existing motion group", () => {
    const banks = { foam: [], rocks: [] };
    const still = riverMotion(dry, banks, "team-a");
    const moving = riverMotion(wet, banks, "team-a");
    expect(still.group.children).toHaveLength(0);
    expect(moving.group.children.filter(child => child.renderOrder === 16)).toHaveLength(3);
    moving.group.traverse(child => {
      if (child instanceof Object && "geometry" in child) (child as { geometry: { dispose: () => void } }).geometry.dispose();
      if (child instanceof Object && "material" in child) (child as { material: { dispose: () => void } }).material.dispose();
    });
  });
});

describe("coastOf", () => {
  it("is a 36-point rounded square inside the half-width", () => {
    const c = coastOf(34.5, 9.5);
    expect(c).toHaveLength(36);
    for (const [x, z] of c) expect(Math.max(Math.abs(x), Math.abs(z))).toBeLessThanOrEqual(35);
    expect(coastOf(34.5, 9.5)).toEqual(c);
  });
});
