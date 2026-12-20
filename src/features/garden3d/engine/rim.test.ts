import { Group } from "three";
import { afterAll, describe, expect, it, vi } from "vitest";
import { dryRiver, planRiver } from "../river";
import { buildRim } from "./rim";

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
});
