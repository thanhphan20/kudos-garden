import * as THREE from "three";
import { beforeAll, describe, expect, it, vi } from "vitest";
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
