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

export type LostIsletIsland = { tid: string; ox: number; oz: number; oy: number; half: number };
export type LostIsletBridge = { a: string; b: string };

const segmentDistance = (x: number, z: number, ax: number, az: number, bx: number, bz: number) => {
  const dx = bx - ax, dz = bz - az;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - ax - t * dx, z - az - t * dz);
};

/** A few unowned islets in the gaps between satellite islands, clear of all land and bridges. */
export function planLostIslets(islands: LostIsletIsland[], bridges: LostIsletBridge[]): Islet[] {
  const main = islands.find(island => island.tid === "main") ?? islands[0];
  if (!main || islands.length < 3) return [];
  const byId = new Map(islands.map(island => [island.tid, island]));
  const satellites = islands.filter(island => island !== main).sort((a, b) =>
    Math.atan2(a.oz - main.oz, a.ox - main.ox) - Math.atan2(b.oz - main.oz, b.ox - main.ox));
  const seed = [...islands].sort((a, b) => a.tid.localeCompare(b.tid))
    .map(island => `${island.tid}:${island.ox},${island.oz},${island.oy},${island.half}`).join("|");
  const rng = new RNG("lost-islets:" + seed);
  const out: Islet[] = [];
  for (let i = 0; i < satellites.length && out.length < 4; i++) {
    if (!rng.chance(0.8)) continue;
    const a = satellites[i]!, b = satellites[(i + 1) % satellites.length]!;
    const aa = Math.atan2(a.oz - main.oz, a.ox - main.ox);
    let bb = Math.atan2(b.oz - main.oz, b.ox - main.ox);
    if (bb <= aa) bb += 2 * Math.PI;
    const gap = bb - aa;
    if (gap < 0.38 || gap > 3.8) continue;
    const radius = (Math.hypot(a.ox - main.ox, a.oz - main.oz) + Math.hypot(b.ox - main.ox, b.oz - main.oz)) / 2;
    for (let attempt = 0; attempt < 6; attempt++) {
      const angle = aa + gap * rng.range(0.42, 0.58);
      const distance = radius * rng.range(1.06, 1.22);
      const x = main.ox + Math.cos(angle) * distance, z = main.oz + Math.sin(angle) * distance;
      const w = rng.range(2.5, 5.2), safe = w / 2 + 6;
      if (islands.some(island => Math.hypot(x - island.ox, z - island.oz) < island.half + safe)) continue;
      if (bridges.some(bridge => {
        const A = byId.get(bridge.a), B = byId.get(bridge.b);
        return A && B && segmentDistance(x, z, A.ox, A.oz, B.ox, B.oz) < safe;
      })) continue;
      if (out.some(islet => Math.hypot(x - islet.x, z - islet.z) < safe + islet.w / 2 + 2)) continue;
      out.push({ x, z, y: (a.oy + b.oy) / 2 + rng.range(-3, 3), w,
        sy: rng.range(0.65, 1.3), rot: rng.f() * Math.PI * 2, phase: rng.f() * Math.PI * 2, pick: rng.int(1000) });
      break;
    }
  }
  return out;
}
