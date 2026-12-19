/* eslint-disable */
// @ts-nocheck
// The camp island: tents, fires and woodcraft. Centrepiece: a big bonfire ringed with log seats, and a pennant totem.
import { ball, box, boxC, cone, cyl, gable, merge } from "../kit";
import { BUILD, log } from "../vignettes";
import { tree } from "../scenery";
import { FACE, cord, ribbon } from "./kit-bits";
import { VIEW_R, VIEW_U } from "../shared";
import { rgb } from "../palette";
import type { Kit } from "./kits";

const H = Math.SQRT1_2;
const stump = (S, x, z) => { S.addStatic(cyl(0.3, 0.42, { x, z }, 12, 0.27), 'bark'); S.addStatic(cyl(0.23, 0.03, { x, y: 0.42, z }, 12), 'oat'); };

const campsite = ({ S, at, block, rng, lights, scale }) => {
  const [tx, tz] = at(-0.9, -0.9);
  S.addStatic(gable(tx, tz, 2.2, 2.4, 0, 1.6, 'z', 0), rng.pick(['clay', 'sage', 'mustard']));
  S.addStatic(boxC(0.7, 1.0, 0.05, { x: tx, y: 0.5, z: tz + 1.22 }), 'graphite');
  block(-0.9, -0.9, 1.4);
  const [fx, fz] = at(0.9, 0.9);
  S.addStatic(merge([0, 1, 2].map(i => cyl(0.07, 0.8, { x: fx, y: 0.05, z: fz, rz: 0.75, ry: i * 2.1 }, 6))), 'bark');
  S.addStatic(merge([0, 1, 2, 3, 4, 5, 6].map(i => ball(0.14, { x: fx + Math.cos(i) * 0.5, y: 0.08, z: fz + Math.sin(i) * 0.5, sy: 0.7 }, 7, 5))), 'stone');
  lights.fires.push([fx, 0.08 * scale, fz, scale]); block(0.9, 0.9, 0.7);
  for (const [u, v] of [[2.0, 0.4], [0.2, 2.1]]) { const [x, z] = at(u, v); log(S, x - 0.4, 0.25, z, 0.25, 0.9); block(u, v, 0.4); }
};

const canoe = ({ S, P, at, block, rng }) => {
  const [x, z] = at(0, 0);
  const rack = [];
  for (const d of [-0.8, 0.8]) { const [px, pz] = at(d, 0); rack.push(box(0.1, 0.9, 0.9, { x: px, z: pz, ry: FACE })); }
  S.addStatic(merge(rack), 'wood');
  S.addStatic(merge([ball(0.5, { x, y: 1.15, z, sx: 3.2, sy: 0.5, sz: 1, ry: FACE + Math.PI / 2 }, 14, 8)]), 'red');
  S.addStatic(merge([ball(0.42, { x, y: 1.3, z, sx: 2.8, sy: 0.3, sz: 0.8, ry: FACE + Math.PI / 2 }, 12, 6)]), 'wood');
  const [px, pz] = at(1.7, 0.9);
  S.addStatic(cyl(0.03, 1.6, { x: px, z: pz, rx: 0.12 }, 6), 'wood'); S.addStatic(box(0.22, 0.4, 0.04, { x: px, y: 1.3, z: pz + 0.05, rx: 0.12 }), 'sky');
  block(0, 0, 1.6);
  for (let i = 0; i < 6; i++) { const [rx, rz] = at(-1.9 + i * 0.7, 1.3 + rng.f() * 0.5); const q = rng.f(); S.stroke('crayon', [rx, 0, rz, rx, 0.5 + q * 0.3, rz], { width: 0.05, color: rgb('#6d9443'), pressure: 1, seed: i, taper: 0.8, order0: 0.4, order1: 0.8 }); }
};

const lanternPosts = ({ S, at, block, lights, scale }) => {
  const ends = [];
  for (const [u, v] of [[-1.5, 0.3], [0, -0.3], [1.5, 0.3]]) {
    const [x, z] = at(u, v);
    S.addStatic(cyl(0.06, 2.4, { x, z }, 6, 0.05), 'wood');
    S.addStatic(ball(0.2, { x, y: 2.35, z, sy: 1.2 }, 9, 7), 'butter');
    S.addStatic(cone(0.26, 0.2, { x, y: 2.5, z }, 8), 'graphite');
    lights.bulbs.push([x, 2.35 * scale, z, 1.0 * scale, 0.9]);
    block(u, v, 0.25); ends.push([x, 2.15, z]);
  }
  for (let i = 0; i < 2; i++) { const [a, b] = [ends[i], ends[i + 1]]; cord(S, [a[0], a[1], a[2], (a[0] + b[0]) / 2, 1.85, (a[2] + b[2]) / 2, b[0], b[1], b[2]], 0.025); }
  const [lx, lz] = at(0.2, 1.6); stump(S, lx, lz); block(0.2, 1.6, 0.35);
};

const hammock = ({ S, Tr, at, block, rng }) => {
  for (const u of [-1.5, 1.5]) { const [x, z] = at(u, -0.4); tree(Tr, 'pine', x, z, 0.7, rng); block(u, -0.4, 0.3); }
  const pts = [];
  for (let i = 0; i <= 8; i++) { const t = i / 8, [x, z] = at(-1.3 + t * 2.6, -0.4 + 0.5); pts.push(x, 1.15 - Math.sin(t * Math.PI) * 0.45, z); }
  S.stroke('crayon', pts, { width: 0.32, color: rgb('#d9623b'), pressure: 1, seed: 3, taper: 0.1, order0: 0.6, order1: 0.9 });
  S.stroke('crayon', pts, { width: 0.1, color: rgb('#ffd640'), pressure: 1, seed: 4, taper: 0.1, order0: 0.7, order1: 0.95 });
  const [bx, bz] = at(0.8, 1.4); stump(S, bx, bz); block(0.8, 1.4, 0.35);
};

// A bonfire in a ring of stones, a teepee of logs under flames, log seats round it, and a totem striped in the team's
// colour whose crossbar flies a pennant for the month's thanks.
const centre = (T, { colour, thanks, g, rng }) => {
  const stones = [];
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; stones.push(ball(0.26, { x: Math.cos(a) * 1.15, y: 0.14, z: Math.sin(a) * 1.15, sy: 0.7 }, 8, 6)); }
  T.addStatic(merge(stones), 'stone');
  T.addStatic(cyl(1.0, 0.04, {}, 16), 'graphite');
  const logs = [];
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; logs.push(cyl(0.11 * g, 2.0 * g, { x: Math.cos(a) * 0.6, y: 0.05, z: -Math.sin(a) * 0.6, rz: 0.42, ry: a }, 7, 0.08)); }
  T.addStatic(merge(logs), 'bark');
  T.addStatic(merge([cone(0.62 * g, 1.9 * g, { y: 0.2 }, 8), cone(0.5 * g, 1.2 * g, { x: 0.3, y: 0.2, z: -0.2 }, 7)]), 'clay');
  T.addStatic(merge([cone(0.42 * g, 1.5 * g, { y: 0.3 }, 7), cone(0.3 * g, 1.9 * g, { x: -0.2, y: 0.3, z: 0.15 }, 6)]), 'mustard');
  T.addStatic(cone(0.22 * g, 1.1 * g, { y: 0.35 }, 6), 'butter');
  T.glows.push([0, 1.0, 0, 4.4], [0, 2.0 * g, 0, 2.4]);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2 + 0.2, d = 2.55, len = 1.5, phi = -a - Math.PI / 2;
    const cx = Math.cos(a) * d, cz = Math.sin(a) * d, ax = Math.cos(phi), az = -Math.sin(phi);
    T.addStatic(cyl(0.27, len, { x: cx + ax * len / 2, y: 0.27, z: cz + az * len / 2, rz: Math.PI / 2, ry: phi }, 10), 'bark');
    T.addStatic(cyl(0.2, 0.03, { x: cx + ax * (len / 2 + 0.01), y: 0.27, z: cz + az * (len / 2 + 0.01), rz: Math.PI / 2, ry: phi }, 10), 'oat');
  }
  // the totem, at the back of the ring
  const [tx, tz] = [-1.9, -1.9], band = { solid: { color: colour, shade: 0, fill: 0.96, lit: 0.95, deep: 0.1, flat: 0 }, fill: null, line: { color: 'graphite', width: 0.05, pressure: 0.9, over: 0, overSd: 0.01, again: 0 } };
  const parts = ['wood', band, 'oat', band, 'wood'];
  parts.forEach((st, i) => T.addStatic(cyl(0.34, 0.8, { x: tx, y: i * 0.8, z: tz }, 10), st));
  T.addStatic(merge([box(0.5, 0.18, 0.2, { x: tx + 0.35 * H, y: 1.7, z: tz - 0.35 * H, ry: FACE }), box(0.5, 0.18, 0.2, { x: tx - 0.35 * H, y: 1.7, z: tz + 0.35 * H, ry: FACE })]), 'wood');
  T.addStatic(cone(0.34, 0.5, { x: tx, y: 4.0, z: tz }, 4), 'clay');
  const bar = 4.1; T.addStatic(box(2.0, 0.07, 0.07, { x: tx, y: bar, z: tz, ry: FACE }), 'wood');
  const n = 5 + Math.min(6, Math.floor(thanks / 6));
  for (let i = 0; i < n; i++) {
    const s = -0.9 + (i + 0.5) / n * 1.8, x = tx + s * H, z = tz - s * H, w = 0.12, h = 0.5 + (i % 2) * 0.15, y = bar - 0.02;
    T.tris([x - VIEW_R.x * w, y, z - VIEW_R.z * w, x + VIEW_R.x * w, y, z + VIEW_R.z * w, x - VIEW_U.x * h, y - VIEW_U.y * h, z - VIEW_U.z * h], rgb(i % 2 ? colour : '#fff4d8'));
  }
  T.glows.push([tx, 4.4, tz, 1.0]);
};

export const campKit: Kit = {
  scenes: { campsite, canoe, lanternPosts, hammock, woodpile: (c) => BUILD.logPile(c), firePit: (c) => BUILD.firePit(c) },
  centre,
  dressing: false,
};
