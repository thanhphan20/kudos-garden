import * as THREE from "three";
import { beforeAll, describe, expect, it, vi } from "vitest";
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
