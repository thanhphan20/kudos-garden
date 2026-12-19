/* eslint-disable */
// @ts-nocheck
// The fairy island's own dressing: small magical scenes on its lawn, and a giant glowing toadstool with a crystal
// cluster in the square.
import * as THREE from "three";
import { rgb } from "../palette";
import { ball, box, cone, cyl, merge, slabShape, tf } from "../kit";
import { SQUARE_LAMPS } from "../../layout";
import { mixHex, mushroom } from "../scenery";
import { FACE, arch, flowers, glow, line, lit, patch } from "./kit-b-util";

const H = Math.SQRT1_2;
const MAGIC = ['#b590ec', '#f79cb3', '#ffffff', '#7fd6e6', '#ffd640'];
const CAPS = ['red', 'blush', 'butter', 'heather'];

const BUILD = {
  ring(c) {
    const { S, P, at, block, rng } = c;
    patch(S, at, 'lawn', 2.6, rng);
    // a ring of toadstools with sparkles in the middle
    const n = 12;
    for (let i = 0; i < n; i++) {
      const t = i / n * Math.PI * 2, d = 2.1 + (i % 2) * 0.12, [x, z] = at(Math.cos(t) * d, Math.sin(t) * d);
      mushroom(S, x, z, 1.7 + rng.f() * 1.2, CAPS[i % 4]);
      block(Math.cos(t) * d, Math.sin(t) * d, 0.3);
      if (i % 3 === 0) glow(c, x, 0.4, z, 0.7, 0.7);
    }
    for (const [u, v, s] of [[-0.3, -0.2, 3.2], [0.6, 0.4, 2.0]]) { const [x, z] = at(u, v); mushroom(S, x, z, s, 'red'); block(u, v, 0.4); }
    const spots = [];
    for (let i = 0; i < 6; i++) { const [x, z] = at(-0.3 + 0.2 * Math.cos(i), -0.2 + 0.2 * Math.sin(i)); spots.push(ball(0.04, { x, y: 0.55 + 0.13 * (i % 3), z }, 5, 4)); }
    S.addStatic(merge(spots), 'card');
    flowers(P, at, 8, 0.8, 1.7, MAGIC, rng, 0.4);
  },
  stumps(c) {
    const { S, P, at, block, rng } = c;
    // two hollow tree stumps lived in: a round door, a glowing window, a toadstool roof
    for (const [u, v, h, s, cap] of [[-0.9, -0.5, 1.7, 1.0, 'red'], [1.0, 0.5, 1.3, 0.85, 'heather']]) {
      const [x, z] = at(u, v);
      S.addStatic(cyl(0.65 * s, h, { x, z }, 11, 0.5 * s), 'bark');
      S.addStatic(cyl(0.48 * s, 0.04, { x, y: h, z }, 11), 'oat');
      S.addStatic(ball(0.7 * s, { x, y: h + 0.1, z, sy: 0.55 }, 12, 7), cap);
      S.addStatic(merge([cyl(0.04 * s, 0.1, { x: x + 0.2 * s, y: h + 0.35 * s, z: z - 0.1 * s }, 5)]), 'card');
      const [dx, dz] = [x + 0.55 * s * H, z + 0.55 * s * H];
      S.addStatic(cyl(0.2 * s, 0.05, { x: dx, y: 0.1 * s, z: dz, rx: Math.PI / 2, ry: FACE }, 10), 'wood');
      S.addStatic(ball(0.22 * s, { x: dx - 0.01, y: 0.26 * s, z: dz - 0.01, sz: 0.2, ry: FACE }, 8, 6), 'butter');
      glow(c, dx, 0.4, dz, 1.1);
      const [wx, wz] = [x + 0.5 * s * H + 0.2 * s, z + 0.5 * s * H - 0.2 * s];
      S.addStatic(ball(0.14 * s, { x: wx + 0.0, y: h * 0.7, z: wz, sz: 0.3, ry: FACE }, 7, 5), 'butter');
      glow(c, wx, h * 0.7, wz, 0.9);
      block(u, v, 0.9);
    }
    for (let i = 0; i < 4; i++) { const [x, z] = at(0.2 + i * 0.25, 0.3 - i * 0.25); S.addStatic(cyl(0.12, 0.04, { x, y: 0.02, z, sx: 1.2 }, 7), 'stone'); }
    flowers(P, at, 9, 1.8, 2.5, MAGIC, rng, 0.5);
  },
  glowFlowers(c) {
    const { S, P, at, block, rng } = c;
    // tall bell flowers that give off light
    for (let i = 0; i < 9; i++) {
      const t = i * 2.4, d = i === 0 ? 0 : 0.8 + (i % 3) * 0.55, u = Math.cos(t) * d, v = Math.sin(t) * d, [x, z] = at(u, v), h = 0.8 + rng.f() * 1.0, hex = MAGIC[i % 4];
      S.addStatic(cyl(0.03, h, { x, z, rz: 0.05 }, 5, 0.025), 'moss');
      S.addStatic(ball(0.12, { x: x + 0.07, y: h - 0.02, z, sx: 0.9, sy: 1.2 }, 8, 6), lit(hex, 0.85));
      S.addStatic(cone(0.1, 0.15, { x: x + 0.07, y: h - 0.2, z, rz: Math.PI }, 8), lit(mixHex(hex, '#ffffff', 0.4), 0.9));
      S.addStatic(ball(0.15, { x: x + 0.05, y: 0.12, z: z - 0.1, sy: 0.4, sx: 1.4 }, 6, 4), 'leaf');
      glow(c, x + 0.07, h - 0.1, z, 0.8 + 0.2 * (i % 2), 0.8);
      block(u, v, 0.25);
    }
    flowers(P, at, 14, 1.2, 2.5, MAGIC, rng, 0.7);
  },
  table(c) {
    const { S, P, at, block, rng } = c;
    patch(S, at, 'lawn', 2.4, rng);
    // a toadstool table with toadstool stools, acorn cups, a candle and a tiny teapot
    const [x, z] = at(0, 0);
    S.addStatic(cyl(0.25, 0.75, { x, z }, 9, 0.18), 'card');
    S.addStatic(ball(0.8, { x, y: 0.75, z, sy: 0.22 }, 14, 7), 'red');
    S.addStatic(merge([0, 1, 2, 3, 4].map(i => ball(0.07, { x: x + Math.cos(i * 1.3) * 0.5, y: 0.89 + (i % 2) * 0.02, z: z + Math.sin(i * 1.3) * 0.5, sy: 0.4 }, 6, 4))), 'card');
    block(0, 0, 1.0);
    for (const [i, [u, v, s]] of [[-1.3, 0.4, 1.0], [0.3, 1.4, 0.9], [1.3, -0.5, 1.1], [-0.4, -1.3, 0.9]].entries()) {
      const [sx, sz] = at(u, v);
      S.addStatic(cyl(0.16 * s, 0.35 * s, { x: sx, z: sz }, 8, 0.12 * s), 'oat');
      S.addStatic(ball(0.34 * s, { x: sx, y: 0.35 * s, z: sz, sy: 0.45 }, 10, 6), CAPS[i]);
      block(u, v, 0.35);
    }
    S.addStatic(merge([ball(0.09, { x: x + 0.28, y: 0.97, z: z - 0.2, sy: 0.8 }, 7, 5), cyl(0.02, 0.1, { x: x + 0.38, y: 0.97, z: z - 0.2, rz: -0.7 }, 4)]), 'sky');
    S.addStatic(merge([0, 1].map(i => cyl(0.06, 0.08, { x: x - 0.3 + i * 0.12, y: 0.95, z: z + 0.2 - i * 0.2 }, 6, 0.04))), 'wood');
    S.addStatic(cyl(0.025, 0.2, { x: x - 0.05, y: 0.95, z: z + 0.05 }, 5), 'butter');
    S.addStatic(ball(0.05, { x: x - 0.05, y: 1.2, z: z + 0.05, sy: 1.4 }, 6, 5), lit('#ffd040'));
    glow(c, x - 0.05, 1.2, z + 0.05, 1.3);
    flowers(P, at, 6, 1.9, 2.5, MAGIC, rng, 0.4);
  },
  lightArch(c) {
    const { S, P, at, block, rng } = c;
    patch(S, at, 'cobble', 1.7, rng);
    // a twisted-branch arch hung with fairy lights
    const [x, z] = at(0, 0), R = 1.2, top = 1.5;
    S.addStatic(merge([arch(R, 0.07, { x, y: top, z, ry: FACE }, 6, 18), ...[-1, 1].map(s => cyl(0.08, top, { x: x + s * R * H, z: z - s * R * H }, 6, 0.06))]), 'bark');
    S.addStatic(merge([arch(R * 0.97, 0.03, { x: x + 0.04, y: top + 0.03, z: z + 0.04, ry: FACE + 0.3 }, 5, 18)]), 'moss');
    const leaves = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14 * Math.PI, px = x + Math.cos(t) * R * H, pz = z - Math.cos(t) * R * H, py = top + Math.sin(t) * R;
      if (i % 2 === 0) leaves.push(ball(0.13, { x: px, y: py, z: pz, sy: 0.8 }, 6, 4));
      if (i % 2 === 1) { S.addStatic(ball(0.06, { x: px + 0.04, y: py - 0.08, z: pz + 0.07 }, 6, 5), lit(MAGIC[i % 5], 0.95)); if (i % 3 === 1) glow(c, px + 0.04, py - 0.08, pz + 0.07, 0.8, 0.8); }
    }
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const px = x + s * R * H, pz = z - s * R * H; S.addStatic(ball(0.05, { x: px + 0.1, y: 0.3 + k * 0.38, z: pz + 0.1 }, 5, 4), lit(MAGIC[(k + 2) % 5], 0.95)); leaves.push(ball(0.12, { x: px, y: 0.3 + k * 0.38, z: pz, sy: 0.8 }, 6, 4)); }
    S.addStatic(merge(leaves), 'foliage');
    block(0, 0, 1.6);
    for (const s of [-1, 1]) { const [px, pz] = at(s * 1.6, 0.8); mushroom(S, px, pz, 2.0, CAPS[(s + 3) % 4]); block(s * 1.6, 0.8, 0.3); }
    flowers(P, at, 10, 1.5, 2.5, MAGIC, rng, 0.6);
  },
};

// the giant glowing toadstool, a crystal cluster at its foot
function centre(T, { colour, thanks, g, rng }) {
  T.glows = [];
  const disc = (R, n = 28) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * 6.283) * R, Math.sin(i / n * 6.283) * R]);
  T.addStatic(slabShape(disc(3.3), 0.03, 0.02), 'lawn', { order: [0.2, 0.5] });
  const sh = 2.7 * g, cap = 2.5 * g;
  T.addStatic(merge([cyl(0.62 * g, sh, {}, 12, 0.38 * g), cyl(0.95 * g, 0.4, {}, 12, 0.62 * g)]), 'card');
  T.addStatic(cyl(0.9 * g, 0.06, { y: sh - 0.35, rx: 0 }, 14, 0.5), 'blush');           // the ring on the stem
  const hat = lit(colour, 0.8), lite = lit(mixHex(colour, '#ffffff', 0.55), 0.85);
  T.addStatic(ball(cap, { y: sh + 0.1, sy: 0.62 }, 20, 12), hat);
  T.addStatic(cyl(cap * 0.98, 0.1, { y: sh - 0.1 }, 20, cap * 0.7), 'card');            // the gills' edge
  const spots = [];
  for (let i = 0; i < 12; i++) {
    const a = Math.PI / 4 + (i - 5.5) * 0.3 + (rng.f() - 0.5) * 0.15, b = 0.35 + rng.f() * 0.9, r = cap * 0.97;
    spots.push(ball((0.2 + rng.f() * 0.2) * g, { x: Math.cos(a) * r * Math.sin(b), y: sh + 0.1 + Math.cos(b) * r * 0.62, z: Math.sin(a) * r * Math.sin(b), sy: 0.45 }, 8, 6));
  }
  T.addStatic(merge(spots), lite);
  T.glows.push([0, sh - 0.3, 0, 3.2, 0.8], [0.9, sh + 0.9, 0.9, 2.2, 0.7]);
  // crystals at the foot
  const cr = [lit('#b590ec', 0.85), lit('#7fd6e6', 0.9), lit('#f79cb3', 0.85)];
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2 + 0.5, d = 1.5 + (i % 3) * 0.35, h = 0.7 + ((i * 7) % 5) * 0.2, x = Math.cos(a) * d, z = Math.sin(a) * d;
    T.addStatic(merge([cyl(0.12, h, { x, z, rz: Math.cos(a) * 0.25, rx: -Math.sin(a) * 0.25 }, 5, 0.06), cone(0.12, 0.3, { x: x - Math.cos(a) * 0.25 * h, y: h, z: z + Math.sin(a) * 0.25 * h }, 5)]), cr[i % 3]);
    if (i % 2 === 0) T.glows.push([x, h * 0.8, z, 0.9, 0.9]);
  }
  // a small toadstool in the team's colour for every thank-you, ringed round the crystals
  const n = Math.min(36, 7 + thanks);
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + 0.2, d = 2.55 + (i % 3) * 0.28, x = Math.cos(a) * d, z = Math.sin(a) * d, s = 1.4 + (i % 4) * 0.35;
    T.addStatic(cyl(0.05 * s, 0.2 * s, { x, z }, 7, 0.04 * s), 'card');
    T.addStatic(ball(0.14 * s, { x, y: 0.2 * s, z, sy: 0.62 }, 9, 6), i % 3 ? hat : lite);
    if (i % 4 === 0) T.glows.push([x, 0.3 * s, z, 0.7, 0.7]);
  }
  // fairy lights from the lamps up to the cap
  for (const [lx, lz] of SQUARE_LAMPS) {
    const k = 9, pts = [];
    for (let i = 0; i <= k; i++) { const t = i / k; pts.push(lx * (1 - t * 0.7), 3.15 + (sh + 0.6 - 3.15) * t - Math.sin(t * Math.PI) * 0.5, lz * (1 - t * 0.7)); }
    line(T, pts, 0.02, lx * 3 + lz);
    for (let i = 2; i < k; i += 2) { T.addStatic(ball(0.07, { x: pts[i * 3], y: pts[i * 3 + 1] - 0.07, z: pts[i * 3 + 2] }, 6, 5), lit('#fff0b0')); T.glows.push([pts[i * 3], pts[i * 3 + 1] - 0.07, pts[i * 3 + 2], 0.7, 0.7]); }
  }
}

export const fairyKit = { scenes: BUILD, centre, dressing: false };
