/* eslint-disable */
// @ts-nocheck
// The meadow island: open flowers, butterflies and lazy afternoons. Centrepiece: a maypole with ribbons.
import { ball, box, cone, cyl, merge } from "../kit";
import { BUILD, flowers, patch } from "../vignettes";
import { WILD_HEX, beehives, boulder, mushroom, tree, wildflower } from "../scenery";
import { FACE, cord, light, ribbon } from "./kit-bits";
import type { Kit } from "./kits";

const H = Math.SQRT1_2;
// a butterfly: two wings, seen from the camera, with a dark body
const butterfly = (S, x, y, z, hex, s = 1) => {
  for (const d of [-1, 1]) ribbon(S, [x, y, z, x + d * H * 0.16 * s, y + 0.07 * s, z - d * H * 0.16 * s], 0.13 * s, hex, x * 13 + d);
  cord(S, [x, y - 0.05 * s, z, x, y + 0.06 * s, z], 0.04 * s);
};

const wildBeds = ({ S, P, at, block, rng }) => {
  const cols = [rng.pick(WILD_HEX), rng.pick(WILD_HEX), '#ffffff'];
  flowers(P, at, 30, 0, 2.3, cols, rng, 0.8);
  for (let i = 0; i < 4; i++) { const [x, z] = at(rng.f() * 3 - 1.5, rng.f() * 3 - 1.5); butterfly(S, x, 0.9 + rng.f() * 0.9, z, rng.pick(['#f79cb3', '#ffd640', '#4b80e6', '#ff9e1c']), 1 + rng.f() * 0.5); }
};

const ropeSwing = ({ S, P, Tr, at, block, rng }) => {
  const [tx, tz] = at(-0.4, -0.5);
  tree(Tr, 'round', tx, tz, 0.95, rng); block(-0.4, -0.5, 0.45);
  const [ax, az] = at(0.55, -0.3), [bx, bz] = at(0.95, -0.3);
  cord(S, [ax, 2.4, az, ax, 0.55, az], 0.03, 'kraft'); cord(S, [bx, 2.4, bz, bx, 0.55, bz], 0.03, 'kraft');
  const [mx, mz] = at(0.75, -0.3);
  S.addStatic(box(0.7, 0.06, 0.26, { x: mx, y: 0.5, z: mz, ry: FACE }), 'wood');
  block(0.75, -0.3, 0.5);
  flowers(P, at, 12, 0.8, 2.4, WILD_HEX, rng, 0.6);
};

const kiteStand = ({ S, P, at, block, rng }) => {
  const [px, pz] = at(-0.8, 0.5), [kx, kz] = at(0.8, -0.3);
  S.addStatic(cyl(0.05, 1.8, { x: px, z: pz }, 6), 'wood');
  S.addStatic(box(0.9, 0.08, 0.5, { x: px, z: pz, ry: FACE }), 'wood');
  block(-0.8, 0.5, 0.45);
  cord(S, [px, 1.7, pz, (px + kx) / 2, 2.3, (pz + kz) / 2, kx, 3.1, kz], 0.02);
  const k = [[0.16, 0.3], [0.3, 0.16], [0.4, 0.0], [0.3, -0.16], [0.16, -0.3], [0.05, -0.45]];
  k.forEach(([w, dy], i) => { const [ax, az] = at(0.8 - w, -0.3), [bx, bz] = at(0.8 + w, -0.3); ribbon(S, [ax, 3.4 + dy, az, bx, 3.4 + dy, bz], 0.13, i % 2 ? '#ff6f61' : '#ffd640', i); });
  const tail = [kx, 2.85, kz]; for (let i = 1; i <= 4; i++) tail.push(kx + (i % 2 ? 0.12 : -0.12) * H, 2.85 - i * 0.22, kz + (i % 2 ? -0.12 : 0.12) * H);
  cord(S, tail, 0.02);
  flowers(P, at, 14, 1.0, 2.4, WILD_HEX, rng, 0.6);
};

const hiveField = ({ S, P, Tr, x, z, at, block, rng }) => {
  const [hx, hz] = at(-1.0, 0.2);
  beehives(S, hx, hz, rng); block(0, 0.2, 1.6);
  const [tx, tz] = at(0.2, -1.5); tree(Tr, 'blossom', tx, tz, 0.6, rng); block(0.2, -1.5, 0.3);
  flowers(P, at, 22, 1.0, 2.5, ['#b590ec', '#ffffff', '#ffd640'], rng, 0.7);
  for (let i = 0; i < 3; i++) { const [bx, bz] = at(-0.4 + i * 0.8, 1.0 + (i % 2) * 0.5); butterfly(S, bx, 0.7 + i * 0.3, bz, '#ffd640', 0.8); }
};

// ---- more scenes
const sheep = (S, x, z, ry = 0) => {
  S.addStatic(ball(0.38, { x, y: 0.5, z, sx: 1.3, sy: 0.85, ry }, 10, 7), 'card');
  S.addStatic(ball(0.15, { x: x + Math.cos(ry) * 0.5, y: 0.55, z: z - Math.sin(ry) * 0.5 }, 8, 6), 'graphite');
  const legs = [];
  for (const [a, b] of [[-0.2, -0.12], [-0.2, 0.12], [0.2, -0.12], [0.2, 0.12]]) legs.push(cyl(0.035, 0.3, { x: x + Math.cos(ry) * a - Math.sin(ry) * b, z: z - Math.sin(ry) * a - Math.cos(ry) * b }, 5));
  S.addStatic(merge(legs), 'graphite');
};
const haycock = (S, x, z, s = 1) => S.addStatic(cone(0.55 * s, 1.0 * s, { x, z }, 9), 'butter');
const red = ['#e0442f', '#ff6f61', '#e0442f'];

const hayMeadow = ({ S, P, at, block, rng }) => {
  flowers(P, at, 22, 0, 2.5, ['#ffd640', '#fff4d8', '#d9a63a'], rng, 0.7);
  for (const [u, v, k] of [[-1.2, -0.7, 1], [0.2, -1.1, 0.85], [1.2, 0.3, 1.1]]) { const [x, z] = at(u, v); haycock(S, x, z, k); block(u, v, 0.55 * k); }
  const [sx, sz] = at(-0.5, 0.9);   // a scythe leaning on a post
  S.addStatic(cyl(0.035, 1.9, { x: sx, z: sz, rz: 0.12 }, 6), 'wood');
  S.addStatic(box(0.6, 0.04, 0.06, { x: sx - 0.1, y: 1.8, z: sz, ry: FACE, rz: 0.2 }), 'graphite');
  block(-0.5, 0.9, 0.3);
  for (let i = 0; i < 20; i++) { const a = rng.f() * 3, [x, z] = at(rng.f() * 4 - 2, rng.f() * 3.4 - 1.7); ribbon(S, [x, 0.03, z, x + Math.cos(a) * 0.3, 0.04, z + Math.sin(a) * 0.3], 0.05, '#d9a63a', i); }
};

const birdHide = ({ S, P, Tr, at, block, rng }) => {
  const [x, z] = at(0, -0.4);
  S.addStatic(box(2.0, 1.5, 1.3, { x, z, ry: FACE }), 'wood');
  S.addStatic(box(2.3, 0.1, 1.6, { x, y: 1.5, z, ry: FACE }), 'kraft');
  const [wx, wz] = at(0, 0.27); S.addStatic(box(1.3, 0.2, 0.05, { x: wx, y: 1.0, z: wz, ry: FACE }), 'graphite');
  block(0, -0.4, 1.3);
  const [tx, tz] = at(1.6, -1.2); tree(Tr, 'birch', tx, tz, 0.7, rng); block(1.6, -1.2, 0.3);
  const [bx, bz] = at(-1.4, 1.0); S.addStatic(cyl(0.03, 0.9, { x: bx, z: bz }, 6), 'wood'); S.addStatic(box(0.45, 0.2, 0.3, { x: bx, y: 0.9, z: bz, ry: FACE }), 'wood'); block(-1.4, 1.0, 0.3);
  flowers(P, at, 16, 1.2, 2.5, WILD_HEX, rng, 0.6);
  const [yx, yz] = at(1.0, 1.0); butterfly(S, yx, 1.2, yz, '#ffd640', 0.9);
};

const stoneStile = ({ S, P, at, block, rng }) => {
  const stones = [];
  for (let i = 0; i < 9; i++) { const u = -2.2 + i * 0.55; for (let k = 0; k < 2 - (i % 2); k++) { const [x, z] = at(u, -0.5); stones.push(ball(0.3, { x, y: 0.2 + k * 0.28, z, sx: 1.2, sy: 0.55, ry: i }, 8, 6)); } }
  S.addStatic(merge(stones), 'stone'); block(-0.1, -0.5, 2.2);
  const [a, b] = at(0.2, -0.5), [c, d] = at(0.2, 0.1);
  S.addStatic(box(0.5, 0.1, 0.4, { x: a, y: 0.55, z: b, ry: FACE }), 'wood'); S.addStatic(box(0.5, 0.1, 0.4, { x: c, y: 0.28, z: d, ry: FACE }), 'wood');
  const [px, pz] = at(-0.9, 1.2); S.addStatic(cyl(0.2, 0.3, { x: px, z: pz }, 8), 'stone'); block(-0.9, 1.2, 0.3);
  flowers(P, at, 16, 0.9, 2.5, WILD_HEX, rng, 0.6);
};

const sheepPair = ({ S, P, Tr, at, block, rng }) => {
  const [a, b] = at(-0.7, 0.2), [c, d] = at(0.9, -0.3);
  sheep(S, a, b, 0.5); sheep(S, c, d, 2.8); block(-0.7, 0.2, 0.55); block(0.9, -0.3, 0.55);
  const [tx, tz] = at(0.2, -1.6); tree(Tr, 'round', tx, tz, 0.7, rng); block(0.2, -1.6, 0.35);
  flowers(P, at, 16, 1.0, 2.5, ['#ffffff', '#ffd640'], rng, 0.5);
};

const poppyField = ({ S, P, at, block, rng }) => {
  flowers(P, at, 26, 0, 2.5, red, rng, 0.75);
  flowers(P, at, 8, 0, 2.5, ['#4b80e6', '#ffffff'], rng, 0.7);
  for (let i = 0; i < 3; i++) { const [x, z] = at(rng.f() * 3 - 1.5, rng.f() * 3 - 1.5); butterfly(S, x, 0.8 + i * 0.3, z, '#ffffff', 0.9); }
  const [x, z] = at(1.4, 1.2); boulder(S, x, z, 0.35, rng); block(1.4, 1.2, 0.35);
};

const butterflyGarden = ({ S, P, at, block, rng }) => {
  flowers(P, at, 22, 0.4, 2.4, ['#b590ec', '#ff9e1c', '#f79cb3'], rng, 0.8);
  const [x, z] = at(0, 0); S.addStatic(cyl(0.3, 0.5, { x, z }, 8, 0.4), 'stone'); S.addStatic(cyl(0.34, 0.05, { x, y: 0.5, z }, 10), 'sky'); block(0, 0, 0.45);
  for (let i = 0; i < 6; i++) { const [bx, bz] = at(rng.f() * 3.6 - 1.8, rng.f() * 3.2 - 1.6); butterfly(S, bx, 0.7 + rng.f() * 0.9, bz, rng.pick(['#f79cb3', '#ffd640', '#4b80e6', '#ff9e1c']), 1 + rng.f() * 0.5); }
};

// ---- props, each within 1 m
const PROPS = [
  ({ P, x, z, rng }) => { for (let i = 0; i < 9; i++) wildflower(P, x + (rng.f() - 0.5) * 0.9, z + (rng.f() - 0.5) * 0.9, 0.4 + rng.f() * 0.4, rng.pick(WILD_HEX), rng); },
  ({ S, x, z, rng }) => butterfly(S, x, 0.9 + rng.f() * 0.3, z, rng.pick(['#f79cb3', '#ffd640', '#4b80e6']), 1.2),
  ({ S, x, z, rng }) => { for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; mushroom(S, x + Math.cos(a) * 0.5, z + Math.sin(a) * 0.5, 1 + rng.f() * 0.5, i % 2 ? 'red' : 'card'); } },
  ({ S, x, z, block }) => { S.addStatic(cyl(0.05, 1.3, { x, z }, 6), 'wood'); S.addStatic(box(0.3, 0.3, 0.26, { x, y: 1.3, z, ry: FACE }), 'clay'); S.addStatic(cone(0.26, 0.2, { x, y: 1.6, z }, 4), 'graphite'); block(0, 0, 0.25); },
  ({ S, x, z, block }) => { for (const [y, r] of [[0.2, 0.3], [0.5, 0.22], [0.72, 0.15]]) S.addStatic(ball(r, { x, y, z, sy: 0.75 }, 8, 6), 'stone'); block(0, 0, 0.35); },
  ({ S, x, z, block }) => { S.addStatic(box(0.5, 0.45, 0.4, { x, z, ry: FACE }), 'butter'); S.addStatic(box(0.56, 0.06, 0.46, { x, y: 0.45, z, ry: FACE }), 'kraft'); S.addStatic(ball(0.04, { x: x + 0.1, y: 0.2, z: z + 0.1 }, 5, 4), 'graphite'); block(0, 0, 0.35); },
  ({ P, x, z, rng }) => { for (let i = 0; i < 8; i++) wildflower(P, x + (rng.f() - 0.5) * 0.8, z + (rng.f() - 0.5) * 0.8, 0.2 + rng.f() * 0.2, '#ffd640', rng); },
  ({ S, x, z, block }) => { S.addStatic(cyl(0.04, 1.2, { x, z }, 6), 'wood'); S.addStatic(merge([cyl(0.3, 0.04, { x, y: 1.2, z }, 12), cyl(0.17, 0.14, { x, y: 1.2, z }, 10, 0.14)]), 'mustard'); block(0, 0, 0.2); },
  ({ S, P, x, z, rng, block }) => { S.addStatic(cyl(0.07, 0.4, { x, z }, 6), 'wood'); for (let i = 0; i < 6; i++) wildflower(P, x + (rng.f() - 0.5) * 0.7, z + (rng.f() - 0.5) * 0.7, 0.5, '#ffffff', rng); block(0, 0, 0.2); },
];

// ---- features
const sunflowerField = ({ S, P, at, block, rng }) => {
  const stems = [], discs = [], hearts = [];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
    const u = -3.4 + i * 1.35 + (rng.f() - 0.5) * 0.4, v = -2.4 + j * 1.55 + (rng.f() - 0.5) * 0.3, [x, z] = at(u, v), h = 1.4 + rng.f() * 0.6;
    stems.push(cyl(0.035, h, { x, z }, 5));
    discs.push(ball(0.26, { x, y: h, z, sy: 0.45, rx: 0.4 }, 9, 6)); hearts.push(ball(0.13, { x: x + 0.05, y: h + 0.02, z: z + 0.06, sy: 0.6 }, 7, 5));
  }
  S.addStatic(merge(stems), 'moss'); S.addStatic(merge(discs), 'mustard'); S.addStatic(merge(hearts), 'bark');
  block(0, 0, 3.8);
  flowers(P, at, 10, 3.4, 4.5, WILD_HEX, rng, 0.5);
};
const lavenderRows = ({ S, P, at, block, rng }) => {
  for (let r = 0; r < 4; r++) for (let i = 0; i < 8; i++) { const [x, z] = at(-3.2 + i * 0.9, -2.4 + r * 1.6); for (let k = 0; k < 3; k++) wildflower(P, x + (k - 1) * 0.12, z + (rng.f() - 0.5) * 0.15, 0.55 + rng.f() * 0.2, '#b590ec', rng); }
  for (let r = 0; r < 4; r++) { const [x, z] = at(0, -2.4 + r * 1.6); S.addStatic(box(7.2, 0.06, 0.5, { x, z, ry: FACE }), 'moss'); }
  block(0, 0, 3.6);
  const [bx, bz] = at(3.4, 2.4); beehives(S, bx, bz, rng); block(3.4, 2.4, 0.9);
  for (let i = 0; i < 4; i++) { const [x, z] = at(rng.f() * 6 - 3, rng.f() * 5 - 2.5); butterfly(S, x, 0.8 + rng.f() * 0.6, z, '#ffd640', 1); }
};
const hillTree = ({ S, P, Tr, at, block, rng }) => {
  const [x, z] = at(0, 0);
  S.addStatic(ball(3.4, { x, y: -0.45, z, sy: 0.3 }, 14, 8), 'grass'); block(0, 0, 2.6);
  const [tx, tz] = at(0.2, -0.2); tree(Tr, 'round', tx, tz, 1.15, rng); block(0.2, -0.2, 0.5);
  flowers(P, at, 18, 0.8, 3.4, WILD_HEX, rng, 0.6);
  for (let i = 0; i < 6; i++) { const a = rng.f() * 6.28, [gx, gz] = at(Math.cos(a) * 3.8, Math.sin(a) * 3.2); boulder(S, gx, gz, 0.2 + rng.f() * 0.15, rng); }
};
const pondMeadow = ({ S, P, at, block, rng }) => {
  patch(S, at, 'water', 2.4, rng); block(0, 0, 2.2);
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28, [x, z] = at(Math.cos(a) * 2.7, Math.sin(a) * 2.5); for (let k = 0; k < 3; k++) ribbon(S, [x + k * 0.08, 0, z, x + k * 0.08, 0.8 + rng.f() * 0.4, z], 0.05, '#6d9443', i * 3 + k); }
  for (let i = 0; i < 4; i++) { const [x, z] = at(rng.f() * 4 - 2, rng.f() * 4 - 2), y = 0.7 + rng.f() * 0.5; ribbon(S, [x, y, z, x + H * 0.4, y, z - H * 0.4], 0.05, '#2f9fb8', i); for (const d of [-1, 1]) ribbon(S, [x + H * 0.2, y, z - H * 0.2, x + H * 0.2 + d * H * 0.2, y + 0.06, z - H * 0.2 + d * H * 0.2], 0.07, '#cfe8f5', i + d); }
  flowers(P, at, 20, 2.9, 4.4, WILD_HEX, rng, 0.6);
};

// A maypole with a ribbon from its crown for each of the team's colours, dancers' wreath round its foot. Every few
// thanks add a ribbon; lanterns hang from the crown.
const centre = (T, { colour, thanks, g, rng }) => {
  const top = 6.3 * g, pale = light(colour, 0.5);
  T.addStatic(cyl(1.75, 0.12, {}, 24), 'oat');
  T.addStatic(cyl(0.16 * g, top, {}, 10, 0.1 * g), 'wood');
  T.addStatic(merge([ball(0.45 * g, { y: top, sy: 0.7 }, 12, 8), cyl(0.9 * g, 0.08, { y: top - 0.25 }, 16)]), 'mustard');
  const n = 8 + Math.min(8, Math.floor(thanks / 8));
  for (let i = 0; i < n; i++) {
    const a0 = i / n * Math.PI * 2, pts = [], lean = i % 2 ? 1 : -1;
    for (let k = 0; k <= 14; k++) { const t = k / 14, a = a0 + lean * t * 1.7, r = 0.5 + t * 1.5 * (0.85 + (i % 3) * 0.08); pts.push(Math.cos(a) * r, top - 0.3 - t * (top - 0.55) + Math.sin(t * Math.PI) * 0.35, Math.sin(a) * r); }
    ribbon(T, pts, 0.15, i % 3 === 0 ? pale : i % 3 === 1 ? colour : '#fff4d8', i);
  }
  for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, d = 1.35 + (i % 2) * 0.25; wildflower(T, Math.cos(a) * d, Math.sin(a) * d, 0.3 + rng.f() * 0.3, i % 3 ? WILD_HEX[i % WILD_HEX.length] : colour, rng); }
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + 0.5, x = Math.cos(a) * 1.05 * g, z = Math.sin(a) * 1.05 * g, y = top - 0.9;
    cord(T, [x * 0.9, top - 0.3, z * 0.9, x, y + 0.17, z]);
    T.addStatic(ball(0.17, { x, y, z, sy: 1.15 }, 9, 7), 'butter'); T.glows.push([x, y, z, 1.1]);
  }
};

export const meadowKit: Kit = {
  scenes: {
    wildBeds, ropeSwing, kiteStand, hiveField,
    picnic: (c) => BUILD.picnic(c),
    wildflowers: (c) => BUILD.wildflowers(c),
    hayMeadow, birdHide, stoneStile, sheepPair, poppyField, butterflyGarden,
  },
  props: PROPS,
  features: { sunflowerField, lavenderRows, hillTree, pondMeadow },
  centre,
};
