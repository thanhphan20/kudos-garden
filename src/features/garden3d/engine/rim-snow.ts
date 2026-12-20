import { ball, cone, cyl, merge } from "./kit";
import type { RimDraw, RimTheme } from "./rim";
import { tree } from "./scenery";
import { colored } from "./styles";

// Same palette and halftone as themes/snow-kit.ts.
const snow = colored("chalk", "bay", { plain: true, solid: { fill: 0.99, lit: 0.98, deep: 0.12 }, line: { width: 0.045, pressure: 0.58, over: 0, again: 0.08 } });
const mountain = colored("#eef4f9", "#b9d0e6", { plain: true, solid: { fill: 0.99, lit: 0.98, deep: 0.2 }, line: { width: 0.045, pressure: 0.58, over: 0, again: 0.08 } });
const drift = { ...snow, line: null };
const ice = colored("#8fcaf0", "#3f78b8", { plain: true, solid: { fill: 0.9, lit: 1, deep: 0.2 } });
const deepIce = colored("#6fb0e0", "#3a679a", { plain: true });

const snowPeak: RimDraw = (S, _Tr, { x, z, r, h, rot }) => {
  if (h < 6) {
    // A low rounded shoulder with a white cap.
    S.addStatic(ball(r, { x, y: 0, z, sx: 1.1, sz: 0.95, sy: h / r * 0.85, ry: rot }, 14, 8), mountain);
    S.addStatic(ball(r * 0.5, { x, y: h * 0.55, z, sy: h / r * 0.4 }, 10, 6), snow);
    return;
  }
  // A pointed peak: a faceted shaded cone with a lit snow cap and a shaded ridge spur.
  S.addStatic(cone(r * 1.15, h, { x, y: 0, z, ry: rot }, 7), mountain);
  S.addStatic(cone(r * 1.15 * 0.42, h * 0.42, { x, y: h * 0.58, z, ry: rot }, 7), snow);
  S.addStatic(cone(r * 0.6, h * 0.55, { x: x + Math.cos(rot) * r * 0.8, y: 0, z: z + Math.sin(rot) * r * 0.8, ry: rot }, 6), mountain);
};

const iceSpike: RimDraw = (S, _Tr, { x, z, r, h, rot }, rng) => {
  // A cluster of tall hexagonal shards, the middle one tallest, leaning outward.
  const shard = (px: number, pz: number, rad: number, ht: number, lean: number, turn: number) => [
    cyl(rad, ht * 0.7, { x: px, z: pz, rz: lean, ry: turn }, 6),
    cone(rad, ht * 0.3 + rad, { x: px - Math.sin(lean) * ht * 0.7 * Math.cos(turn), y: Math.cos(lean) * ht * 0.7, z: pz + Math.sin(lean) * ht * 0.7 * Math.sin(turn), rz: lean, ry: turn }, 6),
  ];
  S.addStatic(merge(shard(x, z, r * 0.4, h, 0, rot)), ice);
  const small = [];
  for (let i = 0; i < 5; i++) {
    const a = rot + i * 1.26 + rng.f() * 0.4;
    small.push(...shard(x + Math.cos(a) * r * 0.55, z + Math.sin(a) * r * 0.55, r * 0.26, h * (0.4 + rng.f() * 0.35), -0.25 - rng.f() * 0.25, -a));
  }
  S.addStatic(merge(small), deepIce);
};

const pine: RimDraw = (_S, Tr, { x, z, h }, rng) => tree(Tr, "snowpine", x, z, h / 3.9, rng);

const drift_: RimDraw = (S, _Tr, { x, z, r, h, rot }) => {
  S.addStatic(ball(r, { x, y: 0, z, sx: 1.3, sz: 0.9, sy: h / r * 0.9, ry: rot }, 12, 6), drift);
};

export const SNOW_RIM: RimTheme = { draw: { snowPeak, iceSpike, pine, drift: drift_ } };
