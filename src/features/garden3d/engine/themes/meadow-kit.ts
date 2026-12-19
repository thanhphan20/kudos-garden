/* eslint-disable */
// @ts-nocheck
// The meadow island: open flowers, butterflies and lazy afternoons. Centrepiece: a maypole with ribbons.
import { ball, box, cyl, merge } from "../kit";
import { BUILD, flowers, patch } from "../vignettes";
import { WILD_HEX, beehives, tree, wildflower } from "../scenery";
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
  },
  centre,
};
