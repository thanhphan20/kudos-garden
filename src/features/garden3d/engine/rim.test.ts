import { Group, Raycaster, Vector3 } from "three";
import { afterAll, describe, expect, it, vi } from "vitest";
import { RIM } from "../layout";
import { dryRiver, planRiver, WATER_Y } from "../river";
import { buildRim } from "./rim";
import { riverToRim } from "./river-island";

vi.hoisted(() => vi.stubGlobal("window", {}));
afterAll(() => vi.unstubAllGlobals());

describe("buildRim", () => {
  it.each(["snow", "tropical", "oasis", "farm"])("builds and disposes the %s rim", (theme) => {
    const rim = buildRim("t", 34.5, 9.5, theme, [], planRiver(1, 2), null, null);
    const parent = new Group().add(rim.group);

    expect(rim.group.children.length).toBeGreaterThan(0);
    expect(rim.group.children.some((sheet) => sheet.children.length > 0)).toBe(true);
    expect(() => rim.dispose()).not.toThrow();
    expect(parent.children).toHaveLength(0);
  });

  it("builds with a dry channel or a wet river", () => {
    const river = planRiver(1, 2);
    for (const plan of [dryRiver(river), { ...river, dry: false }]) {
      const rim = buildRim("t", 34.5, 9.5, "farm", [], plan, null, null);
      expect(rim.group.children.length).toBeGreaterThan(0);
      rim.dispose();
    }
  });

  it("keeps water exposed from both mouths to the outer coast and moves the falls there", () => {
    const river = planRiver(1, 2);
    const outer = riverToRim(river);
    expect(outer.exit.x).toBe(river.half + RIM);
    expect(outer.points[0]!.x).toBe(-outer.exit.x);
    expect(river.exit.x).toBe(river.half);

    const rim = buildRim("t", river.half, 9.5, "farm", [], river, null, null);
    try {
      const down = new Vector3(0, -1, 0);
      for (const { x, z } of [river.points[0]!, river.exit]) {
        for (const distance of [0.5, RIM / 2, RIM - 0.1]) {
          const ray = new Raycaster(new Vector3(x + Math.sign(x) * distance, 10, z), down);
          const [surface] = ray.intersectObject(rim.group, true);
          expect(surface?.point.y).toBeCloseTo(WATER_Y);
        }
      }
    } finally {
      rim.dispose();
    }
  });
});
