import * as THREE from "three";
import { beforeAll, describe, expect, it, vi } from "vitest";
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
