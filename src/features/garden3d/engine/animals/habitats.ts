import * as THREE from "three";
import { rgb } from "../palette";
import { FIELD_HALF, isField } from "../../placement";
import { LOT, PATH_W, lotCentre } from "../plot";
import type { buildModel } from "../../model";
import { lilyPads, type Ground, type Point, type Pond } from "./placement";

export type IslandModel = ReturnType<typeof buildModel>["islands"][number];
export type Scenery = {
  circles: [x: number, z: number, radius: number][];
  ponds: Pond[];
  frogPads?: Point[];
  main: { solidMesh?: THREE.Mesh };
  trees: { solidMesh?: THREE.Mesh };
};
export type Nav = {
  at(x: number, z: number): number;
  deckHeight?(x: number, z: number): number;
  near(x: number, z: number): Ground | null;
  pick(x: number, z: number, min: number, max: number, rng: () => number, want?: number): Ground | null;
  route(ax: number, az: number, bx: number, bz: number, cost: number[], want?: number): Ground[] | null;
};

export function fencePerches(island: IslandModel): Point[] {
  const edge = LOT / 2 - PATH_W / 2 - 0.3;
  const plots: Point[] = island.plots.flatMap((plot) => {
    if (plot.seeds.length < 10 || plot.beds >= 4) return [];
    const [x, z] = lotCentre(plot.a, plot.b);
    return [
      [x + edge, 0.52, z + edge - 1.15],
      [x + edge - 1.15, 0.52, z + edge],
    ];
  });
  // and the near corner posts of the farm's fields
  const farm: Point[] = island.lots.flatMap((lot) => {
    // (the horses' corral stands taller, so no one perches there)
    if (!isField(lot.feature) || lot.feature === "corral") return [];
    const [x, z] = lotCentre(lot.a, lot.b);
    return [
      [x - FIELD_HALF, 0.72, z + FIELD_HALF],
      [x + FIELD_HALF, 0.72, z + FIELD_HALF],
    ];
  });
  return [...plots, ...farm];
}

/** How high an island's mesh is lifted (the island's height and bob); heights here are from its lawn. */
function liftOf(mesh: THREE.Mesh) {
  mesh.updateWorldMatrix(true, false);
  return mesh.matrixWorld.elements[13]!;
}

/** The height of whatever stands highest at (x, z) on an island's mesh. */
export function topOf(mesh: THREE.Mesh | undefined, ox: number, oz: number, x: number, z: number) {
  if (!mesh) return;
  const lift = liftOf(mesh);
  const ray = new THREE.Raycaster(new THREE.Vector3(x + ox, 40 + lift, z + oz), new THREE.Vector3(0, -1, 0));
  const y = ray.intersectObject(mesh, false)[0]?.point.y;
  return y === undefined ? y : y - lift;
}

export function findHabitats(island: IslandModel, scenery: Scenery, nav: Nav) {
  const { ox, oz } = island;
  const ray = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, -1, 0), 0, 10);
  function surface(mesh: THREE.Mesh | undefined, x: number, z: number, color?: string) {
    if (!mesh) return;
    const lift = liftOf(mesh);
    ray.ray.origin.set(x + ox, 9 + lift, z + oz);
    const hits = ray.intersectObject(mesh, false);
    let hit: (typeof hits)[number] | undefined = hits[0];
    if (color) {
      const attribute = mesh.geometry.getAttribute("color");
      const [r, g, b] = rgb(color);
      hit = hits.find(
        ({ face }) =>
          face &&
          Math.abs(attribute.getX(face.a) - r) < 0.001 &&
          Math.abs(attribute.getY(face.a) - g) < 0.001 &&
          Math.abs(attribute.getZ(face.a) - b) < 0.001,
      );
    }
    return hit && hit.point.y - lift;
  }

  const byFront = [...scenery.circles].sort(([ax, az], [bx, bz]) => bx + bz - (ax + az));
  const trees: Point[] = [],
    bushes: { approach: Ground; hide: Ground }[] = [];
  for (const [x, z, r] of byFront) {
    if (trees.length < 8) {
      const y = surface(scenery.trees.solidMesh, x + 0.33, z + 0.33);
      if (y !== undefined && y > 1) trees.push([x + 0.33, y, z + 0.33]);
    }
    if (bushes.length < 12 && r >= 0.6 && r <= 0.77) {
      const y = surface(scenery.main.solidMesh, x, z, "leaf");
      if (y) {
        const hide = nav.near(x - r * 0.85, z - r * 0.85);
        const approach = nav.near(x + r * 1.25, z + r * 1.25);
        if (hide && approach) bushes.push({ approach, hide });
      }
    }
    if (trees.length === 8 && bushes.length === 12) break;
  }

  const rocks = new Set<string>();
  const hives: Point[] = [];
  for (const lot of island.lots) {
    const [x, z] = lotCentre(lot.a, lot.b);
    if (lot.feature === "rocks") rocks.add(`${lot.a},${lot.b}`);
    if (lot.feature === "hives")
      for (let i = 0; i < 3; i++) {
        hives.push([x - 2 + i * 1.3, 1.69 + (i % 2) * 0.45, z - 1.5 + (i % 2) * 0.5]);
      }
  }
  let stone: { x: number; z: number; radius: number; height: number } | undefined;
  for (const [x, z, r] of byFront) {
    if (!rocks.has(`${Math.round(x / LOT)},${Math.round(z / LOT)}`) || r < 0.6 || r > 1.05) continue;
    const y = surface(scenery.main.solidMesh, x, z, "stone");
    if (y && y > 0.4) {
      stone = { x, z, radius: r - 0.15, height: y };
      break;
    }
  }
  // On islands without a rock lot, use a verified stone on the pond rim.
  if (!stone && scenery.ponds[0]) {
    const pond = scenery.ponds[0];
    const x = pond.x + pond.a * (0.86 + 0.14 * Math.sin(1)) * 1.05;
    const y = surface(scenery.main.solidMesh, x, pond.z, "stone");
    if (y) stone = { x, z: pond.z, radius: 0.19, height: y };
  }
  const ponds = scenery.ponds.map((pond) => ({
    pond,
    pads: lilyPads(pond, Math.round(pond.x / LOT), Math.round(pond.z / LOT)),
  }));
  return { hives, trees, bushes, stone, ponds, frogPads: scenery.frogPads ?? [] };
}
