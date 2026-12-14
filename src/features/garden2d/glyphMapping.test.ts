import { describe, expect, it } from "vitest";
import type { Flower } from "../../lib/ai/flower";
import { mapFlowerGlyph } from "./glyphMapping";

const flower: Flower = {
  species: "daisy",
  petals: 4,
  petalShape: "round",
  colors: ["#f2c14e", "#d9623b", "#4f6a33"],
  center: "ring",
  height: 1,
  seed: 45,
};

describe("mapFlowerGlyph", () => {
  it("maps the petal count, angles, colors, and center", () => {
    const glyph = mapFlowerGlyph(flower);
    expect(glyph.petals).toEqual([
      { angle: 45, color: "#f2c14e" },
      { angle: 135, color: "#d9623b" },
      { angle: 225, color: "#f2c14e" },
      { angle: 315, color: "#d9623b" },
    ]);
    expect(glyph.center).toBe("ring");
    expect(glyph.centerColor).toBe("#4f6a33");
  });

  it("uses species and petal shape to vary the geometry", () => {
    const daisy = mapFlowerGlyph(flower);
    const sunflower = mapFlowerGlyph({
      ...flower,
      species: "sunflower",
      petalShape: "pointed",
    });
    expect(sunflower.petalPath).not.toBe(daisy.petalPath);
    expect(sunflower.scaleY).not.toBe(daisy.scaleY);
    expect(sunflower.centerRadius).toBeGreaterThan(daisy.centerRadius);
  });

  it("renders a repeatable fallback for older or malformed JSON", () => {
    expect(mapFlowerGlyph(null)).toEqual(
      mapFlowerGlyph({ species: "unknown" }),
    );
    expect(mapFlowerGlyph(null).petals.length).toBeGreaterThan(0);
  });
});
