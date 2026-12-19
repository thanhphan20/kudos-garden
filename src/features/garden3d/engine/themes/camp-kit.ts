/* eslint-disable */
// @ts-nocheck
// The camp island: tents, fires and woodcraft. Centrepiece: a big bonfire ringed with log seats, and a pennant totem.
import { ball, box, boxC, cone, cyl, gable, merge } from "../kit";
import { BUILD, flowers, log, patch } from "../vignettes";
import { boulder, tree } from "../scenery";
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

// ---- more scenes
const tent = (S, x, z, style, w = 2.0, d = 2.2) => { S.addStatic(gable(x, z, w, d, 0, 1.5, 'z', 0), style); S.addStatic(boxC(0.6, 0.9, 0.05, { x, y: 0.45, z: z + d / 2 + 0.02 }), 'graphite'); };
const bike = (S, x, z, ry, style = 'red') => {
  const r = [];
  for (const d of [-0.45, 0.45]) r.push(cyl(0.3, 0.04, { x: x + Math.cos(ry) * d, y: 0.3, z: z - Math.sin(ry) * d, rz: Math.PI / 2, ry: ry + Math.PI / 2 }, 12));
  S.addStatic(merge(r), 'graphite');
  S.addStatic(box(0.9, 0.05, 0.05, { x, y: 0.55, z, ry }), style);
};

const rangerTower = ({ S, P, at, block, rng }) => {
  const legs = [];
  for (const [u, v] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) { const [x, z] = at(u, v); legs.push(cyl(0.09, 3.0, { x, z, rz: 0 }, 6)); }
  S.addStatic(merge(legs), 'wood');
  const [x, z] = at(0, 0);
  S.addStatic(box(2.0, 0.12, 2.0, { x, y: 2.9, z, ry: FACE }), 'plank');
  S.addStatic(box(1.6, 0.9, 1.6, { x, y: 3.0, z, ry: FACE }), 'wood');
  S.addStatic(gable(x, z, 1.8, 1.8, 3.9, 0.7, 'z', 0.25), 'clay');
  for (let i = 0; i < 9; i++) { const [lx, lz] = at(1.0 + i * 0.01, 0.9 - i * 0.2); S.addStatic(box(0.35, 0.05, 0.08, { x: lx, y: 0.3 + i * 0.3, z: lz, ry: FACE }), 'wood'); }
  block(0, 0, 1.4);
  flowers(P, at, 8, 1.9, 2.6, ['#ffffff', '#ffd640'], rng, 0.45);
};

const fishingSpot = ({ S, P, at, block, rng }) => {
  patch(S, at, 'water', 1.9, rng); block(0, -0.6, 1.5);
  const [x, z] = at(0.2, 1.7); stump(S, x, z); block(0.2, 1.7, 0.4);
  const [rx, rz] = at(0, 1.5); S.addStatic(cyl(0.025, 1.9, { x: rx, y: 0.4, z: rz, rx: -0.9 }, 5), 'wood');
  const [bx, bz] = at(0, 0.3); cord(S, [rx, 1.6, rz - 0.5, rx, 1.4, (rz + bz) / 2, bx, 0.05, bz], 0.012);
  S.addStatic(ball(0.05, { x: bx, y: 0.05, z: bz }, 6, 4), 'red');
  const [px, pz] = at(-1.2, 1.4); S.addStatic(cyl(0.18, 0.3, { x: px, z: pz }, 8, 0.15), 'sky'); block(-1.2, 1.4, 0.25);
  flowers(P, at, 8, 2.2, 2.7, ['#ffffff', '#4b80e6'], rng, 0.5);
};

const tentPair = ({ S, P, at, block, rng }) => {
  const [a, b] = at(-1.3, -0.4), [c, d] = at(1.3, -0.4);
  tent(S, a, b, 'sage', 1.9, 2.1); tent(S, c, d, 'clay', 1.9, 2.1); block(-1.3, -0.4, 1.2); block(1.3, -0.4, 1.2);
  const pts = [a, 1.7, b + 1.4, c, 1.7, d + 1.4];
  for (const [x, z] of [[a, b + 1.4], [c, d + 1.4]]) S.addStatic(cyl(0.035, 1.8, { x, z }, 5), 'wood');
  cord(S, [a, 1.7, b + 1.4, (a + c) / 2, 1.45, (b + d) / 2 + 1.4, c, 1.7, d + 1.4], 0.02);
  for (let i = 1; i < 4; i++) { const t = i / 4, x = a + (c - a) * t, z = b + 1.4 + (d - b) * t; S.addStatic(box(0.2, 0.3, 0.03, { x, y: 1.35 - Math.sin(t * Math.PI) * 0.2, z, ry: FACE }), i % 2 ? 'mustard' : 'card'); }
  flowers(P, at, 8, 2.2, 2.7, ['#ffffff', '#ffd640'], rng, 0.45);
};

const bikeRack = ({ S, P, at, block, rng }) => {
  const [x, z] = at(0, 0);
  S.addStatic(box(2.0, 0.08, 0.1, { x, y: 0.25, z, ry: FACE }), 'graphite'); S.addStatic(box(2.0, 0.08, 0.1, { x, y: 0.55, z, ry: FACE }), 'graphite');
  const [a, b] = at(-0.5, 0.2), [c, d] = at(0.5, 0.2); bike(S, a, b, FACE + 1.4, 'red'); bike(S, c, d, FACE + 1.7, 'sky');
  block(0, 0.1, 1.4);
  const [hx, hz] = at(1.7, 0.9); S.addStatic(ball(0.17, { x: hx, y: 0.17, z: hz, sy: 0.7 }, 8, 6), 'mustard'); block(1.7, 0.9, 0.2);
  flowers(P, at, 8, 1.9, 2.6, ['#ffffff', '#ffd640'], rng, 0.45);
};

const mapSign = ({ S, P, Tr, at, block, rng }) => {
  const [x, z] = at(0, 0);
  S.addStatic(cyl(0.07, 2.4, { x, z }, 6), 'wood');
  [[1.7, 0.7, 'mustard'], [1.4, -0.5, 'clay'], [1.9, 0.0, 'sky']].forEach(([y, turn, st], i) => S.addStatic(box(1.0, 0.24, 0.05, { x, y: y - i * 0.3, z, ry: FACE + turn }), st));
  const [mx, mz] = at(-1.4, 0.6); S.addStatic(box(1.0, 0.6, 0.06, { x: mx, y: 1.0, z: mz, ry: FACE }), 'kraft');
  for (const d of [-0.4, 0.4]) { const [px, pz] = at(-1.4 + d, 0.6); S.addStatic(cyl(0.04, 1.1, { x: px, z: pz }, 5), 'wood'); }
  cord(S, [mx - 0.3, 1.15, mz, mx, 1.0, mz, mx + 0.25, 0.9, mz], 0.02, 'clay');
  block(0, 0, 0.3); block(-1.4, 0.6, 0.7);
  const [tx, tz] = at(1.5, -1.3); tree(Tr, 'pine', tx, tz, 0.6, rng); block(1.5, -1.3, 0.3);
  flowers(P, at, 8, 1.9, 2.6, ['#ffffff', '#ffd640'], rng, 0.45);
};

const outdoorKitchen = ({ S, P, at, block, rng, lights, scale }) => {
  const [x, z] = at(0, -0.2);
  S.addStatic(box(2.0, 0.08, 0.8, { x, y: 0.8, z, ry: FACE }), 'wood');
  const legs = [];
  for (const [u, v] of [[-0.9, -0.5], [0.9, -0.5], [-0.9, 0.1], [0.9, 0.1]]) { const [lx, lz] = at(u, v); legs.push(cyl(0.05, 0.8, { x: lx, z: lz }, 6)); }
  S.addStatic(merge(legs), 'wood'); block(0, -0.2, 1.2);
  const [sx, sz] = at(-0.5, -0.2); S.addStatic(box(0.6, 0.18, 0.4, { x: sx, y: 0.88, z: sz, ry: FACE }), 'graphite');
  S.addStatic(cyl(0.2, 0.25, { x: sx, y: 1.06, z: sz }, 10, 0.2), 'stone');
  const [px, pz] = at(0.5, -0.2); S.addStatic(cyl(0.12, 0.2, { x: px, y: 0.88, z: pz }, 8), 'card'); S.addStatic(cyl(0.1, 0.1, { x: px + 0.3, y: 0.88, z: pz }, 8), 'clay');
  const [fx, fz] = at(0, 1.5); S.addStatic(merge([0, 1, 2].map(i => cyl(0.07, 0.8, { x: fx, y: 0.05, z: fz, rz: 0.75, ry: i * 2.1 }, 6))), 'bark');
  lights.fires.push([fx, 0.08 * scale, fz, scale * 0.8]); block(0, 1.5, 0.5);
  const [ax, az] = at(1.6, 1.0); stump(S, ax, az); block(1.6, 1.0, 0.35);
  flowers(P, at, 6, 2.2, 2.7, ['#ffffff', '#ffd640'], rng, 0.45);
};

// ---- props, each within 1 m
const PROPS = [
  ({ S, x, z, lights, scale }) => { S.addStatic(box(0.22, 0.1, 0.22, { x, z, ry: FACE }), 'graphite'); S.addStatic(ball(0.15, { x, y: 0.28, z, sy: 1.2 }, 8, 6), 'butter'); S.addStatic(box(0.22, 0.05, 0.22, { x, y: 0.5, z, ry: FACE }), 'graphite'); lights.bulbs.push([x, 0.3 * scale, z, 0.8 * scale, 0.8]); },
  ({ S, x, z, block }) => { S.addStatic(box(0.5, 0.6, 0.3, { x, z, ry: FACE }), 'mustard'); S.addStatic(box(0.4, 0.25, 0.32, { x, y: 0.1, z, ry: FACE }), 'clay'); S.addStatic(box(0.42, 0.06, 0.34, { x, y: 0.6, z, ry: FACE }), 'graphite'); block(0, 0, 0.35); },
  ({ S, x, z, block }) => { stump(S, x, z); block(0, 0, 0.35); },
  ({ S, x, z, block }) => { S.addStatic(cyl(0.38, 0.5, { x, z }, 12, 0.34), 'bark'); S.addStatic(cyl(0.3, 0.03, { x, y: 0.5, z }, 12), 'oat'); S.addStatic(cyl(0.04, 0.8, { x, y: 0.6, z, rz: -0.8 }, 6), 'wood'); S.addStatic(box(0.12, 0.3, 0.08, { x, y: 0.5, z, rz: -0.8 }), 'graphite'); block(0, 0, 0.45); },
  ({ S, x, z, rng, block }) => { const st = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; st.push(ball(0.15, { x: x + Math.cos(a) * 0.5, y: 0.1, z: z + Math.sin(a) * 0.5, sy: 0.7 }, 7, 5)); } S.addStatic(merge(st), 'stone'); S.addStatic(cyl(0.38, 0.03, { x, z }, 12), 'graphite'); block(0, 0, 0.6); },
  ({ S, x, z }) => { S.addStatic(cyl(0.03, 1.1, { x, z, rz: 1.1 }, 5), 'wood'); S.addStatic(ball(0.12, { x: x + 0.45, y: 0.55, z, sx: 0.5, sy: 1.4, rz: 0.3 }, 7, 5), 'sky'); },
  ({ S, x, z, block }) => { const b = []; for (let i = 0; i < 6; i++) b.push(cyl(0.08, 0.6, { x: x + (i % 3) * 0.17 - 0.17, y: 0.08 + Math.floor(i / 3) * 0.14, z, rz: Math.PI / 2 }, 6)); S.addStatic(merge(b), 'bark'); cord(S, [x - 0.1, 0.35, z, x + 0.1, 0.1, z], 0.02, 'kraft'); block(0, 0, 0.35); },
  ({ S, x, z, rng }) => { const st = []; for (const a of [0, 2.1, 4.2]) st.push(ball(0.13, { x: x + Math.cos(a) * 0.28, y: 0.1, z: z + Math.sin(a) * 0.28, sy: 0.7 }, 7, 5)); S.addStatic(merge(st), 'stone'); S.addStatic(ball(0.17, { x, y: 0.3, z, sy: 0.9 }, 8, 6), 'graphite'); S.addStatic(cone(0.1, 0.12, { x, y: 0.44, z }, 6), 'graphite'); },
  ({ S, x, z }) => { S.addStatic(cyl(0.08, 0.12, { x, z }, 8), 'card'); S.addStatic(cyl(0.02, 0.03, { x: x + 0.09, y: 0.06, z }, 5), 'graphite'); },
];

// ---- features
const pineForestTents = ({ S, P, Tr, at, block, rng, lights, scale }) => {
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + rng.f() * 0.3, d = 3.2 + rng.f() * 0.9, u = Math.cos(a) * d, v = Math.sin(a) * d, [x, z] = at(u, v); tree(Tr, 'pine', x, z, 0.75 + rng.f() * 0.25, rng); block(u, v, 0.45); }
  const [a, b] = at(-1.2, -0.9), [c, d] = at(1.3, -1.0);
  tent(S, a, b, 'clay', 1.9, 2.1); tent(S, c, d, 'sage', 1.9, 2.1); block(-1.2, -0.9, 1.2); block(1.3, -1.0, 1.2);
  const [fx, fz] = at(0, 1.2);
  S.addStatic(merge([0, 1, 2].map(i => cyl(0.07, 0.8, { x: fx, y: 0.05, z: fz, rz: 0.75, ry: i * 2.1 }, 6))), 'bark');
  S.addStatic(merge(Array.from({ length: 7 }, (_, i) => ball(0.14, { x: fx + Math.cos(i * 0.9) * 0.5, y: 0.08, z: fz + Math.sin(i * 0.9) * 0.5, sy: 0.7 }, 7, 5))), 'stone');
  lights.fires.push([fx, 0.08 * scale, fz, scale]); block(0, 1.2, 0.7);
  for (const u of [-1.3, 1.3]) { const [x, z] = at(u, 1.3); stump(S, x, z); block(u, 1.3, 0.35); }
  flowers(P, at, 10, 1.5, 3.5, ['#ffffff', '#ffd640'], rng, 0.4);
};
const lakeShore = ({ S, P, at, block, rng }) => {
  patch(S, at, 'water', 3.4, rng); block(0, -0.8, 2.8);
  const planks = [];
  for (let i = 0; i < 6; i++) { const [x, z] = at(-0.4, 3.2 - i * 0.55); planks.push(box(1.1, 0.06, 0.4, { x, y: 0.35, z, ry: FACE })); }
  S.addStatic(merge(planks), 'plank');
  for (const [a, k] of [[-2.2, 0], [1.8, 1]]) { const [x, z] = at(a, 2.6); S.addStatic(ball(0.5, { x, y: 0.2, z, sx: 3.0, sy: 0.4, sz: 0.9, ry: FACE + 1.2 }, 12, 6), k ? 'red' : 'mustard'); block(a, 2.6, 0.9); }
  const [px, pz] = at(2.4, 3.3); S.addStatic(cyl(0.03, 1.4, { x: px, z: pz, rx: 0.1 }, 5), 'wood');
  for (let i = 0; i < 7; i++) { const a = 0.4 + i * 0.45, [x, z] = at(Math.cos(a) * 3.8 - 0.2, Math.sin(a) * 3.6 - 0.8); ribbon(S, [x, 0, z, x, 0.8, z], 0.05, '#6d9443', i); boulder(S, x + 0.3, z, 0.15, rng); }
  flowers(P, at, 8, 3.7, 4.5, ['#ffffff', '#4b80e6'], rng, 0.4);
};
const ropeCourse = ({ S, at, block, rng }) => {
  const ps = [[-3, -1.2], [-1, -1.2], [1, -1.2], [3, -1.2]], tops = [];
  for (const [u, v] of ps) { const [x, z] = at(u, v); S.addStatic(cyl(0.13, 2.6, { x, z }, 7, 0.1), 'bark'); tops.push([x, z]); block(u, v, 0.3); }
  for (let i = 0; i < 3; i++) {
    const [a, b] = tops[i], [c, d] = tops[i + 1];
    cord(S, [a, 1.9, b, (a + c) / 2, 1.5 - i * 0.05, (b + d) / 2, c, 1.9, d], 0.04, 'kraft');
    cord(S, [a, 2.5, b, c, 2.5, d], 0.03, 'kraft');
    for (let k = 1; k < 4; k++) { const t = k / 4, x = a + (c - a) * t, z = b + (d - b) * t; cord(S, [x, 2.5, z, x, 1.5, z], 0.02, 'kraft'); }
  }
  const [px, pz] = at(-3, 1.6); S.addStatic(box(1.4, 0.12, 1.4, { x: px, y: 1.6, z: pz, ry: FACE }), 'plank'); for (const [u, v] of [[-3.5, 1.1], [-2.5, 2.1]]) { const [x, z] = at(u, v); S.addStatic(cyl(0.08, 1.6, { x, z }, 6), 'wood'); }
  block(-3, 1.6, 0.9);
  for (let i = 0; i < 5; i++) { const [x, z] = at(-1.2 + i * 1.2, 2.2 + (i % 2) * 0.4); S.addStatic(cyl(0.25, 0.25 + (i % 3) * 0.12, { x, z }, 9), 'bark'); block(-1.2 + i * 1.2, 2.2, 0.28); }
};
const lookoutRock = ({ S, P, Tr, at, block, rng }) => {
  const [x, z] = at(0, -0.4);
  S.addStatic(merge([ball(2.0, { x, y: 0.2, z, sy: 0.7, sx: 1.2 }, 12, 8), ball(1.3, { x: x + 0.3, y: 1.3, z: z - 0.2, sy: 0.7 }, 11, 7)]), 'stone'); block(0, -0.4, 2.0);
  S.addStatic(cyl(0.05, 3.0, { x: x + 0.3, y: 1.9, z: z - 0.2 }, 6), 'wood');
  S.addStatic(box(0.8, 0.5, 0.04, { x: x + 0.7, y: 4.4, z: z - 0.2, ry: FACE }), 'clay');
  for (let i = 0; i < 4; i++) { const a = 2.6 + i * 0.9, [bx, bz] = at(Math.cos(a) * 3.3, Math.sin(a) * 3.0 - 0.4); boulder(S, bx, bz, 0.3 + rng.f() * 0.3, rng); block(Math.cos(a) * 3.3, Math.sin(a) * 3.0 - 0.4, 0.4); }
  const [tx, tz] = at(-3.2, 2.2); tree(Tr, 'pine', tx, tz, 0.7, rng); block(-3.2, 2.2, 0.4);
  const [sx, sz] = at(1.8, 2.5); stump(S, sx, sz); block(1.8, 2.5, 0.35);
  flowers(P, at, 8, 3.2, 4.4, ['#ffffff', '#b590ec'], rng, 0.4);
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
  scenes: {
    campsite, canoe, lanternPosts, hammock, woodpile: (c) => BUILD.logPile(c), firePit: (c) => BUILD.firePit(c),
    rangerTower, fishingSpot, tentPair, bikeRack, mapSign, outdoorKitchen,
  },
  props: PROPS,
  features: { pineForestTents, lakeShore, ropeCourse, lookoutRock },
  centre,
  dressing: false,
};
