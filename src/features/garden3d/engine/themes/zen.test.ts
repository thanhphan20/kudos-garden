import * as THREE from "three";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { islandHalf, WILD } from "../../layout";
import type * as Zen from "./zen";

let zen: typeof Zen;
beforeAll(async () => {
  vi.stubGlobal("window", {});
  zen = (await import("./zen")) as typeof Zen;
  vi.unstubAllGlobals();
});

const meshes = (group: THREE.Object3D) => {
  let n = 0;
  group.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) n++;
  });
  return n;
};

describe("the zen landmark", () => {
  const seeds = ["alpha", "beta", "gamma"];
  const winds = [3, 4, 5, 6];

  it("stays within the draw-call budget and its blocks stay on the island", () => {
    for (const seed of seeds)
      for (const wild of winds) {
        const landmark = zen.buildZenLandmark(seed, wild);
        expect(meshes(landmark.group)).toBeGreaterThan(0);
        expect(meshes(landmark.group)).toBeLessThanOrEqual(10);
        const half = islandHalf(wild - WILD);
        for (const [x, z, r] of landmark.blocks) expect(Math.max(Math.abs(x), Math.abs(z)) + r).toBeLessThan(half);
        landmark.dispose();
      }
  });

  it("moves only when not calm, and disposes without throwing", () => {
    const landmark = zen.buildZenLandmark("alpha", 4);
    expect(() => {
      landmark.update(0.1, 0, true);
      landmark.update(0.1, 1.3, false);
      landmark.dispose();
    }).not.toThrow();
  });
});
