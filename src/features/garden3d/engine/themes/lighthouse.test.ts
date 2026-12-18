import * as THREE from "three";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { islandHalf, WILD } from "../../layout";
import { countrysideReserved, windmillSpot } from "../../placement";
import { U } from "../shared";
import type { buildLighthouseLandmark as BuildLighthouseLandmark } from "./lighthouse";

let buildLighthouseLandmark: typeof BuildLighthouseLandmark;
beforeAll(async () => {
  vi.stubGlobal("window", {});
  try {
    const { LANDMARKS } = await import("./index");
    buildLighthouseLandmark = LANDMARKS.lighthouse as typeof BuildLighthouseLandmark;
  } finally {
    vi.unstubAllGlobals();
  }
});

describe("lighthouse landmark", () => {
  it.each(["main", "salt-marsh", "west-coast"])("fits the island and draw budget for %s", (seed) => {
    for (const wild of [3, 4, 5, 6]) {
      const landmark = buildLighthouseLandmark(seed, wild);
      const parent = new THREE.Group().add(landmark.group);
      try {
        let draws = 0;
        landmark.group.traverse((object: THREE.Object3D) => {
          if (object instanceof THREE.Mesh) {
            draws += Array.isArray(object.material) ? object.geometry.groups.length : 1;
          }
        });
        expect(draws).toBe(9);
        const half = islandHalf(wild - WILD);
        const spot = windmillSpot(seed, wild);
        const otherReservations = countrysideReserved(seed, wild).filter((c) => c.x !== spot.x || c.z !== spot.z);
        expect(landmark.blocks[0].slice(0, 2)).toEqual([spot.x, spot.z]);
        for (const [x, z, r] of landmark.blocks) {
          expect(Math.max(Math.abs(x), Math.abs(z)) + r).toBeLessThan(half);
          expect(Math.hypot(x - spot.x, z - spot.z) + r).toBeLessThanOrEqual(3);
          for (const c of otherReservations) expect(Math.hypot(x - c.x, z - c.z)).toBeGreaterThan(c.r + r);
        }
      } finally {
        expect(() => landmark.dispose()).not.toThrow();
      }
      expect(parent.children).toHaveLength(0);
    }
  });

  it("sweeps only at night and freezes the beam and gulls in calm mode", () => {
    const landmark = buildLighthouseLandmark("night-harbor", 3);
    const beam = landmark.group.getObjectByName("Lighthouse beam")!;
    const gulls = landmark.group.getObjectsByProperty("name", "Seagull") as THREE.Object3D[];
    const poses = () => gulls.map(({ position, rotation }) => [...position.toArray(), ...rotation.toArray()]);
    const previousNight = U.uNight.value;
    try {
      expect(gulls).toHaveLength(3);
      const initialAngle = beam.rotation.y;
      const initialPoses = poses();
      U.uNight.value = 0;
      landmark.update(1, 1, false);
      expect(beam.visible).toBe(false);
      expect(beam.rotation.y).toBe(initialAngle);
      expect(poses()).not.toEqual(initialPoses);

      U.uNight.value = 1;
      const calmPoses = poses();
      landmark.update(2, 3, true);
      expect(beam.visible).toBe(true);
      expect(beam.rotation.y).toBe(initialAngle);
      expect(poses()).toEqual(calmPoses);
      landmark.update(1, 4, false);
      expect(beam.rotation.y).toBeGreaterThan(initialAngle);
      expect(poses()).not.toEqual(calmPoses);

      U.uNight.value = 0;
      landmark.update(1, 5, true);
      expect(beam.visible).toBe(false);
    } finally {
      U.uNight.value = previousNight;
      landmark.dispose();
    }
  });
});
