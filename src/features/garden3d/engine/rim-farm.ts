import { rgb } from "./palette";
import { ball, cyl, merge } from "./kit";
import type { RimDraw, RimTheme } from "./rim";
import { colored } from "./styles";

const grass = colored("#a6cf62", "#5f8f3a");
const hedgeGreen = colored("#3f7f35", "#244f22");
const straw = colored("#e8c660", "#a8802f");
const strawEnd = colored("#d9a94a", "#a8802f");
const STRIPES = ["#e6c35a", "#7fb04a", "#c9a24a", "#5f9a3f"];

// Rolling grass hill; striped crop rows run across its slope, following the surface.
const fieldHill: RimDraw = (S, _Tr, { x, z, r, h, rot }, rng) => {
  const rx = r * 1.05, rz = r * 0.85, c = Math.cos(rot), s = Math.sin(rot);
  S.addStatic(ball(r, { x, y: 0, z, sx: rx / r, sz: rz / r, sy: h / r, ry: -rot }, 14, 8), grass);
  const rows = 5;
  for (let i = 0; i < rows; i++) {
    const p = ((i + 0.5) / rows - 0.5) * 1.5 * rz; // lateral offset across the hill
    const half = Math.sqrt(Math.max(0, 1 - (p / rz) ** 2)) * rx * 0.8;
    const pts: number[] = [];
    for (let k = 0; k < 5; k++) {
      const u = (k / 4 - 0.5) * 2 * half;
      const y = h * Math.sqrt(Math.max(0, 1 - (p / rz) ** 2 - (u / rx) ** 2)) + 0.05;
      pts.push(x + c * u - s * p, y, z + s * u + c * p);
    }
    S.stroke("crayon", pts, { width: 0.4, color: rgb(STRIPES[(i + Math.floor(rng.f() * 4)) % 4]!), pressure: 0.8, seed: i + x, taper: 0.3, order0: 0.5, order1: 0.9 });
  }
};

// Low, long hedgerow: a chain of dark green lumps.
const hedge: RimDraw = (S, _Tr, { x, z, r, h, rot }) => {
  const lumps = [];
  const n = Math.max(2, Math.round(r * 1.6));
  for (let i = 0; i < n; i++) {
    const d = (i / (n - 1) - 0.5) * r * 2;
    lumps.push(ball(h * 0.8, { x: x + Math.cos(rot) * d, y: 0, z: z + Math.sin(rot) * d, sy: 0.85 }, 9, 6));
  }
  S.addStatic(merge(lumps), hedgeGreen);
};

// Round bale lying on its side, with a darker cut end.
const hayBale: RimDraw = (S, _Tr, { x, z, r, rot }) => {
  const R = r * 0.8, len = R * 1.6;
  const ex = Math.cos(rot) * len / 2, ez = Math.sin(rot) * len / 2;
  S.addStatic(cyl(R, len, { x: x + ex, y: R, z: z + ez, rz: Math.PI / 2, ry: -rot }, 12), straw);
  S.addStatic(cyl(R * 0.7, 0.04, { x: x + ex * 1.02, y: R, z: z + ez * 1.02, rz: Math.PI / 2, ry: -rot }, 10), strawEnd);
};

export const FARM_RIM: RimTheme = { draw: { fieldHill, hedge, hayBale } };
