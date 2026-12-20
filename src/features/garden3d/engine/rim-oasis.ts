import * as THREE from "three";
import { rgb } from "./palette";
import { ball, cyl, merge } from "./kit";
import { boulder } from "./scenery";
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

const SIDES = 9;

// Faceted prism between y0 and y1 (fractions of h): flares toward the foot, flat top, flat-shaded.
function block(cx: number, cz: number, rx: number, rz: number, h: number, rot: number, jit: number[], y0: number, y1: number, grow: number, cap: boolean) {
  const ring = (t: number) => Array.from({ length: SIDES }, (_, i) => {
    const a = (i / SIDES) * Math.PI * 2 + rot;
    const k = (1.14 - 0.26 * t + (t > 0.3 && t < 0.7 ? jit[i + SIDES]! : 0)) * jit[i]! * grow;
    return new THREE.Vector3(cx + Math.cos(a) * rx * k, t * h, cz + Math.sin(a) * rz * k);
  });
  const lo = ring(y0), hi = ring(y1);
  const pos: number[] = [];
  const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, up: boolean) => {
    const n = b.clone().sub(a).cross(c.clone().sub(a));
    const mid = a.clone().add(b).add(c).divideScalar(3);
    const out = up ? n.y > 0 : n.dot(new THREE.Vector3(mid.x - cx, 0, mid.z - cz)) > 0;
    for (const v of out ? [a, b, c] : [a, c, b]) pos.push(v.x, v.y, v.z);
  };
  for (let i = 0; i < SIDES; i++) {
    const j = (i + 1) % SIDES;
    tri(lo[i]!, lo[j]!, hi[j]!, false);
    tri(lo[i]!, hi[j]!, hi[i]!, false);
    if (cap) tri(new THREE.Vector3(cx, y1 * h, cz), hi[i]!, hi[j]!, true);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

const mesa: RimDraw = (S, _Tr, { x, z, r, h, rot }, rng) => {
  // Wide mesas sit low, narrow buttes stand tall.
  const butte = rng.f() < 0.35;
  const hh = butte ? h : h * 0.7, w = butte ? r * 0.6 : r * 1.25;
  const rx = w * (0.9 + rng.f() * 0.25), rz = w * (0.8 + rng.f() * 0.3);
  const jit = Array.from({ length: SIDES * 2 }, (_, i) => (i < SIDES ? 0.86 + rng.f() * 0.28 : rng.f() < 0.4 ? -0.1 : 0));
  const strata = butte ? [[0.3, 0.42]] : [[0.22, 0.34], [0.55, 0.64]];
  S.addStatic(block(x, z, rx, rz, hh, rot, jit, 0, 0.94, 1, false), rock);
  S.addStatic(block(x, z, rx, rz, hh, rot, jit, 0.94, 1, 1, true), rockTop);
  for (const [a, b] of strata) S.addStatic(block(x, z, rx, rz, hh, rot, jit, a!, b!, 1.015, false), rockShade);
  // vertical crack streaks on the face
  for (let i = 0; i < 3; i++) {
    const k = Math.floor(rng.f() * SIDES), ang = (k / SIDES) * Math.PI * 2 + rot, f = 1.1 * jit[k]!;
    const px = x + Math.cos(ang) * rx * f, pz = z + Math.sin(ang) * rz * f;
    S.stroke("crayon", [px, hh * 0.9, pz, px, hh * 0.5, pz, px, hh * 0.1, pz],
      { width: 0.05, color: rgb("#8c4630"), pressure: 0.7, seed: k + x, taper: 0.5, order0: 0.5, order1: 0.9 });
  }
  // talus: small rocks fallen round the foot
  for (let i = 0; i < 6; i++) {
    const a = rng.f() * Math.PI * 2 + rot, d = 1.2 + rng.f() * 0.25;
    boulder(S, x + Math.cos(a) * rx * d, z + Math.sin(a) * rz * d, 0.25 + rng.f() * 0.25, rng);
  }
};

const cactus: RimDraw = (S, _Tr, { x, z, h }) => {
  const s = h / 1.9;
  S.addStatic(merge([cyl(0.2 * s, 1.3 * s, { x, z }, 8), cyl(0.12 * s, 0.5 * s, { x: x + 0.3 * s, y: 0.6 * s, z }, 8)]), "moss");
};

export const OASIS_RIM: RimTheme = { draw: { dune, mesa, cactus } };
