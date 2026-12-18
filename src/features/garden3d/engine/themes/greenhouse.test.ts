import * as THREE from "three";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { islandHalf, WILD } from "../../layout";
import { windmillSpot } from "../../placement";
import type { buildGreenhouseLandmark as Build } from "./greenhouse";

let buildGreenhouseLandmark: typeof Build;
beforeAll(async () => {
  vi.stubGlobal("window", {});
  try {
    ({ buildGreenhouseLandmark } = await import("./greenhouse"));
  } finally {
    vi.unstubAllGlobals();
  }
});

describe("greenhouse landmark", () => {
  it.each(["main", "glasshouse", "north-coast"])("fits the island and draw budget for %s", (seed) => {
    for (const wild of [3, 4, 5, 6]) {
      const landmark = buildGreenhouseLandmark(seed, wild);
      const half = islandHalf(wild - WILD);
      const spot = windmillSpot(seed, wild);
      let draws = 0;
      landmark.group.traverse((object) => {
        if (object instanceof THREE.Mesh) draws += Array.isArray(object.material) ? object.geometry.groups.length : 1;
      });
      expect(draws).toBeGreaterThan(0);
      expect(draws).toBeLessThanOrEqual(10);
      for (const [x, z, r] of landmark.blocks) {
        expect(Math.hypot(x - spot.x, z - spot.z) + r).toBeLessThanOrEqual(3);
        expect(Math.max(Math.abs(x), Math.abs(z)) + r).toBeLessThan(half);
      }
      const parent = new THREE.Group().add(landmark.group);
      expect(() => landmark.dispose()).not.toThrow();
      expect(parent.children).toHaveLength(0);
    }
  });

  it("keeps the motes still in calm mode", () => {
    const landmark = buildGreenhouseLandmark("calm", 3);
    try {
      const motes = landmark.group.getObjectByName("Motes") as THREE.InstancedMesh;
      const before = Array.from(motes.instanceMatrix.array);
      landmark.update(0.5, 0.5, true);
      expect(Array.from(motes.instanceMatrix.array)).toEqual(before);
      landmark.update(0.5, 1, false);
      expect(Array.from(motes.instanceMatrix.array)).not.toEqual(before);
    } finally {
      landmark.dispose();
    }
  });
});
