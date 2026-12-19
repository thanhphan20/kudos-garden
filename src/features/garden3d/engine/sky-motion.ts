import * as THREE from "three";
import type { MoodName, Vec3 } from "./moods";
import { hashStr, RNG } from "./rng";
import { VIEW_F, VIEW_R, VIEW_U } from "./shared";

type Body = { x: number; y: number; size: number; opacity: number };
type SkyPose = { sun: Body; moon: Body };
const POSES: Record<MoodName, SkyPose> = {
  morning: {
    sun: { x: 0.73, y: 0.58, size: 0.105, opacity: 1 },
    moon: { x: -0.76, y: 0.35, size: 0.09, opacity: 0 },
  },
  day: {
    sun: { x: 0.74, y: 0.78, size: 0.105, opacity: 1 },
    moon: { x: -0.8, y: 0.3, size: 0.09, opacity: 0 },
  },
  dusk: {
    sun: { x: 0.81, y: 0.51, size: 0.155, opacity: 1 },
    moon: { x: -0.79, y: 0.52, size: 0.1, opacity: 0.35 },
  },
  night: {
    sun: { x: 0.64, y: 0.2, size: 0.155, opacity: 0 },
    moon: { x: -0.72, y: 0.72, size: 0.115, opacity: 1 },
  },
};

/** Use the same weights as the paper, including for a fade interrupted by another mood. */
export function skyPose([morning, dusk, night]: Vec3): SkyPose {
  const day = 1 - morning - dusk - night;
  const blend = (body: keyof SkyPose, key: keyof Body) =>
    POSES.morning[body][key] * morning +
    POSES.day[body][key] * day +
    POSES.dusk[body][key] * dusk +
    POSES.night[body][key] * night;
  const body = (name: keyof SkyPose): Body => ({
    x: blend(name, "x"),
    y: blend(name, "y"),
    size: blend(name, "size"),
    opacity: blend(name, "opacity"),
  });
  return { sun: body("sun"), moon: body("moon") };
}

const EDGE = 1.36;
/** Position along the wind, screen-height fraction, altitude, and scale. */
export const CLOUD_LAYOUT = [
  [-1.03, 0.71, 26, 1.05],
  [-0.67, 0.9, 30, 0.69],
  [-0.35, 0.58, 21, 0.96],
  [0.0, 0.92, 32, 0.65],
  [0.32, 0.68, 24, 1.08],
  [0.95, 0.55, 19, 0.82],
] as const;
export function cloudWrap(distance: number) {
  const width = EDGE * 2;
  const x = ((((distance + EDGE) % width) + width) % width) - EDGE;
  const fade = Math.max(0, Math.min(1, (EDGE - Math.abs(x)) / 0.34));
  return { x, opacity: fade * fade * (3 - 2 * fade) };
}

export type SkyIsland = {
  ox: number;
  oz: number;
  /** The island's height (see layoutIslands); 0 if left out. */
  oy?: number;
  half: number;
  exit: { x: number; z: number };
  /** The main island, ringed with cloud round its rock. */
  hub?: boolean;
};
export type LowerCloud = {
  center: THREE.Vector3;
  scale: THREE.Vector3;
  opacity: number;
  feather: number;
};
/** How far a bank wanders (in its own width and height) and rocks (radians). */
export const BANK_DRIFT = { x: 0.32, y: 0.43, roll: 0.08 };

// Under the rock tip and under the waterfall. Offsets are along picture right,
// up and into the picture; offsets and sizes are in island half-widths.
// [anchor, offset, size, opacity, softness]
const BANKS = [
  ["tip", [-0.64, 0.11, 0.05], [0.19, 0.072, 0.12], 0.6, 0.38],
  ["tip", [0.44, -0.13, 0.09], [0.2, 0.082, 0.13], 0.64, 0.42],
  ["tip", [-0.13, 0.045, -0.36], [0.25, 0.12, 0.15], 0.8, 0.36],
  ["fall", [-0.07, -0.04, -0.24], [0.2, 0.14, 0.12], 0.9, 0.45],
  // wisps of spray rising off the fall's bank
  ["fall", [-0.09, 0.02, -0.28], [0.086, 0.044, 0.065], 0.47, 0.84],
  ["fall", [0.035, 0.115, -0.31], [0.091, 0.036, 0.04], 0.39, 0.96],
  ["fall", [0.16, 0.07, -0.32], [0.078, 0.037, 0.04], 0.39, 0.88],
] as const;

/**
 * The sparse cloud layer under an island whose rock reaches `depth` down.
 * Every bank stays below the lawn (y = oy), so in this downward view the depth
 * test always puts the garden in front of it.
 */
export function lowerClouds(
  { ox, oz, oy = 0, half, exit, hub }: SkyIsland,
  depth: number,
): LowerCloud[] {
  // the hub sits in a ring of cloud round the lower half of its rock
  const ring: LowerCloud[] = hub
    ? Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2,
          r = half * (0.82 + 0.08 * Math.sin(i * 2.3));
        return {
          center: new THREE.Vector3(
            ox + Math.cos(a) * r,
            oy - depth * (0.55 + 0.06 * Math.sin(i * 1.7)),
            oz + Math.sin(a) * r,
          ),
          scale: new THREE.Vector3(0.24, 0.085, 0.14).multiplyScalar(half),
          opacity: 0.85,
          feather: 0.4,
        };
      })
    : [];
  const anchors = {
    tip: new THREE.Vector3(ox + half * 0.14, oy - depth, oz + half * 0.17),
    fall: new THREE.Vector3(ox + exit.x, oy - depth, oz + exit.z),
  };
  return ring.concat(
    BANKS.map(([anchor, [r, u, f], size, opacity, feather]) => ({
      center: anchors[anchor]
        .clone()
        .addScaledVector(VIEW_R, r * half)
        .addScaledVector(VIEW_U, u * half)
        .addScaledVector(VIEW_F, f * half),
      scale: new THREE.Vector3(...size).multiplyScalar(half),
      opacity,
      feather,
    })),
  );
}

export const SHOOT_DURATION = 0.95;

/** A seeded schedule sampled in increasing order by the stage clock. */
export function shootingStarSchedule(seed: string) {
  const rng = new RNG(hashStr(seed));
  let next = rng.range(20, 40);
  let track = {
    start: next,
    x: rng.range(-0.57, 0.48),
    y: rng.range(0.7, 0.94),
  };

  return (time: number) => {
    while (time >= next + SHOOT_DURATION) {
      next += rng.range(20, 40);
      track = {
        start: next,
        x: rng.range(-0.57, 0.48),
        y: rng.range(0.7, 0.94),
      };
    }
    return time >= next ? track : null;
  };
}
