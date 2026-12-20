import { box, cyl, merge } from "./kit";
import type { RimDraw, RimTheme } from "./rim";
import { colored } from "./styles";

// Terracotta cliff and soil from themes.ts greenhouse; leaf greens from greenhouse-kit.
const clay = colored("#b8664a", "#743a29");
const clayDeep = colored("#a85a3f", "#743a29");
const turf = colored("#9fcf6a", "#4f7a34", { plain: true });
const crop = colored("#6fb04a", "#3f6a2c", { plain: true });
const soil = colored("#87422e", "#5f3022", { plain: true });

// Stepped hill: each tier is a terracotta riser capped with a green shelf.
const terrace: RimDraw = (S, _Tr, { x, z, r, h, rot }) => {
  const tiers = h > 3.2 ? 4 : 3, step = h / tiers;
  for (let i = 0; i < tiers; i++) {
    const rad = r * (1.15 - i * (0.85 / tiers)), y = i * step;
    const ox = Math.cos(rot) * i * r * 0.1, oz = Math.sin(rot) * i * r * 0.1;
    S.addStatic(cyl(rad, step, { x: x + ox, y, z: z + oz }, 12, rad * 0.94), i % 2 ? clayDeep : clay);
    S.addStatic(cyl(rad * 0.94, 0.1, { x: x + ox, y: y + step - 0.02, z: z + oz }, 12), turf);
  }
};

// A tilled plot of straight ridges, long axis along rot.
const cropRows: RimDraw = (S, _Tr, { x, z, r }) => {
  // Long axis follows the belt, so plots stay inside it round the corners.
  const rot = Math.atan2(z, x) + Math.PI / 2;
  const n = 5, len = r * 1.7, gap = (r * 1.3) / n;
  S.addStatic(box(len * 1.1, 0.1, r * 1.5, { x, y: 0, z, ry: -rot }), soil);
  const ridges = Array.from({ length: n }, (_, i) => {
    const d = (i - (n - 1) / 2) * gap;
    return box(len, 0.28, gap * 0.45, {
      x: x - Math.sin(rot) * d, y: 0.1, z: z + Math.cos(rot) * d, ry: -rot,
    });
  });
  S.addStatic(merge(ridges), crop);
};

export const GREENHOUSE_RIM: RimTheme = { draw: { terrace, cropRows } };
