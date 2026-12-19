import { LOT, PATH_W } from "../layout";

export type LightPoint = [x: number, y: number, z: number];
export type Glow = [...LightPoint, diameter: number, intensity?: number];
export type Patch = [x: number, z: number, radius: number];
export type Pool = [...LightPoint, width: number, depth: number, intensity: number, angle?: number];
export type Pane = [...LightPoint, width: number, height: number];
export type Fire = [...LightPoint, scale: number];
/** `y`: the height of the ground there, on an island raised or lowered (see layoutIslands). */
type GroundPoint = [x: number, z: number, scale?: number, y?: number];
/** Where fireflies gather; `y` as for GroundPoint. */
export type Habitat = [x: number, z: number, radius: number, y?: number];

export type NightLights = {
  posts: GroundPoint[];
  glows: Glow[];
  bulbs: Glow[];
  pools: Pool[];
  reflections: Pool[];
  panes: Pane[];
  fires: Fire[];
  habitats: Habitat[];
};

export function emptyLights(): NightLights {
  return { posts: [], glows: [], bulbs: [], pools: [], reflections: [], panes: [], fires: [], habitats: [] };
}

const POST_RADIUS = 0.2;

/** Every other crossing has one post near its corner, leaving the middle open. */
export function streetLampPositions(
  ring: number,
  inside: (x: number, z: number, margin: number) => boolean,
  occupied: readonly Patch[],
): GroundPoint[] {
  const posts: GroundPoint[] = [];
  const edge = PATH_W / 2 - POST_RADIUS - 0.02;
  for (let a = -ring; a <= ring + 1; a++) {
    for (let b = -ring; b <= ring + 1; b++) {
      if ((a + b) % 2 !== 0) continue;
      const cx = (a - 0.5) * LOT, cz = (b - 0.5) * LOT;
      const side = a % 2 === 0 ? 1 : -1;
      for (const [dx, dz] of [[side, -side], [-side, side], [side, side], [-side, -side]]) {
        const x = cx + dx * edge, z = cz + dz * edge;
        if (!inside(x, z, POST_RADIUS) || occupied.some(([u, v, r]) => Math.hypot(x - u, z - v) <= r + POST_RADIUS)) continue;
        posts.push([x, z]);
        break;
      }
    }
  }
  return posts;
}

export function moveLights(target: NightLights, source: NightLights, ox: number, oz: number, oy = 0) {
  target.posts.push(...source.posts.map(([x, z, scale, y = 0]): GroundPoint => [x + ox, z + oz, scale, y + oy]));
  target.habitats.push(...source.habitats.map(([x, z, r, y = 0]): Habitat => [x + ox, z + oz, r, y + oy]));
  for (const key of ["glows", "bulbs", "pools", "reflections", "panes", "fires"] as const) {
    for (const item of source[key]) {
      const moved = item.slice() as typeof item;
      moved[0] += ox;
      moved[1] += oy;
      moved[2] += oz;
      // Each list keeps its own tuple shape when only the position changes.
      (target[key] as (typeof item)[]).push(moved);
    }
  }
}

/** Hang one wire between two posts and collect the bulb centers for the island-wide batch. */
export function stringLights(
  bulbs: Glow[],
  wire: (points: LightPoint[]) => void,
  a: LightPoint,
  b: LightPoint,
  sag = 0.14,
) {
  const points: LightPoint[] = [];
  const segments = Math.max(6, Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) * 6 / 2) * 2);
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const drop = (Math.cosh(1) - Math.cosh(2 * t - 1)) / (Math.cosh(1) - 1);
    const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t - sag * drop;
    const z = a[2] + (b[2] - a[2]) * t;
    points.push([x, y, z]);
    if (i % 2 === 1) bulbs.push([x, y - 0.04, z, 0.34, 0.88]);
  }
  wire(points);
}
