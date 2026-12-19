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

// ---- more scenes
const goose = (S, x, z, ry) => {
  S.addStatic(ball(0.26, { x, y: 0.4, z, sx: 1.4, sy: 0.8, ry }, 9, 6), 'card');
  S.addStatic(cyl(0.05, 0.35, { x: x + Math.cos(ry) * 0.3, y: 0.45, z: z - Math.sin(ry) * 0.3, rz: -0.2 }, 6), 'card');
  S.addStatic(ball(0.08, { x: x + Math.cos(ry) * 0.32, y: 0.85, z: z - Math.sin(ry) * 0.32 }, 7, 5), 'card');
  S.addStatic(cone(0.04, 0.12, { x: x + Math.cos(ry) * 0.42, y: 0.84, z: z - Math.sin(ry) * 0.42, rz: -Math.PI / 2 }, 5), 'mustard');
};
const table = (S, x, z, w, d, h = 0.8) => {
  S.addStatic(box(w, 0.08, d, { x, y: h, z, ry: FACE }), 'wood');
  const legs = [];
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) legs.push(cyl(0.05, h, { x: x + (a * w / 2 - b * d / 2) * 0.88 * Math.SQRT1_2, z: z + (b * d / 2 + a * w / 2) * 0.88 * Math.SQRT1_2 }, 6));
  S.addStatic(merge(legs), 'wood');
};
const jar = (S, x, y, z, st) => S.addStatic(cyl(0.09, 0.2, { x, y, z }, 8), st);

const jamTable = ({ S, P, at, block, rng }) => {
  const [x, z] = at(0, -0.3);
  table(S, x, z, 2.2, 0.9); block(0, -0.3, 1.2);
  [['red', -0.8], ['mustard', -0.4], ['clay', 0.0], ['red', 0.4]].forEach(([st, d]) => { const [jx, jz] = at(d, -0.3); jar(S, jx, 0.88, jz, st); });
  const [px, pz] = at(0.8, -0.3); S.addStatic(cyl(0.3, 0.3, { x: px, y: 0.88, z: pz }, 12, 0.28), 'graphite');
  const [sx, sz] = at(-0.6, 0.9); S.addStatic(cyl(0.22, 0.45, { x: sx, z: sz }, 8), 'wood'); block(-0.6, 0.9, 0.3);
  const [cx, cz] = at(1.5, 0.8); crate(S, cx, cz); heap(S, cx, 0.3, cz, 8, 0.1, 'red', rng); block(1.5, 0.8, 0.4);
  flowers(P, at, 6, 1.9, 2.6, ['#ffffff', '#f79cb3'], rng, 0.45);
};

const espalier = ({ S, P, at, block, rng }) => {
  const [x, z] = at(0, -1.2);
  S.addStatic(box(3.4, 2.0, 0.28, { x, z, ry: FACE }), 'stone'); block(0, -1.2, 1.7);
  for (let k = 0; k < 4; k++) {
    const y = 0.5 + k * 0.4, [a, b] = at(-1.5, -0.98), [c, d] = at(1.5, -0.98);
    cord(S, [a, y, b, (a + c) / 2, y + 0.04, (b + d) / 2, c, y, d], 0.05, 'bark');
    const f = [];
    for (let i = 0; i < 4; i++) { const [fx, fz] = at(-1.2 + i * 0.8 + (k % 2) * 0.3, -0.95); f.push(ball(0.1, { x: fx, y: y - 0.1, z: fz, sy: 1.2 }, 8, 6)); }
    S.addStatic(merge(f), k % 2 ? 'butter' : 'mustard');
  }
  const [bx, bz] = at(0, 0.8); S.addStatic(box(1.4, 0.07, 0.4, { x: bx, y: 0.45, z: bz, ry: FACE }), 'wood');
  for (const d of [-0.55, 0.55]) { const [lx, lz] = at(d, 0.8); S.addStatic(box(0.07, 0.45, 0.35, { x: lx, z: lz, ry: FACE }), 'wood'); }
  block(0, 0.8, 0.8);
  flowers(P, at, 8, 1.9, 2.6, ['#ffffff', '#ffd640'], rng, 0.45);
};

const dryingRacks = ({ S, P, at, block, rng }) => {
  for (const u of [-1.0, 1.0]) {
    const [x, z] = at(u, 0), posts = [];
    for (const d of [-0.7, 0.7]) { const [px, pz] = at(u, d); posts.push(cyl(0.04, 1.5, { x: px, z: pz }, 6)); }
    S.addStatic(merge(posts), 'wood');
    const [ax, az] = at(u, 0);
    S.addStatic(box(0.08, 0.06, 1.7, { x: ax, y: 1.5, z: az, ry: FACE + Math.PI / 2 }), 'wood');
    const slices = [];
    for (let i = 0; i < 6; i++) { const [sx, sz] = at(u, -0.6 + i * 0.24); slices.push(cyl(0.1, 0.03, { x: sx, y: 1.0 + (i % 2) * 0.18, z: sz, rx: Math.PI / 2 }, 9)); }
    S.addStatic(merge(slices), u < 0 ? 'mustard' : 'clay');
    block(u, 0, 0.9);
  }
  const [cx, cz] = at(0, 1.4); crate(S, cx, cz); heap(S, cx, 0.3, cz, 7, 0.1, 'butter', rng); block(0, 1.4, 0.4);
  flowers(P, at, 6, 1.9, 2.6, ['#ffd640', '#ffffff'], rng, 0.45);
};

const gooseSpen = ({ S, P, Tr, at, block, rng }) => {
  const rails = [], posts = [];
  for (const [u, v, w, along] of [[0, -1.2, 2.6, 0], [0, 1.2, 2.6, 0], [-1.3, 0, 2.4, 1], [1.3, 0, 2.4, 1]]) {
    const [x, z] = at(u, v);
    for (const y of [0.3, 0.6]) rails.push(box(along ? 0.05 : w, 0.06, along ? w : 0.05, { x, y, z, ry: FACE }));
    posts.push(cyl(0.05, 0.8, { x, z }, 6));
  }
  S.addStatic(merge(rails), 'wood'); S.addStatic(merge(posts), 'wood');
  block(0, 0, 1.8);
  [[-0.5, -0.2, 0.3], [0.4, 0.3, 2.6], [0.6, -0.5, 4.2]].forEach(([u, v, ry]) => { const [x, z] = at(u, v); goose(S, x, z, ry); });
  const [wx, wz] = at(-0.4, 0.5); S.addStatic(cyl(0.34, 0.12, { x: wx, z: wz }, 12), 'sky');
  const [tx, tz] = at(1.9, 0.9); tree(Tr, 'fruit', tx, tz, 0.55, rng);
  flowers(P, at, 6, 1.9, 2.6, ['#ffffff', '#ffd640'], rng, 0.45);
};

// ---- props, each within 1 m
const P_ = {
  appleCrate: ({ S, x, z, rng, block }) => { crate(S, x, z); heap(S, x, 0.3, z, 7, 0.1, 'red', rng); block(0, 0, 0.4); },
  basket: ({ S, x, z, rng, block }) => { S.addStatic(cyl(0.3, 0.3, { x, z }, 10, 0.36), 'kraft'); heap(S, x, 0.3, z, 6, 0.1, 'mustard', rng); block(0, 0, 0.35); },
  fallenFruit: ({ S, x, z, rng }) => { for (let i = 0; i < 7; i++) S.addStatic(ball(0.09, { x: x + (rng.f() - 0.5) * 1.2, y: 0.09, z: z + (rng.f() - 0.5) * 1.2 }, 8, 6), rng.pick(['red', 'mustard', 'butter'])); },
  wheelbarrow: ({ S, x, z, rng, block }) => {
    S.addStatic(box(0.8, 0.28, 0.5, { x, y: 0.35, z, ry: FACE }), 'wood');
    S.addStatic(cyl(0.2, 0.05, { x: x + 0.4 * Math.SQRT1_2, y: 0.2, z: z - 0.4 * Math.SQRT1_2, rz: Math.PI / 2, ry: -FACE }, 10), 'graphite');
    heap(S, x, 0.6, z, 7, 0.1, 'red', rng); block(0, 0, 0.55);
  },
  smallLadder: ({ S, x, z, block }) => {
    const r = []; for (const d of [-0.18, 0.18]) r.push(cyl(0.03, 1.3, { x: x + d * Math.SQRT1_2, z: z - d * Math.SQRT1_2, rx: -0.2, ry: FACE }, 6));
    S.addStatic(merge(r), 'wood');
    S.addStatic(merge([0, 1, 2, 3].map(i => box(0.36, 0.03, 0.03, { x, y: 0.25 + i * 0.28, z, ry: FACE }))), 'wood'); block(0, 0, 0.4);
  },
  beeSkep: ({ S, x, z, block }) => { S.addStatic(box(0.5, 0.25, 0.5, { x, z, ry: FACE }), 'wood'); S.addStatic(ball(0.28, { x, y: 0.5, z, sy: 0.9 }, 10, 7), 'mustard'); S.addStatic(ball(0.04, { x: x + 0.2, y: 0.5, z: z + 0.2 }, 5, 4), 'graphite'); block(0, 0, 0.4); },
  scarecrow: ({ S, x, z, block }) => {
    S.addStatic(cyl(0.04, 1.4, { x, z }, 6), 'wood'); S.addStatic(box(0.9, 0.05, 0.05, { x, y: 1.0, z, ry: FACE }), 'wood');
    S.addStatic(ball(0.14, { x, y: 1.5, z }, 8, 6), 'oat'); S.addStatic(cone(0.22, 0.22, { x, y: 1.6, z }, 8), 'mustard');
    S.addStatic(box(0.3, 0.4, 0.14, { x, y: 0.7, z, ry: FACE }), 'red'); block(0, 0, 0.3);
  },
  ciderBarrel: ({ S, x, z, block }) => { S.addStatic(cyl(0.3, 0.7, { x, z }, 10, 0.26), 'wood'); S.addStatic(cyl(0.32, 0.05, { x, y: 0.3, z }, 10), 'graphite'); block(0, 0, 0.4); },
  jamJars: ({ S, x, z }) => { [[-0.15, 0, 'red'], [0.15, 0.05, 'clay'], [0, -0.2, 'mustard']].forEach(([a, b, st]) => jar(S, x + a, 0, z + b, st)); },
  fruitSack: ({ S, x, z, rng, block }) => { S.addStatic(ball(0.3, { x, y: 0.25, z, sy: 1.0 }, 9, 7), 'oat'); heap(S, x + 0.35, 0.1, z + 0.2, 4, 0.1, 'red', rng); block(0, 0, 0.35); },
};

// ---- features, each filling a lot (about 5 m)
const pick = (rng, a) => a[Math.floor(rng.f() * a.length)];
const appleGrove = ({ S, P, Tr, at, block, rng }) => {
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const u = -2.8 + i * 2.8 + (rng.f() - 0.5) * 0.4, v = -2.6 + j * 2.6 + (rng.f() - 0.5) * 0.4, [x, z] = at(u, v);
    tree(Tr, pick(rng, ['fruit', 'fruit', 'blossom']), x, z, 0.62 + rng.f() * 0.15, rng); block(u, v, 0.4);
  }
  const [cx, cz] = at(0, 1.3); crate(S, cx, cz); heap(S, cx, 0.3, cz, 8, 0.1, 'red', rng); block(0, 1.3, 0.4);
  for (let i = 0; i < 8; i++) { const [fx, fz] = at(rng.f() * 7 - 3.5, rng.f() * 6 - 3); S.addStatic(ball(0.09, { x: fx, y: 0.09, z: fz }, 8, 6), 'red'); }
  flowers(P, at, 14, 1, 4, ['#ffffff', '#f79cb3', '#ffd640'], rng, 0.5);
};
const vineyard = ({ S, P, at, block, rng }) => {
  for (let r = 0; r < 4; r++) {
    const v = -2.4 + r * 1.6, posts = [], grapes = [], leaves = [];
    for (let i = 0; i < 5; i++) {
      const u = -3 + i * 1.5, [x, z] = at(u, v); posts.push(cyl(0.05, 1.5, { x, z }, 6));
      leaves.push(ball(0.42, { x, y: 0.95, z, sy: 0.9 }, 9, 6));
      for (let k = 0; k < 2; k++) { const [gx, gz] = at(u + 0.2 + k * 0.35, v + 0.2); grapes.push(ball(0.1, { x: gx, y: 0.65, z: gz, sy: 1.2 }, 7, 5)); }
    }
    S.addStatic(merge(posts), 'wood'); S.addStatic(merge(leaves), 'foliage'); S.addStatic(merge(grapes), 'fig');
    const [a, b] = at(-3, v), [c, d] = at(3, v); cord(S, [a, 1.4, b, c, 1.4, d], 0.03);
    block(0, v, 3.2);
  }
  flowers(P, at, 8, 3, 4.5, ['#ffd640', '#ffffff'], rng, 0.4);
};
const ciderBarn = ({ S, P, at, block, rng, lights, scale }) => {
  const [x, z] = at(0, -1.0);
  S.addStatic(box(4.4, 2.0, 3.0, { x, z, ry: FACE }), 'brick'); S.addStatic(gable(x, z, 4.4, 3.0, 2.0, 1.7, 'x', 0.3), 'wood');
  const [dx, dz] = at(0, 0.55); S.addStatic(box(1.2, 1.5, 0.08, { x: dx, z: dz, ry: FACE }), 'graphite');
  block(0, -1.0, 2.6);
  const bars = [];
  for (const [u, v] of [[-2.6, 1.0], [-2.1, 1.7], [2.5, 1.2]]) { const [bx, bz] = at(u, v); bars.push(cyl(0.38, 0.8, { x: bx, z: bz }, 12, 0.34)); block(u, v, 0.45); }
  S.addStatic(merge(bars), 'wood');
  const [cx, cz] = at(1.6, 2.0); crate(S, cx, cz); heap(S, cx, 0.3, cz, 7, 0.1, 'red', rng); block(1.6, 2.0, 0.4);
  const [lx, lz] = at(1.0, 0.7); lights.bulbs.push([lx, 1.8 * scale, lz, 0.9 * scale, 0.8]);
  flowers(P, at, 10, 2.5, 4.2, ['#ffffff', '#f79cb3'], rng, 0.45);
};
const pumpkinField = ({ S, P, at, block, rng }) => {
  const [sx, sz] = at(0, 0); S.addStatic(box(8, 0.06, 5.6, { x: sx, z: sz, ry: FACE }), 'bedsoil', { order: [0.1, 0.4] });
  const orange = [], gold = [], leaves = [];
  for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) {
    const u = -3.4 + i * 1.35 + (rng.f() - 0.5) * 0.3, v = -2.1 + r * 1.4 + (rng.f() - 0.5) * 0.2, [x, z] = at(u, v), s = 0.2 + rng.f() * 0.16;
    (rng.chance(0.7) ? orange : gold).push(ball(s, { x, y: 0.06 + s * 0.6, z, sy: 0.72 }, 9, 6));
    const [lx, lz] = at(u + 0.4, v - 0.2); leaves.push(ball(0.17, { x: lx, y: 0.1, z: lz, sy: 0.45 }, 7, 5));
  }
  S.addStatic(merge(orange), 'clay'); S.addStatic(merge(gold), 'mustard'); S.addStatic(merge(leaves), 'foliage');
  block(0, 0, 3.4);
  const [px, pz] = at(3.6, 2.4); S.addStatic(box(0.8, 0.28, 0.5, { x: px, y: 0.35, z: pz, ry: FACE }), 'wood'); heap(S, px, 0.6, pz, 5, 0.12, 'clay', rng); block(3.6, 2.4, 0.5);
  const [ax, az] = at(-3.4, 2.4); P_.scarecrow({ S, x: ax, z: az, block: (u, v, r) => block(-3.4, 2.4, r) });
  flowers(P, at, 6, 3.6, 4.4, ['#ffd640', '#ff9e1c'], rng, 0.4);
};

export const orchardKit: Kit = {
  scenes: {
    orchard: (c) => BUILD.orchard(c),
    ladderTree, ciderPress, appleCart, hivesAmongTrees, fruitStall,
    jamTable, espalier, dryingRacks, gooseSpen,
  },
  props: Object.values(P_),
  features: { appleGrove, vineyard, ciderBarn, pumpkinField },
  centre,
};
