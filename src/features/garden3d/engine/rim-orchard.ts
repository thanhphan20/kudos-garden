import { ball, cyl, merge } from "./kit";
import type { RimDraw, RimTheme } from "./rim";
import { tree } from "./scenery";
import { colored } from "./styles";

// Same palette as themes/orchard-kit.ts: red/mustard fruit, bark, leafy green, plus autumn orange at the back.
const turf = colored("#8cc24c", "#4a8a32");
const autumn = colored("#e8913a", "#a8541e");
const autumnDeep = colored("#d4682a", "#a8541e");
const bark = colored("#8a5a3a", "#4a2e1c");

// A small round fruit tree sitting at height y on a hillside (scenery's tree() can only stand at y = 0).
function sapling(S: Parameters<RimDraw>[1], x: number, y: number, z: number, s: number, rng: Parameters<RimDraw>[3]) {
  S.addStatic(cyl(0.2 * s, 1.1 * s, { x, y, z }, 6, 0.12 * s), bark);
  S.addStatic(ball(0.9 * s, { x, y: y + 1.5 * s, z, sy: 0.9 }, 9, 6), "canopy");
  const fruit = [];
  for (let i = 0; i < 5; i++) {
    const a = rng.f() * Math.PI * 2, d = 0.85 * s;
    fruit.push(ball(0.16 * s, { x: x + Math.cos(a) * d * 0.9, y: y + (1.3 + rng.f() * 0.5) * s, z: z + Math.sin(a) * d * 0.9 }, 6, 5));
  }
  S.addStatic(merge(fruit), rng.f() < 0.3 ? "mustard" : "red");
}

const orchardHill: RimDraw = (S, Tr, { x, z, r, h, rot }, rng) => {
  const a = r * 1.15, b = r * 0.9, c = Math.cos(rot), s = Math.sin(rot);
  S.addStatic(ball(r, { x, y: 0, z, sx: 1.15, sz: 0.9, sy: h / r, ry: -rot }, 14, 8), turf);
  // Two rows of young trees along the ridge, each standing on the slope.
  for (const v of [-0.38, 0.38]) {
    for (let u = -0.55; u <= 0.56; u += 0.55) {
      const k = 1 - u * u - v * v;
      if (k <= 0.15) continue;
      const lu = u * a, lv = v * b;
      sapling(Tr, x + c * lu - s * lv, h * Math.sqrt(k) * 0.95, z + s * lu + c * lv, Math.min(0.42, r * 0.11), rng);
    }
  }
};

const fruitTree: RimDraw = (_S, Tr, { x, z, h }, rng) => tree(Tr, "fruit", x, z, h / 3.9, rng);

const autumnTree: RimDraw = (S, _Tr, { x, z, h, rot }, rng) => {
  const k = h / 3.9;
  S.addStatic(merge([
    cyl(0.22 * k, 1.9 * k, { x, z }, 8, 0.13 * k),
    cyl(0.08 * k, 1.0 * k, { x: x + Math.cos(rot) * 0.08 * k, y: 1.4 * k, z: z + Math.sin(rot) * 0.08 * k, rz: 0.75, ry: rot }, 6, 0.04 * k),
  ]), bark);
  S.addStatic(merge([ball(1.05 * k, { x, y: 2.8 * k, z, sy: 0.88 }, 12, 9), ball(0.7 * k, { x: x + 0.15 * k, y: 3.45 * k, z: z - 0.1 * k, sy: 0.9 }, 11, 8)]), autumn);
  const lobes = [];
  for (let i = 0; i < 4; i++) {
    const a = rot + (i / 4) * Math.PI * 2 + rng.f() * 0.5, d = (0.75 + rng.f() * 0.25) * k;
    lobes.push(ball((0.5 + rng.f() * 0.2) * k, { x: x + Math.cos(a) * d, y: (2.35 + rng.f() * 0.7) * k, z: z + Math.sin(a) * d, sy: 0.85 }, 10, 7));
  }
  S.addStatic(merge(lobes), autumnDeep);
};

export const ORCHARD_RIM: RimTheme = { draw: { orchardHill, fruitTree, autumnTree } };
