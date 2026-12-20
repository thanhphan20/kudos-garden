import { rgb } from "./palette";
import { ball, cyl, merge } from "./kit";
import type { RimDraw, RimTheme } from "./rim";
import { colored } from "./styles";

const lit = colored("#efc27a", "#b98042");
const slip = colored("#d99a52", "#b98042");
const rock = colored("#d07a48", "#8c4630");
const rockShade = colored("#a8553a", "#8c4630");
const rockTop = colored("#e09a62", "#8c4630");

const dune: RimDraw = (S, _Tr, { x, z, r, h, rot }) => {
  // Lit windward mound with a smaller, steeper slip face leaning away from it.
  const along = (d: number) => [x + Math.cos(rot) * d, z + Math.sin(rot) * d] as const;
  S.addStatic(ball(r, { x, y: 0, z, sx: 1.1, sz: 0.8, sy: h / r, ry: -rot }, 14, 8), lit);
  const [sx, sz] = along(r * 0.45);
  S.addStatic(ball(r * 0.6, { x: sx, y: 0, z: sz, sx: 0.8, sz: 0.7, sy: (h * 0.8) / (r * 0.6), ry: -rot }, 12, 7), slip);
  for (let i = 0; i < 3; i++) {
    const y = h * (0.3 + i * 0.18), d = r * (0.7 - i * 0.15);
    const [ax, az] = along(-d * 0.6), [bx, bz] = along(d * 0.4);
    const px = -Math.sin(rot) * (i - 1) * r * 0.25, pz = Math.cos(rot) * (i - 1) * r * 0.25;
    S.stroke("crayon", [ax + px, y, az + pz, (ax + bx) / 2 + px, y + 0.06, (az + bz) / 2 + pz, bx + px, y, bz + pz],
      { width: 0.05, color: rgb("#c48a4a"), pressure: 0.7, seed: i + x, taper: 0.6, order0: 0.5, order1: 0.9 });
  }
};

const mesa: RimDraw = (S, _Tr, { x, z, r, h, rot }) => {
  const top = h * 0.12;
  S.addStatic(merge([cyl(r, h - top, { x, z, ry: rot }, 9, r * 0.82)]), rock);
  S.addStatic(cyl(r * 0.82, top, { x, y: h - top, z, ry: rot }, 9, r * 0.8), rockTop);
  // One darker stratum band across the face.
  S.addStatic(cyl(r * 0.93, h * 0.14, { x, y: h * 0.38, z, ry: rot }, 9, r * 0.91), rockShade);
  S.stroke("crayon", Array.from({ length: 9 }, (_, i) => {
    const a = (i / 8) * Math.PI + rot;
    return [x + Math.cos(a) * r * 0.95, h * 0.5, z + Math.sin(a) * r * 0.95];
  }).flat(), { width: 0.06, color: rgb("#8c4630"), pressure: 0.8, seed: x + z, taper: 0.4, order0: 0.5, order1: 0.9 });
};

const cactus: RimDraw = (S, _Tr, { x, z, h }) => {
  const s = h / 1.9;
  S.addStatic(merge([cyl(0.2 * s, 1.3 * s, { x, z }, 8), cyl(0.12 * s, 0.5 * s, { x: x + 0.3 * s, y: 0.6 * s, z }, 8)]), "moss");
};

export const OASIS_RIM: RimTheme = { draw: { dune, mesa, cactus } };
