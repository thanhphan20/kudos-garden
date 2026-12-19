/* eslint-disable */
// @ts-nocheck
// The orchard island: fruit and the people who pick it. Centrepiece: a harvest cart heaped with a fruit pyramid.
import { ball, box, boxC, cone, cyl, gable, merge } from "../kit";
import { BUILD, flowers } from "../vignettes";
import { beehives, tree } from "../scenery";
import { FACE, bunting, cord, light } from "./kit-bits";
import type { Kit } from "./kits";

const FRUIT = ['red', 'red', 'mustard', 'clay', 'butter'];
const wheel = (S, x, z, r) => {
  S.addStatic(cyl(r, 0.07, { x, y: r, z, rz: Math.PI / 2, ry: -FACE }, 14), 'wood');
  S.addStatic(cyl(0.07, 0.1, { x, y: r, z, rz: Math.PI / 2, ry: -FACE }, 8), 'graphite');
};
const crate = (S, x, z, ry = FACE, y = 0) => S.addStatic(box(0.62, 0.3, 0.46, { x, y, z, ry }), 'wood');
// a small heap of fruit in one colour
const heap = (S, x, y, z, n, r, style, rng) => {
  const b = [];
  for (let i = 0; i < n; i++) b.push(ball(r, { x: x + (rng.f() - 0.5) * 0.36, y: y + (i % 3) * r * 0.8, z: z + (rng.f() - 0.5) * 0.26 }, 8, 6));
  S.addStatic(merge(b), style);
};

const ladderTree = ({ S, P, Tr, at, block, rng }) => {
  const [tx, tz] = at(0, -0.6);
  tree(Tr, 'fruit', tx, tz, 0.72, rng); block(0, -0.6, 0.4);
  // a ladder leant against the front of the crown
  const [lx, lz] = at(0.7, 0.2), rails = [];
  for (const d of [-0.2, 0.2]) { const [rx, rz] = at(0.7 + d, 0.2); rails.push(cyl(0.035, 2.5, { x: rx, z: rz, rx: -0.22, ry: FACE }, 6)); }
  S.addStatic(merge(rails), 'wood');
  const rungs = [];
  for (let i = 0; i < 6; i++) { const y = 0.35 + i * 0.36, o = 0.22 * y * Math.SQRT1_2; rungs.push(box(0.4, 0.03, 0.03, { x: lx - o, y, z: lz - o, ry: FACE })); };
  S.addStatic(merge(rungs), 'wood');
  block(0.7, 0.2, 0.4);
  for (const [u, v, up] of [[-0.9, 0.5, 0], [-0.9, 0.5, 0.3], [-1.45, 0.7, 0]]) { const [x, z] = at(u, v); crate(S, x, z, FACE, up); heap(S, x, up + 0.3, z, 7, 0.1, 'red', rng); }
  block(-1.1, 0.55, 0.6);
  flowers(P, at, 6, 1.9, 2.6, ['#ffffff', '#f79cb3'], rng, 0.45);
};

const ciderPress = ({ S, P, at, block, rng }) => {
  const [x, z] = at(0, -0.2);
  S.addStatic(box(1.3, 0.4, 1.3, { x, z, ry: FACE }), 'wood');
  S.addStatic(cyl(0.52, 0.5, { x, y: 0.4, z }, 14, 0.5), 'kraft');
  const posts = [];
  for (const d of [-0.62, 0.62]) { const [px, pz] = at(d, -0.2); posts.push(box(0.14, 1.9, 0.14, { x: px, z: pz, ry: FACE })); }
  S.addStatic(merge(posts), 'wood');
  const [bx, bz] = at(0, -0.2);
  S.addStatic(box(1.5, 0.16, 0.2, { x: bx, y: 1.9, z: bz, ry: FACE }), 'wood');
  S.addStatic(cyl(0.05, 1.5, { x: bx, y: 0.8, z: bz }, 6), 'graphite');                        // the screw
  S.addStatic(box(0.9, 0.06, 0.06, { x: bx, y: 1.45, z: bz, ry: FACE + 0.8 }), 'graphite');  // its bar
  block(0, -0.2, 0.9);
  const [px, pz] = at(1.4, 0.7), [ox, oz] = at(-1.4, 0.9);
  S.addStatic(cyl(0.38, 0.8, { x: px, z: pz }, 12, 0.34), 'wood');                              // barrel of cider
  S.addStatic(cyl(0.4, 0.06, { x: px, y: 0.4, z: pz }, 12), 'graphite');
  S.addStatic(cyl(0.2, 0.28, { x: ox, z: oz }, 10, 0.24), 'kraft'); heap(S, ox, 0.25, oz, 5, 0.09, 'red', rng);
  block(1.4, 0.7, 0.45);
  flowers(P, at, 5, 2.0, 2.6, ['#ffd640', '#ffffff'], rng, 0.45);
};

const appleCart = ({ S, P, at, block, rng }) => {
  const [x, z] = at(0, 0);
  S.addStatic(box(1.9, 0.5, 1.1, { x, y: 0.5, z, ry: FACE }), 'wood');
  for (const [d, e] of [[-0.6, -0.62], [0.6, -0.62], [-0.6, 0.62], [0.6, 0.62]]) { const [wx, wz] = at(d, e); wheel(S, wx, wz, 0.42); }
  const [sx, sz] = at(-2.0, 0.0);
  S.addStatic(box(1.5, 0.05, 0.05, { x: sx, y: 0.6, z: sz, ry: FACE }), 'wood');                // the shaft
  heap(S, x, 1.0, z, 18, 0.15, 'red', rng); heap(S, x, 1.05, z, 9, 0.14, 'mustard', rng);
  block(0, 0, 1.2);
  // fallen fruit
  for (const [u, v] of [[1.6, 1.0], [1.9, 0.7], [-0.6, 1.4]]) { const [ax, az] = at(u, v); S.addStatic(ball(0.1, { x: ax, y: 0.1, z: az }, 8, 6), 'red'); }
  flowers(P, at, 6, 1.9, 2.6, ['#ffffff', '#f79cb3'], rng, 0.45);
};

const hivesAmongTrees = ({ S, P, Tr, x, z, at, block, rng }) => {
  for (const [u, v] of [[-1.5, -0.7], [1.5, -0.7], [0, 1.2]]) { const [tx, tz] = at(u, v); tree(Tr, rng.pick(['fruit', 'blossom']), tx, tz, 0.55, rng); block(u, v, 0.3); }
  const [hx, hz] = at(-1.0, 0.3);
  beehives(S, hx, hz, rng); block(0, 0.3, 1.5);
  flowers(P, at, 12, 0.6, 2.3, ['#ffffff', '#f79cb3', '#ffd640'], rng, 0.5);
};

const fruitStall = ({ S, P, at, block, rng, lights, scale }) => {
  const [x, z] = at(0, -0.3);
  S.addStatic(box(2.3, 0.85, 0.8, { x, z, ry: FACE }), 'wood');
  const poles = [];
  for (const d of [-1.1, 1.1]) { const [px, pz] = at(d, -0.3); poles.push(cyl(0.05, 2.4, { x: px, z: pz }, 6)); }
  S.addStatic(merge(poles), 'wood');
  const [ax, az] = at(0, -0.2);
  S.addStatic(box(2.7, 0.08, 1.3, { x: ax, y: 2.3, z: az, ry: FACE, rx: 0 }), 'red');            // the awning
  for (const d of [-0.9, 0, 0.9]) { const [sx, sz] = at(d, -0.1); S.addStatic(box(0.45, 0.085, 1.3, { x: sx, y: 2.3, z: sz, ry: FACE }), 'card'); }
  for (const [d, st] of [[-0.75, 'red'], [0, 'mustard'], [0.75, 'butter']]) { const [fx, fz] = at(d, -0.3); S.addStatic(box(0.55, 0.12, 0.5, { x: fx, y: 0.85, z: fz, ry: FACE }), 'kraft'); heap(S, fx, 1.0, fz, 8, 0.11, st, rng); }
  const [lx, lz] = at(0, 0.0); lights.bulbs.push([lx, 2.1 * scale, lz, 0.9 * scale, 0.8]);
  block(0, -0.3, 1.4);
  const [cx, cz] = at(1.7, 0.9); crate(S, cx, cz); crate(S, cx, cz, FACE, 0.3); block(1.7, 0.9, 0.4);
  flowers(P, at, 5, 2.0, 2.6, ['#ffffff', '#ffd640'], rng, 0.45);
};

// A harvest cart heaped with fruit; the team's colour on its pennants and the bunting, a team-coloured apple for
// each of this month's thanks around the wheels, and lanterns on its posts.
const centre = (T, { colour, thanks, g, rng }) => {
  const k = g, at = (u, v) => [(u + v) * Math.SQRT1_2, (v - u) * Math.SQRT1_2];
  for (const [d, e] of [[-1.3, -1.1], [1.3, -1.1], [-1.3, 1.3], [1.3, 1.3]]) { const [x, z] = at(d * k, e * k + 0.1); T.addStatic(cyl(0.8 * k, 0.12, { x, y: 0.8 * k, z, rz: Math.PI / 2, ry: -FACE }, 18), 'wood'); T.addStatic(cyl(0.14 * k, 0.2, { x, y: 0.8 * k, z, rz: Math.PI / 2, ry: -FACE }, 8), 'graphite'); }
  const [bx, bz] = at(0, 0.1);
  T.addStatic(box(3.6 * k, 0.28, 2.3 * k, { x: bx, y: 0.7 * k, z: bz, ry: FACE }), 'wood');          // the bed
  for (const s of [-1, 1]) { const [rx, rz] = at(0, 0.1 + s * 1.1 * k); T.addStatic(box(3.6 * k, 0.55, 0.1, { x: rx, y: 0.98 * k, z: rz, ry: FACE }), 'plank'); }
  const [sx, sz] = at(-2.9 * k, 0.1);
  T.addStatic(box(2.2 * k, 0.1, 0.1, { x: sx, y: 0.85 * k, z: sz, ry: FACE }), 'wood');           // the shaft
  // the pyramid: 4x4, 3x3, 2x2, 1
  for (const [style, layer] of [['red', 0], ['mustard', 1], ['clay', 2], ['red', 3]]) {
    const n = 4 - layer, r = 0.27 * k, balls = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const [px, pz] = at((i - (n - 1) / 2) * r * 2, 0.1 + (j - (n - 1) / 2) * r * 2);
      balls.push(ball(r, { x: px, y: 1.2 * k + layer * r * 1.5 + r * 0.6 + 0.3, z: pz }, 9, 7));
    }
    T.addStatic(merge(balls), style);
  }
  const [tx, tz] = at(0, 0.1);
  T.addStatic(cyl(0.05, 0.3, { x: tx, y: 1.2 * k + 3 * 0.27 * k * 1.5 + 0.9, z: tz }, 6), 'bark');
  // lantern posts at the corners, a pennant between them in the team's colour
  const ends = [];
  for (const [u, v] of [[-1.7, -0.9], [1.7, -0.9], [-1.7, 1.1], [1.7, 1.1]]) {
    const [px, pz] = at(u * k, v * k);
    T.addStatic(cyl(0.05, 2.5 * k, { x: px, z: pz }, 6), 'graphite');
    T.addStatic(ball(0.17, { x: px, y: 2.6 * k, z: pz, sy: 1.15 }, 9, 7), 'butter');
    T.glows.push([px, 2.6 * k, pz, 1.1]);
    ends.push([px, 2.45 * k, pz]);
  }
  bunting(T, ends[0], ends[1], 8, colour); bunting(T, ends[2], ends[3], 8, colour); bunting(T, ends[0], ends[2], 8, colour, 0.3); bunting(T, ends[1], ends[3], 8, colour, 0.3);
  // a fruit in the team's colour for each thank-you, spilled round the cart
  const teamFruit = [], n = Math.min(40, 6 + thanks);
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + rng.f() * 0.2, d = 2.2 + rng.f() * 0.4, r = 0.13;
    teamFruit.push(ball(r, { x: Math.cos(a) * d * k * 0.95, y: r, z: Math.sin(a) * d * k * 0.95 }, 8, 6));
  }
  T.addStatic(merge(teamFruit), { solid: { color: colour, shade: 0, fill: 0.96, lit: 0.95, deep: 0.1, flat: 0 }, fill: null, line: { color: 'graphite', width: 0.04, pressure: 0.9, over: 0, overSd: 0.01, again: 0 } });
};

export const orchardKit: Kit = {
  scenes: {
    orchard: (c) => BUILD.orchard(c),
    ladderTree, ciderPress, appleCart, hivesAmongTrees, fruitStall,
  },
  centre,
};
