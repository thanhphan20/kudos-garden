import { beforeAll, describe, expect, it, vi } from "vitest";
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
