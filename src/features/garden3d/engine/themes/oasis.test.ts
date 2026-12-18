import * as THREE from "three";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { islandHalf, WILD } from "../../layout";
import { windmillSpot } from "../../placement";
import type { buildOasisLandmark as BuildOasisLandmark } from "./oasis";

let buildOasisLandmark: typeof BuildOasisLandmark;
beforeAll(async () => {
  vi.stubGlobal("window", {});
  try {
    ({ buildOasisLandmark } = await import("./oasis"));
  } finally {
    vi.unstubAllGlobals();
  }
});

describe("oasis landmark", () => {
  it.each(["main", "date-palms", "spring"])(
    "fits the clearing and draw budget for %s",
    (seed) => {
      for (const wild of [3, 4, 5, 6]) {
        const landmark = buildOasisLandmark(seed, wild);
        const parent = new THREE.Group().add(landmark.group);
        try {
          const { x, z } = windmillSpot(seed, wild);
          const half = islandHalf(wild - WILD);
          expect(landmark.group.position.toArray()).toEqual([x, 0, z]);
          let draws = 0;
          landmark.group.traverse((object) => {
            if (object instanceof THREE.Mesh) {
              draws += Array.isArray(object.material)
                ? object.geometry.groups.length
                : 1;
              object.geometry.computeBoundingSphere();
              expect(
                Number.isFinite(object.geometry.boundingSphere?.radius),
              ).toBe(true);
            }
          });
          expect(draws).toBeGreaterThan(0);
          expect(draws).toBeLessThanOrEqual(10);
          expect(landmark.blocks).toHaveLength(4);
          for (const [bx, bz, radius] of landmark.blocks) {
            expect(Math.hypot(bx - x, bz - z) + radius).toBeLessThanOrEqual(3);
            expect(Math.max(Math.abs(bx), Math.abs(bz)) + radius).toBeLessThan(
              half,
            );
          }
        } finally {
          expect(() => landmark.dispose()).not.toThrow();
        }
        expect(parent.children).toHaveLength(0);
      }
    },
  );

  it("pauses both the palms and spring ripples during calm mode", () => {
    const landmark = buildOasisLandmark("breeze", 3);
    const reference = buildOasisLandmark("breeze", 3);
    const transforms = ({ group }: ReturnType<typeof buildOasisLandmark>) => {
      group.updateMatrixWorld(true);
      return group.children.map(({ matrixWorld }) => matrixWorld.toArray());
    };
    try {
      const initial = transforms(landmark);
      landmark.update(0.3, 0.3, true);
      expect(transforms(landmark)).toEqual(initial);
      landmark.update(0.2, 0.5, false);
      const moved = transforms(landmark);
      expect(
        moved.filter((transform, i) =>
          transform.some((v, j) => v !== initial[i]![j]),
        ),
      ).toHaveLength(3);
      landmark.update(1, 1.5, true);
      expect(transforms(landmark)).toEqual(moved);
      landmark.update(0.2, 1.7, false);
      reference.update(0.4, 0.4, false);
      expect(transforms(landmark)).toEqual(transforms(reference));
    } finally {
      landmark.dispose();
      reference.dispose();
    }
  });
});
