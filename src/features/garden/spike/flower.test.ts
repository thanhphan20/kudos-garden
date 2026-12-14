import { describe, expect, it } from "vitest";
import { buildFlower, type FlowerSpec } from "./flower";
import { buildIsland } from "./island";

const spec: FlowerSpec = {
  species: "daisy",
  petals: 12,
  petalShape: "round",
  colors: ["#f2c14e", "#d9623b"],
  height: 0.8,
  center: "dotted",
  seed: 48213,
};

const positions = (s: FlowerSpec) =>
  buildFlower(s).map((p) => Array.from(p.geometry.getAttribute("position").array));

describe("buildFlower", () => {
  it("is fully determined by the JSON", () => {
    expect(positions(spec)).toEqual(positions(spec));
    expect(positions({ ...spec, seed: 1 })).not.toEqual(positions(spec));
  });

  it("follows petals and center", () => {
    const petalFloats = (s: FlowerSpec) => positions(s)[1].length;
    expect(petalFloats({ ...spec, petals: 6 }) * 2).toBe(petalFloats(spec));
    expect(buildFlower({ ...spec, center: "plain" })).toHaveLength(buildFlower(spec).length - 1);
  });

  it("produces only finite vertices, island included", () => {
    const island = buildIsland();
    const all = [...buildFlower({ ...spec, petalShape: "pointed" }), ...island.parts, island.tufts];
    for (const { geometry } of all) {
      expect(geometry.getAttribute("position").array.every(Number.isFinite)).toBe(true);
      expect(geometry.getAttribute("normal").array.every(Number.isFinite)).toBe(true);
    }
  });
});
