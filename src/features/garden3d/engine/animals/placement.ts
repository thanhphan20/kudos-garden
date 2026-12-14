import { ANIMALS, unlockedAnimals } from "../../unlocks";
import { hashStr, RNG } from "../rng";

export type Ground = [x: number, z: number];
export type Point = [x: number, y: number, z: number];
export type Pond = { x: number; z: number; a: number; b: number };

const COUNTS = { bees: 12, birds: 4, frogs: 3, koi: 4, hens: 5, hedgehog: 1, snail: 1, owls: 4, eagle: 1 };

export function spawnCounts(totalFlowers: number, seed: string) {
  const unlocked = new Set(unlockedAnimals(totalFlowers));
  const counts = { ...COUNTS, hens: 4 + new RNG(hashStr(seed + ":hens")).int(2) };
  for (const species of ANIMALS) if (!unlocked.has(species)) counts[species] = 0;
  return counts;
}

// The first draws in each pond lot are the rim stones, then the lily pads.
export function lilyPads(pond: Pond, a: number, b: number): Point[] {
  const rng = new RNG(hashStr(`lot:${a},${b}`));
  for (let i = 0; i < 14; i++) rng.f();
  return Array.from({ length: pond.a > 2.8 ? 5 : 3 }, () => [
    pond.x + (rng.f() - 0.5) * pond.a * 0.9,
    0.1,
    pond.z + (rng.f() - 0.5) * pond.b * 0.9,
  ]);
}

export function koiCurve(pond: Pond, angle: number, phase: number): Ground {
  const radius = 0.41 + 0.1 * Math.sin(2 * angle + phase);
  return [pond.x + pond.a * radius * Math.cos(angle), pond.z + pond.b * radius * Math.sin(angle)];
}

export function chooseFlower<T>(plots: readonly (readonly T[])[], random: () => number): T | undefined {
  const weight = (plot: readonly T[]) => plot.length ** 1.5;
  let draw = random() * plots.reduce((sum, plot) => sum + weight(plot), 0);
  for (const plot of plots) {
    draw -= weight(plot);
    if (draw < 0) return plot[Math.floor(random() * plot.length)];
  }
}

// Sample each chick on the same polyline the hen used, including at turns.
export type Trail = { x: number; z: number; distance: number }[];

export function extendTrail(trail: Trail, [x, z]: Ground) {
  const last = trail.at(-1);
  const length = last ? Math.hypot(x - last.x, z - last.z) : 0;
  if (!last || length > 0) trail.push({ x, z, distance: (last?.distance ?? 0) + length });
}

export function followTrail(trail: Trail, distance: number) {
  for (let i = 1; i < trail.length; i++) {
    const from = trail[i - 1]!,
      to = trail[i]!;
    if (distance > to.distance && i < trail.length - 1) continue;
    const t = Math.max(0, Math.min(1, (distance - from.distance) / (to.distance - from.distance)));
    return {
      x: from.x + (to.x - from.x) * t,
      z: from.z + (to.z - from.z) * t,
      heading: Math.atan2(from.z - to.z, to.x - from.x),
    };
  }
  const at = trail[0]!;
  return { x: at.x, z: at.z, heading: 0 };
}
