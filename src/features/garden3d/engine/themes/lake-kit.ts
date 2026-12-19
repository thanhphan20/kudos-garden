/* eslint-disable */
// @ts-nocheck
// The lake island's own dressing: little waterside scenes on its lawn, and a fountain with floating lanterns in the square.
import * as THREE from "three";
import { rgb } from "../palette";
import { ball, box, cone, cyl, merge, slabShape, tf } from "../kit";
import { SQUARE_LAMPS } from "../../layout";
import { mixHex, pond, reed } from "../scenery";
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

export const lakeKit = { scenes: BUILD, centre, dressing: false };
