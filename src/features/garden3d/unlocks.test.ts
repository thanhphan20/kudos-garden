import { describe, expect, it } from "vitest";
import { plotMilestones, unlockedAnimals, unlockedDecor } from "./unlocks";

describe("unlocks", () => {
  it("adds one animal per 20 flowers, capped at the list", () => {
    expect(unlockedAnimals(0)).toEqual([]);
    expect(unlockedAnimals(19)).toEqual([]);
    expect(unlockedAnimals(20)).toEqual(["bees"]);
    expect(unlockedAnimals(90)).toEqual(["bees", "birds", "frogs", "koi"]);
    expect(unlockedAnimals(10_000)).toHaveLength(9);
  });

  it("unlocks the owls at 160 flowers and the eagle at 180", () => {
    expect(unlockedAnimals(159)).not.toContain("owls");
    expect(unlockedAnimals(160).at(-1)).toBe("owls");
    expect(unlockedAnimals(179)).not.toContain("eagle");
    expect(unlockedAnimals(180).at(-1)).toBe("eagle");
  });

  it("unlocks garden decor by total flowers", () => {
    expect(unlockedDecor(0)).toEqual(["tools"]);
    expect(unlockedDecor(90)).toEqual(["tools", "lanterns", "windmill"]);
    expect(unlockedDecor(99)).not.toContain("watermill");
    expect(unlockedDecor(100)).toContain("watermill");
  });

  it("levels up a plot at 10, 25 and 50 flowers", () => {
    expect(plotMilestones(9)).toEqual([]);
    expect(plotMilestones(12)).toEqual(["scarecrow"]);
    expect(plotMilestones(50)).toEqual(["scarecrow", "roseArch", "greenhouse"]);
  });
});
