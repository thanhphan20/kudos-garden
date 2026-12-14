import { describe, expect, it } from "vitest";

import { FlowerSchema, randomFlower, type FlowerKind } from "./flower";

const kinds: FlowerKind[] = ["thanks", "kudos", "shout"];

describe("randomFlower", () => {
  it("returns identical flowers for identical inputs", () => {
    for (const kind of kinds) {
      expect(randomFlower({ seed: 48213, kind })).toEqual(
        randomFlower({ seed: 48213, kind }),
      );
    }
  });

  it("generates schema-valid flowers for 1000 seeds of each kind", () => {
    for (const kind of kinds) {
      for (let seed = 0; seed < 1000; seed += 1) {
        expect(
          FlowerSchema.safeParse(randomFlower({ seed, kind })).success,
        ).toBe(true);
      }
    }
  });

  it("uses only sunflower or beanstalk for shouts", () => {
    for (let seed = 0; seed < 1000; seed += 1) {
      expect(["sunflower", "beanstalk"]).toContain(
        randomFlower({ seed, kind: "shout" }).species,
      );
    }
  });

  it("makes kudos flowers tall and striking", () => {
    for (let seed = 0; seed < 1000; seed += 1) {
      const flower = randomFlower({ seed, kind: "kudos" });
      expect(flower.height).toBeGreaterThanOrEqual(0.9);
      expect(flower.petals).toBeGreaterThanOrEqual(10);
    }
  });

  it("takes flower colors from the supplied palette", () => {
    const palette = ["#123456", "#abcdef", "#fedcba"];
    for (let seed = 0; seed < 1000; seed += 1) {
      const flower = randomFlower({ seed, kind: "thanks", palette });
      expect(flower.colors.length).toBeGreaterThanOrEqual(1);
      expect(flower.colors.length).toBeLessThanOrEqual(3);
      expect(flower.colors.every((color) => palette.includes(color))).toBe(
        true,
      );
    }
  });
});
