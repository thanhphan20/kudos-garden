import { ball, merge } from "./kit";
import type { RimDraw, RimTheme } from "./rim";
import { tree } from "./scenery";
import { colored } from "./styles";

// Same greens as the meadow ground (themes.ts: #c6d77a); blooms from scenery's WILD_HEX.
const grass = colored("#7ea43f", "#4f6e2c", { plain: true, solid: { fill: 0.99, lit: 0.98, deep: 0.2 } });
const grassLight = colored("#9ac04e", "#4f6e2c", { plain: true, solid: { fill: 0.99, lit: 0.98, deep: 0.2 } });
const blooms = ["#ffd640", "#b590ec", "#ffffff"].map((c) => colored(c, "#8a7a3a", { plain: true }));

const flowerHill: RimDraw = (S, _Tr, { x, z, r, h, rot }, rng) => {
  // A gentle hill with a lighter shoulder, dotted with yellow, purple and white blooms.
  const sx = 1.15, sz = 0.85;
  S.addStatic(ball(r, { x, y: 0, z, sx, sz, sy: h / r, ry: rot }, 14, 8), grass);
  S.addStatic(ball(r * 0.55, { x: x + Math.cos(rot) * r * 0.35, y: 0, z: z - Math.sin(rot) * r * 0.35, sx, sz, sy: h * 0.8 / (r * 0.55), ry: rot }, 10, 6), grassLight);
  const dots: ReturnType<typeof ball>[][] = [[], [], []];
  const n = Math.round(14 + r * 6);
  for (let i = 0; i < n; i++) {
    const a = rng.f() * Math.PI * 2, d = Math.sqrt(rng.f()) * 0.82;
    const lx = Math.cos(a) * d * r * sx, lz = Math.sin(a) * d * r * sz;
    const y = h * Math.sqrt(1 - d * d) + 0.04;
    // rotate the local offset by the hill's yaw (ball ry turns x toward -z)
    dots[rng.int(3)].push(ball(0.16 + rng.f() * 0.09, { x: x + lx * Math.cos(rot) + lz * Math.sin(rot), y, z: z - lx * Math.sin(rot) + lz * Math.cos(rot) }, 5, 4));
  }
  dots.forEach((list, i) => list.length && S.addStatic(merge(list), blooms[i]));
};

// One big tree on a hilltop: a green mound with the tree standing on it.
const loneTree: RimDraw = (S, Tr, { x, z, r, h, rot }, rng) => {
  const hill = h * 0.25;
  S.addStatic(ball(r, { x, y: 0, z, sx: 1.15, sz: 0.85, sy: hill / r, ry: rot }, 14, 8), grass);
  tree(Tr, "round", x, z, h / 4, rng);
};

export const MEADOW_RIM: RimTheme = { draw: { flowerHill, loneTree } };
