import * as THREE from "three";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { islandAngle, liftOffset, localToWorld, worldToLocal } from "./island-transform";
import { emptyLights, moveLights } from "./light-layout";

const tilt = 8 * Math.PI / 180;
let Garden: typeof import("./world").Garden;
beforeAll(async () => {
  vi.stubGlobal("window", {});
  ({ Garden } = await import("./world"));
});

function island(tid: string, ox: number, oz: number, angle: number) {
  return {
    tid, ox, oz, angle, half: 20, oy: 0,
    lift: { position: { y: 0 } },
    world: (x: number, z: number) => localToWorld(x, z, ox, oz, angle),
    local: (x: number, z: number) => worldToLocal(x, z, ox, oz, angle),
  };
}

describe("satellite island coordinates", () => {
  it("keeps main straight and gives each satellite a stable bounded tilt", () => {
    expect(islandAngle("main")).toBe(0);
    for (const tid of ["blue", "green", "red", "snow"]) {
      expect(islandAngle(tid)).toBe(islandAngle(tid));
      expect(Math.abs(islandAngle(tid))).toBeLessThanOrEqual(tilt);
    }
    expect(new Set(["blue", "green", "red", "snow"].map(islandAngle)).size).toBe(4);
  });

  it("matches a Three.js lift rotating around the island centre", () => {
    const ox = 52, oz = -31, [tx, tz] = liftOffset(ox, oz, tilt);
    const lift = new THREE.Group();
    lift.position.set(tx, 7, tz);
    lift.rotation.y = tilt;
    const point = new THREE.Object3D();
    point.position.set(ox + 17, 2, oz + 13);
    lift.add(point);
    const actual = point.getWorldPosition(new THREE.Vector3());
    const [x, z] = localToWorld(point.position.x, point.position.z, ox, oz, tilt);
    expect(actual.x).toBeCloseTo(x);
    expect(actual.y).toBeCloseTo(9);
    expect(actual.z).toBeCloseTo(z);
    const [lx, lz] = worldToLocal(x, z, ox, oz, tilt);
    expect(lx).toBeCloseTo(point.position.x);
    expect(lz).toBeCloseTo(point.position.z);
  });

  it("picks the rotated lawn and plot on the intended island", () => {
    const main = island("main", 0, 0, 0);
    const satellite = island("blue", 65, 0, tilt);
    const garden = Object.create(Garden.prototype);
    garden.islands = new Map([[main.tid, main], [satellite.tid, satellite]]);
    garden.plots = new Map([["plot-blue", { tid: "blue", pid: "plot-blue", group: { position: { x: 82, z: 13 } } }]]);
    const [x, z] = satellite.world(82, 13);
    const view = { ground: () => ({ x, z }) };
    expect(garden.islandAt(x, z)?.tid).toBe("blue");
    expect(garden.islandUnder({ x, z })?.isl.tid).toBe("blue");
    expect(garden.pickPlot(view, 0, 0)).toBe("plot-blue");
    const [edgeX, edgeZ] = satellite.world(84, 19);
    expect(edgeX).toBeGreaterThan(85);
    expect(garden.islandAt(edgeX, edgeZ)?.tid).toBe("blue");
    expect(garden.pickPlot({ ground: () => ({ x: 76.2, z: 13 }) }, 0, 0)).toBeNull();
  });

  it("moves light positions and their ground orientation together", () => {
    const local = emptyLights(), world = emptyLights();
    local.posts.push([12, 4]);
    local.reflections.push([12, 0, 4, 3, 1, 0.5, 0.2]);
    moveLights(world, local, 65, 0, 3, tilt);
    const [x, z] = localToWorld(77, 4, 65, 0, tilt);
    expect(world.posts[0]?.[0]).toBeCloseTo(x);
    expect(world.posts[0]?.[1]).toBeCloseTo(z);
    expect(world.reflections[0]?.[0]).toBeCloseTo(x);
    expect(world.reflections[0]?.[1]).toBeCloseTo(3);
    expect(world.reflections[0]?.[6]).toBeCloseTo(0.2 - tilt);
  });
});
