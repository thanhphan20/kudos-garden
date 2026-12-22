import { Group, InstancedMesh, Matrix4, Raycaster, Vector3 } from "three";
import { afterAll, describe, expect, it, vi } from "vitest";
import { RIM } from "../layout";
import { dryRiver, planRiver, WATER_Y } from "../river";
import { THEMES } from "../themes";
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
  }, 60_000);

  it.each(Object.keys(THEMES))("builds the %s rim with a dry channel and a wet river", (theme) => {
    const river = planRiver(1, 2);
    for (const plan of [dryRiver(river), river]) {
      const rim = buildRim("t", river.half, 9.5, theme, [], plan, null, null);
      expect(rim.group.children.length).toBeGreaterThan(0);
      rim.dispose();
    }
  }, 60_000);

  it.each(Object.keys(THEMES))("animates %s wildlife and reveals small animals up close", theme => {
    const river = planRiver(1, 2);
    const plan = theme === "lake" || theme === "farm" ? river : dryRiver(river);
    const rim = buildRim("team", river.half, 9.5, theme, [], plan, null, null);
    try {
      const wildlife = rim.group.getObjectByName("large wildlife")!;
      const detail = rim.group.getObjectByName("small wildlife")!;
      const meshes = wildlife.children as InstancedMesh[];
      const matrices = () => meshes.map(mesh => {
        const matrix = new Matrix4();
        mesh.getMatrixAt(0, matrix);
        return matrix;
      });
      expect(rim.wildlifeFocus).toBeDefined();
      const [first, ...otherAnchors] = rim.wildlifeAnchors;
      expect(otherAnchors.some(anchor => anchor.distanceTo(first!) >= 16)).toBe(true);
      expect(meshes.some(mesh => mesh.count > 0)).toBe(true);
      expect(detail.children.length).toBeGreaterThan(0);
      const before = matrices();
      rim.update(0, 16);
      expect(detail.visible).toBe(true);
      expect(matrices().every((matrix, i) => matrix.equals(before[i]!))).toBe(true);
      rim.update(0.5, 4);
      expect(detail.visible).toBe(false);
      expect(matrices().some((matrix, i) => !matrix.equals(before[i]!))).toBe(true);
      rim.group.visible = false;
      rim.update(0.5, 16);
      expect(detail.visible).toBe(false);
    } finally {
      rim.dispose();
    }
  }, 60_000);

  it("keeps the zen wildlife pond above the sloped rim turf", () => {
    const river = dryRiver(planRiver(1, 2));
    const rim = buildRim("team", river.half, 9.5, "zen", [], river, null, null);
    try {
      const { x, z } = rim.wildlifeFocus!;
      const ray = new Raycaster(new Vector3(x, 10, z), new Vector3(0, -1, 0));
      expect(ray.intersectObject(rim.group.children[0]!, true)[0]?.point.y).toBeGreaterThan(0.15);
    } finally {
      rim.dispose();
    }
  });

  it.each(["farm", "orchard", "snow"])("covers visible ground as the %s animals roam", theme => {
    const river = planRiver(1, 2);
    const rim = buildRim("team", river.half, 9.5, theme, [], theme === "farm" ? river : dryRiver(river), null, null);
    try {
      const meshes = rim.group.getObjectByName("large wildlife")!.children as InstancedMesh[];
      const matrix = new Matrix4();
      const positions = () => meshes.map(mesh => {
        mesh.getMatrixAt(0, matrix);
        return new Vector3().setFromMatrixPosition(matrix);
      });
      const start = positions();
      const travel = Array.from({ length: 6 }, () => {
        rim.update(2, 4);
        return positions().map((point, i) => Math.hypot(point.x - start[i]!.x, point.z - start[i]!.z));
      });
      expect(Math.max(...travel.flat())).toBeGreaterThan(3);
    } finally {
      rim.dispose();
    }
  }, 60_000);

  it("joins both wet lake mouths to the surrounding ring at water level", () => {
    const river = planRiver(1, 2);
    const rim = buildRim("t", river.half, 9.5, "lake", [], river, null, null);
    try {
      const down = new Vector3(0, -1, 0);
      const surfaceY = (x: number, z: number) => {
        const ray = new Raycaster(new Vector3(x, 10, z), down);
        return ray.intersectObject(rim.group, true)[0]?.point.y;
      };
      for (const { x, z, width } of [river.points[0]!, river.exit]) {
        const across = (fraction: number) => x + Math.sign(x) * RIM * fraction;
        for (const fraction of [0.02, 0.42, 0.64, 0.65, 0.66, 0.98]) {
          expect(surfaceY(across(fraction), z)).toBeCloseTo(WATER_Y);
        }
        expect(surfaceY(across(0.2), z + width + 1)).toBeCloseTo(0);
        expect(surfaceY(across(0.54), z + width + 1)).toBeCloseTo(WATER_Y * (0.54 - 0.42) / (0.65 - 0.42));
        expect(surfaceY(across(0.7), z + width + 1)).toBeCloseTo(WATER_Y);
      }
    } finally {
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
