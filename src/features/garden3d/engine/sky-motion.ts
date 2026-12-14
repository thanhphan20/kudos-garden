import type { MoodName, Vec3 } from "./moods";
import { hashStr, RNG } from "./rng";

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
