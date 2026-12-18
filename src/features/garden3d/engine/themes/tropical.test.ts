import * as THREE from "three";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { islandHalf } from "../../layout";

/* eslint-disable @typescript-eslint/no-explicit-any */
let build: any;
beforeAll(async () => {
  vi.stubGlobal("window", {});
  build = (await import("./tropical")).buildTropicalLandmark;
  vi.unstubAllGlobals();
});

describe("tropical landmark", () => {
  for (const seed of ["main", "isle-2", "x"])
    for (const wild of [3, 4, 5, 6])
      it(`builds for ${seed} wild ${wild}`, () => {
        const L = build(seed, wild);
        let draws = 0;
        L.group.traverse((o: THREE.Object3D) => { if ((o as THREE.Mesh).isMesh) draws++; });
        expect(draws).toBeGreaterThan(0);
        expect(draws).toBeLessThanOrEqual(10);
        const half = islandHalf(wild - 1);
        for (const [bx, bz, r] of L.blocks) {
          expect(Math.abs(bx) + r).toBeLessThan(half);
          expect(Math.abs(bz) + r).toBeLessThan(half);
        }
        L.update(0.016, 1, false);
        L.update(0.016, 1, true);
        expect(() => L.dispose()).not.toThrow();
      });
});
