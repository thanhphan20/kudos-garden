import * as THREE from "three";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { THEME_IDS } from "../../themes";
import { islandHalf, WILD } from "../../layout";
import type { LANDMARKS as Landmarks } from "./index";

// The plan's Task 8 contract, checked once for every landmark in the registry.
let LANDMARKS: typeof Landmarks;
beforeAll(async () => {
  vi.stubGlobal("window", {});
  try {
    ({ LANDMARKS } = await import("./index"));
  } finally {
    vi.unstubAllGlobals();
  }
});

const draws = (group: THREE.Object3D) => {
  let n = 0;
  group.traverse((o) => {
    if (o instanceof THREE.Mesh) n += Array.isArray(o.material) ? o.geometry.groups.length : 1;
  });
  return n;
};

describe("island landmarks", () => {
  it("every landmark belongs to a theme", () => {
    for (const id of Object.keys(LANDMARKS)) expect(THEME_IDS).toContain(id);
  });

  it("each fits its island, stays within 10 draw calls, moves and disposes", () => {
    for (const [id, build] of Object.entries(LANDMARKS))
      for (const seed of ["main", "isle-2", "north-coast"])
        for (const wild of [3, 4, 5, 6]) {
          const landmark = build(seed, wild);
          const n = draws(landmark.group);
          expect(n, `${id} ${seed} ${wild}`).toBeGreaterThan(0);
          expect(n, `${id} ${seed} ${wild}`).toBeLessThanOrEqual(10);
          const half = islandHalf(wild - WILD);
          for (const [x, z, r] of landmark.blocks) expect(Math.max(Math.abs(x!), Math.abs(z!)) + r!).toBeLessThan(half);
          expect(() => {
            landmark.update(0.1, 0, true);
            landmark.update(0.1, 1, false);
            landmark.dispose();
          }, id).not.toThrow();
        }
  });
});
