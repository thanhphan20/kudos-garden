import * as THREE from "three";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { islandHalf, WILD } from "../../layout";
import { windmillSpot } from "../../placement";
import type { buildSnowLandmark as BuildSnowLandmark } from "./snow";

let buildSnowLandmark: typeof BuildSnowLandmark;
beforeAll(async () => {
  vi.stubGlobal("window", {});
  try {
    ({ buildSnowLandmark } = await import("./snow"));
  } finally {
    vi.unstubAllGlobals();
  }
});

describe("snow landmark", () => {
  it.each(["main", "winter-orchard", "north-coast"])("fits the island and draw budget for %s", (seed) => {
    for (const wild of [3, 4, 5, 6]) {
      const landmark = buildSnowLandmark(seed, wild);
      const half = islandHalf(wild - WILD);
      const spot = windmillSpot(seed, wild);
      let draws = 0;
      landmark.group.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          draws += Array.isArray(object.material) ? object.geometry.groups.length : 1;
        }
      });
      expect(draws).toBeGreaterThan(0);
      expect(draws).toBeLessThanOrEqual(10);
      expect(landmark.blocks).toHaveLength(5);
      for (const [x, z, r] of landmark.blocks) {
        expect(Math.hypot(x - spot.x, z - spot.z) + r).toBeLessThanOrEqual(3);
        expect(Math.max(Math.abs(x), Math.abs(z)) + r).toBeLessThan(half);
      }

      const parent = new THREE.Group().add(landmark.group);
      expect(() => landmark.dispose()).not.toThrow();
      expect(parent.children).toHaveLength(0);
    }
  });

  it("keeps seeded flakes still in calm mode and resumes from the paused position", () => {
    const landmark = buildSnowLandmark("snowfall", 3);
    const reference = buildSnowLandmark("snowfall", 3);
    const matrices = ({ group }: ReturnType<typeof buildSnowLandmark>) => {
      const flakes = group.getObjectByName("Snowfall");
      expect(flakes).toBeInstanceOf(THREE.InstancedMesh);
      return Array.from((flakes as THREE.InstancedMesh).instanceMatrix.array);
    };
    try {
      const initial = matrices(landmark);
      expect(matrices(reference)).toEqual(initial);

      landmark.update(0.2, 0.2, true);
      expect(matrices(landmark)).toEqual(initial);
      landmark.update(0.2, 0.4, false);
      const moved = matrices(landmark);
      expect(moved).not.toEqual(initial);

      landmark.update(0.8, 1.2, true);
      expect(matrices(landmark)).toEqual(moved);
      landmark.update(0.2, 1.4, false);
      reference.update(0.4, 0.4, false);
      expect(matrices(landmark)).toEqual(matrices(reference));
    } finally {
      landmark.dispose();
      reference.dispose();
    }
  });
});
