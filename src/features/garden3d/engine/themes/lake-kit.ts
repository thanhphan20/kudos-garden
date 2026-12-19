/* eslint-disable */
// @ts-nocheck
// The lake island's own dressing: little waterside scenes on its lawn, and a fountain with floating lanterns in the square.
import * as THREE from "three";
import { rgb } from "../palette";
import { ball, box, cone, cyl, merge, slabShape, tf } from "../kit";
import { SQUARE_LAMPS } from "../../layout";
import { mixHex, pond, reed, tree } from "../scenery";
import { FACE, flowers, glow, line, lit, patch, ring } from "./kit-b-util";

const H = Math.SQRT1_2;
const BANK = ['#ffffff', '#f79cb3', '#b590ec', '#ffd640'];

const ripple = (S, at, rng, n = 3, R = 1.2) => {
  for (let i = 0; i < n; i++) { const [x, z] = at((rng.f() - 0.5) * R * 2, (rng.f() - 0.5) * R * 1.5); S.addStatic(cyl(0.3 + rng.f() * 0.2, 0.025, { x, y: 0.03, z }, 10), 'olive'); }
};
const boat = (S, x, y, z, ry, hull = 'red') => {
  S.addStatic(ball(0.55, { x, y: y + 0.18, z, sx: 2.3, sy: 0.4, sz: 0.95, ry }, 12, 7), hull);
  S.addStatic(cyl(0.5, 0.05, { x, y: y + 0.3, z, sx: 2.1, sz: 0.85, ry }, 12), 'wood');
  S.addStatic(box(0.08, 0.06, 0.8, { x, y: y + 0.33, z, ry }), 'plank');
};

const BUILD = {
  dock(c) {
    const { S, P, at, block, rng } = c;
    patch(S, at, 'water', 2.7, rng, 0.2);
    // a plank jetty into the water with a rowing boat tied alongside
    const planks = [], posts = [];
    for (let i = 0; i < 9; i++) { const [x, z] = at(-1.0 + i * 0.3, 0.2); planks.push(box(0.26, 0.07, 1.1, { x, y: 0.42, z, ry: FACE })); }
    for (const u of [-1.0, 0.1, 1.2]) for (const v of [-0.3, 0.7]) { const [x, z] = at(u, v); posts.push(cyl(0.06, 0.7, { x, z }, 6)); }
    S.addStatic(merge(planks), 'wood'); S.addStatic(merge(posts), 'bark');
    const [bx, bz] = at(0.3, -1.0);
    boat(S, bx, 0, bz, FACE + Math.PI / 2 * 0 + 0.2);
    const [r1x, r1z] = at(0.9, -0.3), [r2x, r2z] = at(0.7, -1.0);
    line(S, [r1x, 0.5, r1z, r2x, 0.32, r2z], 0.025, 2, 'soft');
    const [lx, lz] = at(-1.0, 0.2);
    S.addStatic(cyl(0.07, 1.4, { x: lx, z: lz }, 6), 'bark');
    S.addStatic(ball(0.14, { x: lx, y: 1.5, z: lz }, 8, 6), 'butter'); glow(c, lx, 1.5, lz, 1.0);
    block(0.1, 0.2, 1.5); block(0.3, -1.0, 1.0);
    for (let i = 0; i < 5; i++) { const t = (i + 0.5) / 5 * Math.PI * 1.1 + 2.3, [x, z] = at(Math.cos(t) * 2.6, Math.sin(t) * 2.3); reed(P, x, z, 1.0 + rng.f() * 0.5, rng); }
  },
  fishing({ S, P, at, block, rng }) {
    patch(S, at, 'water', 2.4, rng, 0.2);
    ripple(S, at, rng, 3, 1.0);
    // a mossy bank to the front with a stool, a rod out over the water, a bucket and a tin
    const [x, z] = at(0.1, 1.2);
    patch(S, (u, v) => at(u * 0.5 + 0.1, v * 0.3 + 1.5), 'lawn', 1.8, rng);
    S.addStatic(cyl(0.2, 0.42, { x, z }, 9), 'wood'); S.addStatic(cyl(0.24, 0.05, { x, y: 0.42, z }, 9), 'plank');
    S.addStatic(merge([box(0.5, 0.2, 0.3, { x: x - 0.04, y: 0.5, z: z + 0.2, ry: FACE })]), 'ink');
    const [px, pz] = at(0.6, 1.0), [ex, ez] = at(0.8, -1.2);
    const [tx, tz] = at(0.5, -0.1);
    line(S, [px, 0.5, pz, tx, 1.9, tz], 0.04, 7, 'bark');
    line(S, [tx, 1.9, tz, ex, 0.08, ez], 0.012, 8, 'soft');
    S.addStatic(cyl(0.05, 0.12, { x: ex, y: 0.1, z: ez }, 6), 'red'); S.addStatic(ball(0.06, { x: ex, y: 0.06, z: ez }, 6, 4), 'card');
    const [bx, bz] = at(-0.8, 1.4);
    S.addStatic(cyl(0.2, 0.3, { x: bx, z: bz }, 9, 0.26), 'sky');
    S.addStatic(merge([ball(0.07, { x: bx - 0.05, y: 0.28, z: bz, sx: 2, sy: 0.7 }, 6, 4), ball(0.07, { x: bx + 0.05, y: 0.3, z: bz + 0.04, sx: 2, sy: 0.7, ry: 1 }, 6, 4)]), 'blush');
    block(0.1, 1.2, 0.6); block(-0.8, 1.4, 0.35);
    for (let i = 0; i < 7; i++) { const t = (i + 0.5) / 7 * Math.PI * 1.2 + 3.1, [rx, rz] = at(Math.cos(t) * 2.5, Math.sin(t) * 2.2); reed(P, rx, rz, 0.9 + rng.f() * 0.6, rng); }
    flowers(P, at, 5, 1.8, 2.4, BANK, rng, 0.4);
  },
  lilies({ S, P, at, block, rng }) {
    // a small pond (the farm's pond builder) with a frog on each of two pads and pink lilies
    const [x, z] = at(0, 0);
    pond(S, P, x, z, 2.1, 1.7, rng);
    const frog = (u, v, s = 1) => {
      const [fx, fz] = at(u, v);
      S.addStatic(cyl(0.3 * s, 0.03, { x: fx, y: 0.06, z: fz }, 10), 'olive');
      S.addStatic(merge([ball(0.13 * s, { x: fx, y: 0.17 * s + 0.06, z: fz, sy: 0.75 }, 8, 6), ball(0.045 * s, { x: fx + 0.06 * s, y: 0.3 * s + 0.06, z: fz + 0.06 * s }, 6, 4), ball(0.045 * s, { x: fx - 0.02 * s, y: 0.3 * s + 0.06, z: fz + 0.09 * s }, 6, 4)]), 'jade');
    };
    frog(-0.5, 0.2); frog(0.7, -0.5, 0.8);
    for (const [u, v] of [[-0.9, -0.5], [0.2, 0.7], [0.9, 0.3], [-0.1, -0.8]]) { const [lx, lz] = at(u, v); S.addStatic(merge([ball(0.1, { x: lx, y: 0.1, z: lz, sy: 0.7 }, 7, 5), cone(0.08, 0.14, { x: lx, y: 0.07, z: lz, ry: 0 }, 6)]), 'blush'); }
    block(0, 0, 2.0);
    flowers(P, at, 6, 2.3, 2.7, BANK, rng, 0.5);
  },
  heron({ S, P, at, block, rng }) {
    patch(S, at, 'water', 2.4, rng, 0.2);
    // a heron wading among reeds: grey body, long neck, long yellow bill
    const [x, z] = at(0.2, 0.1);
    S.addStatic(merge([cyl(0.02, 1.0, { x, z }, 4), cyl(0.02, 1.0, { x: x + 0.1, z: z - 0.1 }, 4)]), 'mustard');
    S.addStatic(ball(0.28, { x, y: 1.1, z, sx: 1.2, sy: 0.8, sz: 0.75, ry: -FACE }, 10, 7), 'mist');
    S.addStatic(box(0.5, 0.06, 0.2, { x: x - 0.2 * H, y: 1.12, z: z - 0.2 * H, ry: -FACE, rz: 0.25 }), 'ink');
    S.addStatic(merge([cyl(0.045, 0.7, { x: x + 0.2 * H, y: 1.2, z: z + 0.2 * H, rz: -0.25 }, 6), ball(0.08, { x: x + 0.3 * H, y: 1.95, z: z + 0.3 * H, sx: 1.2 }, 7, 5)]), 'card');
    S.addStatic(cone(0.03, 0.38, { x: x + 0.34 * H, y: 1.96, z: z + 0.34 * H, rz: -Math.PI / 2, ry: -FACE }, 5), 'mustard');
    S.addStatic(ball(0.025, { x: x + 0.38 * H, y: 2.02, z: z + 0.2 * H }, 4, 3), 'graphite');
    block(0.2, 0.1, 0.5);
    for (let i = 0; i < 16; i++) { const t = i / 16 * Math.PI * 2, d = 1.4 + rng.f() * 1.1, [rx, rz] = at(Math.cos(t) * d, Math.sin(t) * d * 0.9); reed(P, rx, rz, 1.1 + rng.f() * 0.9, rng); }
    for (let i = 0; i < 3; i++) { const [px, pz] = at(-1 + i * 0.9, -0.6 + (i % 2) * 1.0); S.addStatic(cyl(0.28, 0.03, { x: px, y: 0.05, z: pz }, 10), 'olive'); }
  },
  gazebo(c) {
    const { S, P, at, block, rng } = c;
    patch(S, at, 'cobble', 2.0, rng);
    // a six-sided summerhouse with a blue roof, a bench inside and a lantern
    const [x, z] = at(0, 0), R = 1.45, posts = [];
    S.addStatic(cyl(R + 0.1, 0.18, { x, z }, 6), 'plank');
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; posts.push(cyl(0.07, 2.0, { x: x + Math.cos(a) * R, y: 0.18, z: z + Math.sin(a) * R }, 6)); }
    S.addStatic(merge(posts), 'card');
    S.addStatic(cyl(R + 0.15, 0.1, { x, y: 2.15, z }, 6), 'wood');
    S.addStatic(cone(R + 0.45, 0.85, { x, y: 2.25, z }, 6), 'sky');
    S.addStatic(ball(0.1, { x, y: 3.12, z }, 6, 5), 'mustard');
    const rails = [];
    for (let i = 1; i < 6; i++) { const a = i / 6 * Math.PI * 2, b = (i + 1) / 6 * Math.PI * 2; rails.push(box(R * 0.98, 0.06, 0.05, { x: x + (Math.cos(a) + Math.cos(b)) * R / 2, y: 0.8, z: z + (Math.sin(a) + Math.sin(b)) * R / 2, ry: -(a + b) / 2 - Math.PI / 2 + 0 })); }
    S.addStatic(merge(rails), 'wood');
    S.addStatic(box(0.9, 0.08, 0.35, { x: x - 0.2, y: 0.5, z: z - 0.5, ry: FACE }), 'wood');
    glow(c, x, 1.85, z, 1.0);
    S.addStatic(ball(0.12, { x, y: 1.85, z, sy: 1.2 }, 8, 6), lit('#ffe08a'));
    S.addStatic(cyl(0.01, 0.2, { x, y: 1.98, z }, 4), 'graphite');
    block(0, 0, 1.7);
    flowers(P, at, 8, 2.0, 2.6, BANK, rng, 0.5);
  },
};

// the fountain: tiers in the middle of a round basin, lanterns on the water
function centre(T, { colour, thanks, g, rng }) {
  T.glows = [];
  const disc = (R, n = 32) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * 6.283) * R, Math.sin(i / n * 6.283) * R]);
  T.addStatic(cyl(3.2, 0.55, {}, 28, 3.0), 'stone');
  T.addStatic(cyl(2.8, 0.06, { y: 0.5 }, 28), 'water');
  // the tiers
  T.addStatic(merge([cyl(0.65, 0.5, { y: 0.5 }, 12, 0.4), cyl(0.3, 1.0, { y: 0.9 }, 10, 0.22)]), 'stone');
  T.addStatic(cyl(1.35, 0.3, { y: 1.8 * g }, 18, 0.5), 'stone'); T.addStatic(cyl(1.25, 0.06, { y: 2.1 * g }, 18), 'water');
  T.addStatic(merge([cyl(0.22, 0.7, { y: 2.1 * g }, 10, 0.16), cyl(0.7, 0.15, { y: 2.8 * g }, 14, 0.3)]), 'stone');
  T.addStatic(ball(0.28, { y: 3.15 * g }, 10, 7), 'sky');
  // water falling from each tier, in a few arcs
  const wc = rgb('#ffffff');
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2, pts = [];
    for (let k = 0; k <= 6; k++) { const t = k / 6, r = 0.1 + t * 1.15; pts.push(Math.cos(a) * r, 2.85 * g - t * t * 0.9 * 1.0 + (t < 0.5 ? t * 0.5 : 0.25 - (t - 0.5) * 0.0), Math.sin(a) * r); }
    T.stroke('crayon', pts, { width: 0.05, color: wc, pressure: 0.8, seed: i, taper: 0.7, order0: 0.7, order1: 0.95 });
  }
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2 + 0.3, pts = [];
    for (let k = 0; k <= 6; k++) { const t = k / 6, r = 0.9 + t * 0.9; pts.push(Math.cos(a) * r, 2.2 * g - t * t * 1.0, Math.sin(a) * r); }
    T.stroke('crayon', pts, { width: 0.05, color: wc, pressure: 0.8, seed: i + 20, taper: 0.7, order0: 0.7, order1: 0.95 });
  }
  // ripple rings and lily pads on the basin
  for (const R of [1.7, 2.3]) T.addStatic(ring(R, 0.015, { y: 0.58 }, 4, 28), 'chalk');
  for (let i = 0; i < 5; i++) { const a = i * 1.4 + 0.5, d = 1.9 + (i % 2) * 0.6; T.addStatic(cyl(0.3, 0.03, { x: Math.cos(a) * d, y: 0.58, z: Math.sin(a) * d }, 10), 'olive'); }
  // a floating lantern in the team's colour for every thank-you
  const n = Math.min(26, 7 + Math.floor(thanks / 2));
  for (let i = 0; i < n; i++) {
    const a = i * 2.399 + 0.4, d = 1.55 + (i % 3) * 0.4 + (i > 14 ? 0.2 : 0), x = Math.cos(a) * d, z = Math.sin(a) * d;
    const hex = i % 3 === 2 ? mixHex(colour, '#ffffff', 0.5) : colour;
    T.addStatic(cyl(0.2, 0.05, { x, y: 0.58, z }, 8), 'card');
    T.addStatic(ball(0.12, { x, y: 0.7, z, sy: 1.0 }, 8, 6), lit(hex));
    if (i < 12) T.glows.push([x, 0.72, z, 0.9, 0.9]);
  }
  T.glows.push([0, 3.0 * g, 0, 1.4, 0.7]);
  // bunting from the lamps to the top tier
  for (const [lx, lz] of SQUARE_LAMPS) {
    const k = 8, pts = [];
    for (let i = 0; i <= k; i++) { const t = i / k; pts.push(lx * (1 - t * 0.9), 3.15 + (3.1 * g - 3.15) * t - Math.sin(t * Math.PI) * 0.45, lz * (1 - t * 0.9)); }
    line(T, pts, 0.02, lx * 5 + lz);
  }
}

// ---- more scenes, small props for cell corners, and big countryside features ----
const duck = (S, x, z, s = 1, body = 'oat', ry = -FACE) => {
  S.addStatic(ball(0.15 * s, { x, y: 0.1 * s, z, sx: 1.4, sy: 0.75, ry }, 8, 6), body);
  S.addStatic(ball(0.075 * s, { x: x + 0.14 * s * H, y: 0.24 * s, z: z - 0.14 * s * H }, 7, 5), 'jade');
  S.addStatic(cone(0.03 * s, 0.08 * s, { x: x + 0.22 * s * H, y: 0.23 * s, z: z - 0.22 * s * H, rz: -Math.PI / 2, ry }, 4), 'mustard');
  S.addStatic(cyl(0.2 * s, 0.015, { x, y: 0.02, z, sx: 1.2 }, 8), 'water');
};
const swan = (S, x, z, s = 1, ry = -FACE) => {
  S.addStatic(ball(0.28 * s, { x, y: 0.2 * s, z, sx: 1.5, sy: 0.7, ry }, 10, 6), 'card');
  S.addStatic(ball(0.17 * s, { x: x - 0.25 * s * H, y: 0.34 * s, z: z + 0.25 * s * H, sx: 1.4, sy: 0.6, ry, rz: 0.4 }, 7, 5), 'card');
  S.addStatic(merge([cyl(0.04 * s, 0.5 * s, { x: x + 0.22 * s * H, y: 0.3 * s, z: z - 0.22 * s * H, rz: -0.2 }, 6), ball(0.06 * s, { x: x + 0.3 * s * H, y: 0.85 * s, z: z - 0.3 * s * H }, 7, 5)]), 'card');
  S.addStatic(cone(0.025 * s, 0.1 * s, { x: x + 0.37 * s * H, y: 0.85 * s, z: z - 0.37 * s * H, rz: -Math.PI / 2, ry }, 4), 'clay');
  S.addStatic(cyl(0.3 * s, 0.015, { x, y: 0.02, z, sx: 1.3 }, 8), 'water');
};
const lilyPad = (S, x, z, s = 1, flower = false) => {
  S.addStatic(cyl(0.28 * s, 0.03, { x, y: 0.06, z }, 10), 'olive');
  if (flower) S.addStatic(merge([ball(0.09 * s, { x, y: 0.14 * s, z, sy: 0.8 }, 7, 5), cone(0.08 * s, 0.14 * s, { x, y: 0.08, z }, 6)]), 'blush');
};
const stoneAt = (S, x, z, r = 0.2, y = 0.1) => S.addStatic(cyl(r, y, { x, z }, 8, r * 0.85), 'stone');
const frogOn = (S, x, z, s = 1) => {
  S.addStatic(merge([ball(0.13 * s, { x, y: 0.17 * s + 0.1, z, sy: 0.75 }, 8, 6), ball(0.045 * s, { x: x + 0.06 * s, y: 0.3 * s + 0.1, z: z + 0.06 * s }, 6, 4), ball(0.045 * s, { x: x - 0.02 * s, y: 0.3 * s + 0.1, z: z + 0.09 * s }, 6, 4)]), 'jade');
};
const reedRing = (P, at, rng, n, a0, a1, d, k = 0.9) => { for (let i = 0; i < n; i++) { const t = a0 + (a1 - a0) * (i + 0.5) / n, [x, z] = at(Math.cos(t) * d, Math.sin(t) * d * k); reed(P, x, z, 1.0 + rng.f() * 0.7, rng); } };

Object.assign(BUILD, {
  reedBed({ S, P, at, block, rng }) {
    patch(S, at, 'water', 2.6, rng, 0.2);
    ripple(S, at, rng, 2, 0.9);
    // a thick reed bed round open water, a mother duck and her ducklings
    const [mx, mz] = at(0, 0); duck(S, mx, mz, 1.2, 'oat');
    for (let i = 0; i < 4; i++) { const [x, z] = at(-0.5 - i * 0.28, 0.35 + i * 0.12); duck(S, x, z, 0.55, 'butter'); }
    reedRing(P, at, rng, 22, 0, Math.PI * 2, 2.0, 0.95);
    for (let i = 0; i < 8; i++) { const t = i + 0.3, [x, z] = at(Math.cos(t) * 2.4, Math.sin(t) * 2.2); reed(P, x, z, 1.4 + rng.f() * 0.5, rng); }
    block(0, 0, 0.5);
  },
  swans({ S, P, at, block, rng }) {
    patch(S, at, 'water', 2.7, rng, 0.2);
    ripple(S, at, rng, 3, 1.2);
    // a pair of swans nose to nose in a heart-shaped drift, a cygnet behind
    const [ax, az] = at(-0.5, 0.1), [bx, bz] = at(0.6, -0.1);
    swan(S, ax, az, 1.2, -FACE); swan(S, bx, bz, 1.2, FACE + Math.PI);
    const [cx, cz] = at(-0.2, 1.1); duck(S, cx, cz, 0.8, 'mist');
    for (const [u, v] of [[1.4, 1.0], [-1.5, -0.9], [0.3, -1.4]]) { const [x, z] = at(u, v); lilyPad(S, x, z, 1, true); }
    block(0, 0, 1.0);
    reedRing(P, at, rng, 8, 3.3, 6.0, 2.5);
    flowers(P, at, 4, 2.4, 2.8, BANK, rng, 0.4);
  },
  boathouse(c) {
    const { S, P, at, block, rng } = c;
    patch(S, at, 'water', 2.5, rng, 0.2);
    // a timber boathouse with its mouth to the water, a boat in the slip and a lamp at the door
    const [x, z] = at(0, -0.8);
    S.addStatic(box(2.4, 1.5, 1.7, { x, z, ry: FACE }), 'plank');
    S.addStatic(cone(2.0, 1.1, { x, y: 1.5, z, ry: FACE + Math.PI / 4, sx: 1.2 }, 4), 'sky');
    const [dx, dz] = at(0, 0.1);
    S.addStatic(box(1.2, 1.1, 0.06, { x: dx, z: dz, ry: FACE }), 'ink');
    const [bx, bz] = at(0.1, 0.9);
    S.addStatic(ball(0.5, { x: bx, y: 0.2, z: bz, sx: 2.2, sy: 0.4, sz: 0.9, ry: FACE }, 12, 7), 'red');
    S.addStatic(box(0.5, 0.45, 0.06, { x: dx - 0.8, y: 0.8, z: dz + 0.1, ry: FACE }), 'butter');
    const [lx, lz] = at(1.4, 0.3);
    S.addStatic(cyl(0.05, 1.5, { x: lx, z: lz }, 5), 'graphite'); S.addStatic(ball(0.13, { x: lx, y: 1.6, z: lz }, 7, 5), 'butter'); glow(c, lx, 1.6, lz, 1.0);
    block(0, -0.8, 1.7); block(1.4, 0.3, 0.3);
    reedRing(P, at, rng, 8, 2.2, 4.4, 2.5);
  },
  stepping({ S, P, at, block, rng }) {
    patch(S, at, 'water', 2.8, rng, 0.2);
    ripple(S, at, rng, 4, 1.2);
    // flat stones across a pool, a heron-proof frog on one, a path of grass at both ends
    for (let i = 0; i < 7; i++) { const u = -2.1 + i * 0.7, v = Math.sin(i * 1.1) * 0.45, [x, z] = at(u, v); stoneAt(S, x, z, 0.28 + (i % 3) * 0.04, 0.12); }
    const [fx, fz] = at(0.0, Math.sin(3 * 1.1) * 0.45); frogOn(S, fx, fz, 0.9);
    const [gx, gz] = at(-2.5, 0), [hx, hz] = at(2.5, 0);
    patch(S, (u, v) => at(u * 0.5 - 2.4, v * 0.5), 'lawn', 1.2, rng); patch(S, (u, v) => at(u * 0.5 + 2.4, v * 0.5), 'lawn', 1.2, rng);
    for (const [u, v] of [[-0.8, 0.9], [1.0, -0.9], [0.4, 1.2]]) { const [x, z] = at(u, v); lilyPad(S, x, z, 1, true); }
    reedRing(P, at, rng, 9, 0.5, 3.0, 2.4);
    flowers(P, at, 5, 2.3, 2.7, BANK, rng, 0.4);
  },
  willowSwing(c) {
    const { S, P, at, block, rng } = c;
    patch(S, at, 'lawn', 2.4, rng, 0.2);
    const [x, z] = at(-0.4, -0.3);
    tree(S, 'willow', x, z, 1.5, rng);
    block(-0.4, -0.3, 0.5);
    // a plank swing on two ropes from the big bough, an old rowboat as a planter
    const [sx, sz] = at(0.7, 0.4);
    for (const d of [-0.25, 0.25]) line(S, [sx + d * H, 2.7, sz - d * H, sx + d * H, 0.45, sz - d * H], 0.025, 2 + d, 'bark');
    S.addStatic(box(0.7, 0.06, 0.25, { x: sx, y: 0.4, z: sz, ry: FACE }), 'plank');
    line(S, [x, 2.8, z, sx - 0.25 * H, 2.7, sz + 0.25 * H], 0.04, 5, 'bark');
    const [bx, bz] = at(-1.4, 1.2);
    S.addStatic(ball(0.5, { x: bx, y: 0.2, z: bz, sx: 2.0, sy: 0.4, sz: 0.9, ry: FACE }, 10, 6), 'sky');
    S.addStatic(ball(0.3, { x: bx, y: 0.3, z: bz, sx: 2.0, sy: 0.4 }, 8, 5), 'leaf');
    block(-1.4, 1.2, 0.8);
    flowers(P, at, 8, 1.8, 2.5, BANK, rng, 0.5);
  },
  jetty(c) {
    const { S, P, at, block, rng } = c;
    patch(S, at, 'water', 2.8, rng, 0.2);
    // a long thin jetty with a lantern post at the end, two fishing rods propped and a bucket
    const planks = [], posts = [];
    for (let i = 0; i < 12; i++) { const [x, z] = at(-1.8 + i * 0.3, 0.1); planks.push(box(0.26, 0.07, 0.7, { x, y: 0.4, z, ry: FACE })); }
    for (const u of [-1.7, -0.3, 1.1, 1.6]) for (const v of [-0.2, 0.4]) { const [x, z] = at(u, v); posts.push(cyl(0.05, 0.65, { x, z }, 5)); }
    S.addStatic(merge(planks), 'wood'); S.addStatic(merge(posts), 'bark');
    const [lx, lz] = at(1.6, 0.1);
    S.addStatic(cyl(0.05, 1.5, { x: lx, y: 0.4, z: lz }, 5), 'graphite');
    S.addStatic(ball(0.14, { x: lx, y: 1.95, z: lz }, 8, 6), lit('#ffe08a')); glow(c, lx, 1.95, lz, 1.2);
    for (const d of [0, 0.3]) { const [rx, rz] = at(-0.5 + d, 0.3), [ex, ez] = at(0.5 + d, -1.1 - d); line(S, [rx, 0.45, rz, rx + 0.5, 1.3, rz - 0.3], 0.03, 3 + d, 'bark'); line(S, [rx + 0.5, 1.3, rz - 0.3, ex, 0.08, ez], 0.012, 6 + d, 'soft'); S.addStatic(ball(0.05, { x: ex, y: 0.05, z: ez }, 5, 4), 'red'); }
    const [bx, bz] = at(-1.2, 0.3); S.addStatic(cyl(0.16, 0.25, { x: bx, y: 0.43, z: bz }, 8, 0.13), 'sky');
    block(0, 0.1, 1.9);
    reedRing(P, at, rng, 9, 3.4, 6.1, 2.5);
  },
});

const PROPS = [
  ({ S, at }) => { const [x, z] = at(-0.15, 0), [y, w] = at(0.25, 0.2); lilyPad(S, x, z, 1, true); lilyPad(S, y, w, 0.8); },
  ({ S, at, block }) => { const [x, z] = at(0, 0); duck(S, x, z, 1.3, 'oat'); block(0, 0, 0.25); },
  ({ S, P, at, rng }) => { for (let i = 0; i < 5; i++) { const [x, z] = at((i - 2) * 0.15, (i % 2) * 0.12); reed(P, x, z, 1.0 + rng.f() * 0.6, rng); } },
  ({ S, at, block }) => { const [x, z] = at(0, 0); stoneAt(S, x, z, 0.35, 0.28); frogOn(S, x, z, 1.1); S.addStatic(cyl(0.35, 0.02, { x, y: 0.01, z }, 8), 'water'); block(0, 0, 0.35); },
  ({ S, at, block }) => { const [x, z] = at(0, 0); S.addStatic(merge([cyl(0.025, 1.4, { x, z, rz: 0.35 }, 5), cyl(0.025, 1.4, { x: x + 0.12, z: z - 0.1, rz: 0.3 }, 5)]), 'wood'); S.addStatic(merge([box(0.15, 0.4, 0.04, { x: x + 0.65, y: 1.05, z, rz: 0.35 }), box(0.15, 0.4, 0.04, { x: x + 0.78, y: 1.0, z: z - 0.1, rz: 0.3 })]), 'oat'); block(0, 0, 0.3); },
  ({ S, at, block }) => { const [x, z] = at(0, 0); S.addStatic(merge([cyl(0.03, 0.7, { x, z }, 5), cyl(0.03, 0.7, { x: x + 0.5 * H, z: z - 0.5 * H }, 5), box(0.7, 0.04, 0.04, { x: x + 0.25 * H, y: 0.62, z: z - 0.25 * H, ry: FACE })]), 'wood'); line(S, [x + 0.1, 0.62, z, x + 0.5 * H, 0.1, z - 0.5 * H + 0.4], 0.012, 4, 'soft'); block(0, 0, 0.35); },
  ({ S, at, rng }) => { for (let i = 0; i < 7; i++) { const [x, z] = at((rng.f() - 0.5) * 0.7, (rng.f() - 0.5) * 0.7); S.addStatic(ball(0.08 + rng.f() * 0.06, { x, y: 0.04, z, sy: 0.55 }, 6, 4), 'stone'); } },
  ({ S, at, block }) => { const [x, z] = at(0, 0); S.addStatic(merge([cyl(0.015, 0.4, { x, z }, 4), cyl(0.015, 0.4, { x: x + 0.05, z }, 4)]), 'mustard'); S.addStatic(ball(0.12, { x, y: 0.5, z, sx: 1.3, sy: 0.8, sz: 0.7, ry: -FACE }, 8, 5), 'mist'); S.addStatic(merge([cyl(0.025, 0.3, { x: x + 0.1 * H, y: 0.5, z: z + 0.1 * H, rz: -0.3 }, 5), ball(0.045, { x: x + 0.2 * H, y: 0.82, z: z + 0.2 * H }, 5, 4)]), 'card'); S.addStatic(cone(0.015, 0.18, { x: x + 0.3 * H, y: 0.83, z: z + 0.3 * H, rz: -Math.PI / 2, ry: -FACE }, 4), 'mustard'); block(0, 0, 0.25); },
  ({ S, at, block }) => { const [x, z] = at(0, 0); S.addStatic(cyl(0.17, 0.05, { x, z }, 8), 'card'); S.addStatic(ball(0.1, { x, y: 0.18, z, sy: 1.1 }, 7, 5), lit('#ffe08a')); },
  ({ S, at, block }) => { const [x, z] = at(0, 0); S.addStatic(merge([cyl(0.18, 0.3, { x, z }, 8), cyl(0.2, 0.03, { x, y: 0.3, z }, 8)]), 'wood'); block(0, 0, 0.25); },
];

const FEATURES = {
  cove({ S, P, at, block, rng }) {
    patch(S, at, 'water', 4.3, rng, 0.2);
    ripple(S, at, rng, 4, 3);
    // a sheltered cove: boathouse at the back, a jetty reaching out, two boats and a lantern
    const [x, z] = at(0, -3.1);
    S.addStatic(box(3.0, 1.8, 2.0, { x, z, ry: FACE }), 'plank');
    S.addStatic(cone(2.5, 1.3, { x, y: 1.8, z, ry: FACE + Math.PI / 4, sx: 1.2 }, 4), 'red');
    const [dx, dz] = at(0, -2.0); S.addStatic(box(1.4, 1.2, 0.06, { x: dx, z: dz, ry: FACE }), 'ink');
    const planks = [];
    for (let i = 0; i < 9; i++) { const [px, pz] = at(2.0, -1.4 + i * 0.32); planks.push(box(0.8, 0.07, 0.28, { x: px, y: 0.4, z: pz, ry: FACE })); }
    S.addStatic(merge(planks), 'wood');
    const [lx, lz] = at(2.0, 1.2); S.addStatic(cyl(0.05, 1.5, { x: lx, y: 0.4, z: lz }, 5), 'graphite'); S.addStatic(ball(0.15, { x: lx, y: 1.95, z: lz }, 7, 5), 'butter');
    for (const [u, v, st] of [[-1.4, 0.6, 'red'], [0.6, 1.4, 'sky']]) { const [bx, bz] = at(u, v); S.addStatic(ball(0.55, { x: bx, y: 0.2, z: bz, sx: 2.2, sy: 0.4, sz: 0.9, ry: FACE }, 12, 7), st); block(u, v, 0.9); }
    block(0, -3.1, 2.0); block(2.0, 0.2, 0.7);
    for (const [u, v] of [[-3.0, -1.0], [3.2, -2.5]]) { const [px, pz] = at(u, v); duck(S, px, pz, 1.1); }
    reedRing(P, at, rng, 14, 0.2, 3.0, 4.3);
  },
  marsh({ S, P, at, block, rng }) {
    patch(S, at, 'water', 4.2, rng, 0.3);
    ripple(S, at, rng, 4, 3);
    for (let i = 0; i < 38; i++) { const t = i * 2.4, d = 0.6 + (i % 8) * 0.5, [x, z] = at(Math.cos(t) * d, Math.sin(t) * d * 0.9); reed(P, x, z, 1.1 + rng.f() * 0.9, rng); }
    for (const [u, v, s] of [[-1.5, 1.0, 1.0], [1.0, -1.2, 0.9], [1.8, 1.3, 0.8]]) { const [x, z] = at(u, v); duck(S, x, z, s); }
    for (const [u, v] of [[-2.2, -0.8], [0.4, 1.9], [2.6, -0.2], [-0.6, -2.0]]) { const [x, z] = at(u, v); lilyPad(S, x, z, 1.1, true); }
    for (let i = 0; i < 5; i++) { const [x, z] = at(-1.8 + i * 0.9, 3.4 + (i % 2) * 0.2); S.addStatic(cyl(0.18, 0.1, { x, z }, 7), 'wood'); }
    const [hx, hz] = at(-0.4, 0.2);
    S.addStatic(merge([cyl(0.02, 1.0, { x: hx, z: hz }, 4), ball(0.28, { x: hx, y: 1.1, z: hz, sx: 1.2, sy: 0.8, ry: -FACE }, 9, 6), cyl(0.045, 0.7, { x: hx + 0.2 * H, y: 1.2, z: hz + 0.2 * H, rz: -0.25 }, 5)]), 'mist');
    block(0, 0, 0.5);
  },
  gazeboIsland(c) {
    const { S, P, at, block, rng } = c;
    patch(S, at, 'water', 4.4, rng, 0.15);
    // a round green island in open water, a gazebo on it and a willow beside, a rowing boat tied up
    patch(S, at, 'lawn', 2.4, rng, 0.2);
    const [x, z] = at(0, 0), R = 1.3, posts = [];
    S.addStatic(cyl(R + 0.1, 0.16, { x, z }, 6), 'plank');
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; posts.push(cyl(0.07, 1.9, { x: x + Math.cos(a) * R, y: 0.16, z: z + Math.sin(a) * R }, 6)); }
    S.addStatic(merge(posts), 'card');
    S.addStatic(cyl(R + 0.15, 0.1, { x, y: 2.05, z }, 6), 'wood'); S.addStatic(cone(R + 0.4, 0.8, { x, y: 2.15, z }, 6), 'sky');
    glow(c, x, 1.8, z, 1.0); S.addStatic(ball(0.12, { x, y: 1.8, z, sy: 1.2 }, 8, 6), lit('#ffe08a'));
    block(0, 0, 1.6);
    const [wx, wz] = at(-1.9, 0.9); tree(S, 'willow', wx, wz, 1.3, rng); block(-1.9, 0.9, 0.5);
    const [bx, bz] = at(2.3, 1.6); S.addStatic(ball(0.5, { x: bx, y: 0.2, z: bz, sx: 2.2, sy: 0.4, sz: 0.9, ry: FACE }, 12, 7), 'red'); block(2.3, 1.6, 0.8);
    for (const [u, v] of [[-3.0, -1.5], [3.2, -2.0], [1.0, 3.2]]) { const [px, pz] = at(u, v); lilyPad(S, px, pz, 1.2, true); }
    const [sx, sz] = at(-3.2, 2.5); swan(S, sx, sz, 1.1);
    reedRing(P, at, rng, 8, 2.5, 5.0, 2.6);
    flowers(P, at, 8, 1.7, 2.2, BANK, rng, 0.5);
  },
  lagoon({ S, P, at, block, rng }) {
    patch(S, at, 'water', 4.4, rng, 0.25);
    ripple(S, at, rng, 3, 3);
    for (let i = 0; i < 24; i++) { const t = i * 2.4, d = 0.4 + (i % 6) * 0.65, [x, z] = at(Math.cos(t) * d, Math.sin(t) * d * 0.9); lilyPad(S, x, z, 0.9 + rng.f() * 0.5, i % 3 === 0); }
    for (const [u, v] of [[-1.4, 0.9], [1.6, -1.1]]) { const [x, z] = at(u, v); stoneAt(S, x, z, 0.4, 0.3); frogOn(S, x, z, 1.1); block(u, v, 0.4); }
    const [bx, bz] = at(0.4, 0.4); swan(S, bx, bz, 1.2, FACE + Math.PI);
    reedRing(P, at, rng, 14, 0.6, 5.6, 4.3);
    flowers(P, at, 5, 4.4, 4.8, BANK, rng, 0.5);
  },
};

export const lakeKit = { scenes: BUILD, centre, dressing: false, props: PROPS, features: FEATURES };

