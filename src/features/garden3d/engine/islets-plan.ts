import { RNG } from "./rng";

export type Islet = { x: number; y: number; z: number; w: number; sy: number; rot: number; phase: number; pick: number };

/** Where an island's empty decorative islets float. Pure and seeded: the same tid always gives the same plan. */
export function planIslets(tid: string, half: number, blocked: [number, number][] = []): Islet[] {
  if (tid !== "main" && new RNG("islets?" + tid).f() >= 0.55) return [];
  const rng = new RNG("islets:" + tid);
  const n = 1 + rng.int(4), start = rng.f() * Math.PI * 2;
  const clear = (a: number) => !blocked.some(([c, r]) => Math.abs(Math.atan2(Math.sin(a - c), Math.cos(a - c))) < r);
  const out: Islet[] = [];
  for (let i = 0; i < n; i++) {
    let a = start + (i / n) * Math.PI * 2 + rng.range(-0.3, 0.3);
    // slide off the bridge and neighbour directions
    for (let k = 0; k < 16 && !clear(a); k++) a += 0.2;
    if (!clear(a)) continue;
    const w = rng.range(2, 6), d = half * 1.3 + w + rng.range(2, 6);
    out.push({ x: Math.cos(a) * d, y: rng.range(-4, 4), z: Math.sin(a) * d, w, sy: rng.range(0.6, 1.4), rot: rng.f() * 6.28, phase: rng.f() * 6.28, pick: rng.int(1000) });
  }
  return out;
}
