import { describe, expect, it } from "vitest";
import { blendMoods, MOODS, moodAt, parseMoodChoice } from "./moods";

const at = (hour: number, minute = 0) => new Date(2026, 5, 1, hour, minute);

describe("moodAt", () => {
  it("follows the viewer's local clock, changing on the hour", () => {
    const hours = [0, 4, 5, 9, 10, 16, 17, 19, 20, 23];
    expect(hours.map((hour) => moodAt(at(hour)))).toEqual([
      "night",
      "night",
      "morning",
      "morning",
      "day",
      "day",
      "dusk",
      "dusk",
      "night",
      "night",
    ]);
    expect(moodAt(at(4, 59))).toBe("night");
    expect(moodAt(at(16, 59))).toBe("day");
  });
});

describe("mood presets", () => {
  it("leaves the day look exactly as it was", () => {
    expect(MOODS.day).toMatchObject({
      sun: [-0.45, 0.75, 0.48],
      tint: [1, 1, 1],
      ambient: 1,
      shade: [0.7, 0.71, 0.88],
      shadow: 1,
      paper: [1, 1, 1],
      glow: 0,
      night: 0,
    });
  });
});

describe("blendMoods", () => {
  const { day, night } = MOODS;

  it("starts at one mood and ends at the other", () => {
    expect(blendMoods(day, night, 0)).toEqual(day);
    expect(blendMoods(day, night, 1)).toEqual(night);
  });

  it("turns the sun only while the shading is faded out", () => {
    const before = blendMoods(day, night, 0.49);
    const half = blendMoods(day, night, 0.5);
    expect(before.sun).toEqual(day.sun);
    expect(half.sun).toEqual(night.sun);
    expect(half.shadow).toBe(0);
    expect(before.shadow).toBeLessThan(0.05);
    expect(half.paper[0]).toBeCloseTo((day.paper[0] + night.paper[0]) / 2);
  });
});

describe("parseMoodChoice", () => {
  it("accepts a stored mood and treats anything else as auto", () => {
    expect(parseMoodChoice("dusk")).toBe("dusk");
    expect(parseMoodChoice(null)).toBe("auto");
    expect(parseMoodChoice("toString")).toBe("auto");
  });
});
