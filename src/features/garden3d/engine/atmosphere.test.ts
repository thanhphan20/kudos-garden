import { describe, expect, it } from "vitest";
import { buildAtmosphere, planAtmosphere } from "./atmosphere";

describe("theme atmosphere", () => {
  it("places a fixed, bounded particle field per island", () => {
    for (const theme of ["snow", "fairy", "zen", "lighthouse"]) {
      const first = planAtmosphere("island-a", 31, theme);
      expect(first.length).toBeGreaterThan(10);
      expect(planAtmosphere("island-a", 31, theme)).toEqual(first);
      expect(planAtmosphere("island-b", 31, theme)).not.toEqual(first);
      expect(first.every(p => Math.hypot(p.x, p.z) <= 31 * 0.88 + 1e-6 && p.y > 0)).toBe(true);
    }
    expect(planAtmosphere("island-a", 31, "farm")).toEqual([]);
  });

  it("uses one instanced draw, freezes on pause or cull, and frees resources", () => {
    const weather = buildAtmosphere("island-a", 31, "snow");
    expect(weather).not.toBeNull();
    if (!weather) return;
    expect(weather.group.children).toEqual([weather.mesh]);
    const initial = Array.from(weather.mesh.instanceMatrix.array);
    weather.update(1, true);
    expect(Array.from(weather.mesh.instanceMatrix.array)).toEqual(initial);
    weather.group.visible = false;
    weather.update(1, false);
    expect(Array.from(weather.mesh.instanceMatrix.array)).toEqual(initial);
    weather.group.visible = true;
    weather.update(1, false);
    expect(Array.from(weather.mesh.instanceMatrix.array)).not.toEqual(initial);
    weather.dispose();
    expect(weather.group.parent).toBeNull();
  });
});
