/* eslint-disable */
// @ts-nocheck
// The fairy island's own dressing: small magical scenes on its lawn, and a giant glowing toadstool with a crystal
// cluster in the square.
import * as THREE from "three";
import { rgb } from "../palette";
import { ball, box, cone, cyl, merge, slabShape, tf } from "../kit";
import { SQUARE_LAMPS } from "../../layout";
import { mixHex, mushroom, tree, wildflower } from "../scenery";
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

// ---- more scenes, small props for cell corners, and big countryside features ----
const CRYSTAL = ['#b590ec', '#7fd6e6', '#f79cb3'];
const crystal = (S, x, z, h, hex, rx = 0, rz = 0) => S.addStatic(merge([cyl(0.1 * h, h * 0.7, { x, z, rx, rz }, 5, 0.06 * h), cone(0.1 * h, 0.3 * h, { x: x - rz * h * 0.7, y: h * 0.7, z: z + rx * h * 0.7 }, 5)]), lit(hex, 0.85));
const stumpHouse = (c, x, z, s, h, cap, lit_ = true) => {
  const { S } = c;
  S.addStatic(cyl(0.65 * s, h, { x, z }, 11, 0.5 * s), 'bark');
  S.addStatic(ball(0.8 * s, { x, y: h + 0.05, z, sy: 0.6 }, 12, 7), cap);
  S.addStatic(cyl(0.22 * s, 0.05, { x: x + 0.55 * s * H, y: 0.1 * s, z: z + 0.55 * s * H, rx: Math.PI / 2, ry: FACE }, 10), 'wood');
  if (lit_) { const wx = x + 0.5 * s * H + 0.2 * s, wz = z + 0.5 * s * H - 0.2 * s; S.addStatic(ball(0.13 * s, { x: wx, y: h * 0.65, z: wz, sz: 0.3, ry: FACE }, 7, 5), 'butter'); glow(c, wx, h * 0.65, wz, 0.9, 0.8); }
};
const snail = (S, x, z, s = 1) => { S.addStatic(ball(0.1 * s, { x, y: 0.1 * s, z, sx: 1.8, sy: 0.55, ry: -FACE }, 7, 5), 'oat'); S.addStatic(ball(0.13 * s, { x: x - 0.02, y: 0.2 * s, z: z + 0.02, sx: 0.8, sz: 0.5, ry: FACE }, 8, 6), 'clay'); };
const glowFlower = (c, x, z, h, hex) => {
  const { S } = c;
  S.addStatic(cyl(0.025, h, { x, z }, 5, 0.02), 'moss');
  S.addStatic(ball(0.12, { x: x + 0.05, y: h, z, sy: 1.2 }, 8, 6), lit(hex, 0.85));
  glow(c, x + 0.05, h, z, 0.7, 0.7);
};

Object.assign(BUILD, {
  fairyDoor(c) {
    const { S, P, at, block, rng } = c;
    patch(S, at, 'lawn', 2.5, rng);
    // a great root-swollen trunk with a round blue door at the foot, a lit window and a tiny stair
    const [x, z] = at(0, -0.5);
    S.addStatic(cyl(0.85, 2.6, { x, z }, 11, 0.5), 'bark');
    for (let i = 0; i < 4; i++) { const a = i * 1.7 + 0.6; S.addStatic(cyl(0.12, 1.0, { x: x + Math.cos(a) * 0.8, y: 0.05, z: z + Math.sin(a) * 0.8, rz: -Math.cos(a) * 1.0, rx: Math.sin(a) * 1.0 }, 5, 0.04), 'bark'); }
    S.addStatic(ball(1.6, { x, y: 3.0, z, sy: 0.6 }, 12, 8), 'canopy');
    const [dx, dz] = at(0, 0.4);
    S.addStatic(cyl(0.34, 0.06, { x: dx, y: 0.1, z: dz, rx: Math.PI / 2, ry: FACE }, 12), 'sky');
    S.addStatic(ball(0.04, { x: dx + 0.1 * H, y: 0.45, z: dz + 0.1 * H }, 5, 4), 'mustard');
    glow(c, dx, 0.5, dz, 1.2);
    const [wx, wz] = at(0.6, 0.2); S.addStatic(ball(0.15, { x: wx, y: 1.3, z: wz, sz: 0.3, ry: FACE }, 7, 5), 'butter'); glow(c, wx, 1.3, wz, 0.9);
    for (let i = 0; i < 3; i++) { const [sx, sz] = at(-0.2 + i * 0.1, 0.9 + i * 0.3); S.addStatic(cyl(0.2 - i * 0.04, 0.05, { x: sx, y: 0.03, z: sz, sx: 1.3 }, 8), 'stone'); }
    const [mx, mz] = at(1.4, 0.9); mushroom(S, mx, mz, 2.2, 'red'); mushroom(S, mx - 0.3, mz + 0.2, 1.4, 'blush');
    block(0, -0.5, 1.1); block(1.4, 0.9, 0.3);
    flowers(P, at, 9, 1.6, 2.5, MAGIC, rng, 0.5);
  },
  moonflowers(c) {
    const { S, P, at, block, rng } = c;
    // big pale blooms that open at night, ringed by drifting glow
    for (let i = 0; i < 7; i++) {
      const t = i * 2.4, d = i === 0 ? 0 : 0.7 + (i % 3) * 0.55, u = Math.cos(t) * d, v = Math.sin(t) * d, [x, z] = at(u, v), h = 0.7 + rng.f() * 0.8;
      S.addStatic(cyl(0.035, h, { x, z }, 5, 0.03), 'moss');
      const petals = []; for (let k = 0; k < 6; k++) { const a = k * 1.047; petals.push(ball(0.12, { x: x + Math.cos(a) * 0.17, y: h + 0.04, z: z + Math.sin(a) * 0.17, sx: 1.5, sy: 0.35, ry: -a }, 6, 4)); }
      S.addStatic(merge(petals), lit('#f4f1ff', 0.9));
      S.addStatic(ball(0.07, { x, y: h + 0.07, z }, 6, 4), lit('#ffe08a', 0.95));
      S.addStatic(ball(0.18, { x: x + 0.05, y: 0.1, z: z - 0.1, sx: 1.5, sy: 0.4 }, 6, 4), 'leaf');
      glow(c, x, h + 0.1, z, 1.0, 0.8); block(u, v, 0.25);
    }
    for (let i = 0; i < 6; i++) { const t = i * 1.3, [x, z] = at(Math.cos(t) * 1.9, Math.sin(t) * 1.9); S.addStatic(ball(0.04, { x, y: 0.6 + (i % 3) * 0.4, z }, 5, 4), lit('#fff0b0')); glow(c, x, 0.6 + (i % 3) * 0.4, z, 0.5, 0.6); }
    flowers(P, at, 10, 1.6, 2.6, MAGIC, rng, 0.5);
  },
  crystalPool(c) {
    const { S, P, at, block, rng } = c;
    patch(S, at, 'water', 1.7, rng, 0.2);
    // a round pool whose rim is crystals; the water glows
    const [x, z] = at(0, 0);
    S.addStatic(cyl(0.35, 0.02, { x, y: 0.05, z }, 12, 0.3), lit('#9fe3f0', 0.7));
    glow(c, x, 0.3, z, 2.0, 0.9);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, d = 1.55 + (i % 2) * 0.2; const [px, pz] = at(Math.cos(a) * d, Math.sin(a) * d); crystal(S, px, pz, 0.5 + (i % 4) * 0.25, CRYSTAL[i % 3], Math.sin(a) * 0.3, -Math.cos(a) * 0.3); if (i % 2 === 0) glow(c, px, 0.4, pz, 0.7, 0.8); block(Math.cos(a) * d, Math.sin(a) * d, 0.25); }
    for (let i = 0; i < 3; i++) { const [px, pz] = at(Math.cos(i * 2.1) * 0.7, Math.sin(i * 2.1) * 0.7); S.addStatic(cyl(0.24, 0.03, { x: px, y: 0.06, z: pz }, 8), 'olive'); }
    flowers(P, at, 8, 2.0, 2.7, MAGIC, rng, 0.4);
  },
  glowLog(c) {
    const { S, P, at, block, rng } = c;
    patch(S, at, 'lawn', 2.4, rng);
    // a hollow log on its side, ring fungus up the flank and glow-worms in the dark of the hollow
    const [x, z] = at(0, 0);
    S.addStatic(ball(0.5, { x, y: 0.5, z, sx: 2.8, sy: 1, sz: 1, ry: FACE }, 12, 8), 'bark');
    const [ex, ez] = at(1.3, 0); S.addStatic(ball(0.34, { x: ex, y: 0.5, z: ez, sx: 0.25, ry: FACE }, 8, 6), 'ink');
    for (let i = 0; i < 6; i++) { const u = -1.1 + i * 0.45, [px, pz] = at(u, 0.5); S.addStatic(ball(0.1, { x: px, y: 0.6 + (i % 2) * 0.25, z: pz, sx: 1.5, sy: 0.4 }, 6, 4), CAPS[i % 4]); }
    for (let i = 0; i < 8; i++) { const [px, pz] = at(-0.4 + (i % 4) * 0.3, 0.1 + (i % 2) * 0.1); S.addStatic(ball(0.035, { x: px, y: 0.5 + (i % 3) * 0.1, z: pz }, 5, 4), lit('#c8ff7a')); }
    glow(c, x, 0.55, z, 1.4, 0.9);
    for (const [u, v, s] of [[-1.6, 1.0, 2.0], [1.3, 1.2, 1.6], [1.8, -1.0, 2.4]]) { const [px, pz] = at(u, v); mushroom(S, px, pz, s, 'red'); block(u, v, 0.25); }
    block(0, 0, 1.4);
    flowers(P, at, 8, 1.8, 2.5, MAGIC, rng, 0.4);
  },
  tinyWell(c) {
    const { S, P, at, block, rng } = c;
    patch(S, at, 'cobble', 1.8, rng);
    // a toadstool-roofed wishing well with a bucket, coins glinting and a stack of acorn cups
    const [x, z] = at(0, 0);
    S.addStatic(cyl(0.7, 0.7, { x, z }, 12), 'stone'); S.addStatic(cyl(0.55, 0.04, { x, y: 0.62, z }, 12), 'water');
    S.addStatic(merge([cyl(0.05, 1.5, { x: x - 0.6 * H, y: 0.7, z: z + 0.6 * H }, 5), cyl(0.05, 1.5, { x: x + 0.6 * H, y: 0.7, z: z - 0.6 * H }, 5)]), 'wood');
    S.addStatic(ball(0.95, { x, y: 2.15, z, sy: 0.55 }, 12, 7), 'red');
    const sp = []; for (let i = 0; i < 5; i++) sp.push(ball(0.09, { x: x + Math.cos(i * 1.3) * 0.55, y: 2.45 - Math.abs(Math.cos(i * 1.3)) * 0.05, z: z + Math.sin(i * 1.3) * 0.55, sy: 0.4 }, 6, 4));
    S.addStatic(merge(sp), 'card');
    line(S, [x, 2.2, z, x, 1.0, z], 0.02, 3, 'soft'); S.addStatic(cyl(0.1, 0.15, { x, y: 0.85, z }, 8), 'wood');
    glow(c, x, 1.0, z, 1.1, 0.8);
    for (let i = 0; i < 4; i++) { const [px, pz] = at(1.2 + i * 0.12, 0.3 + (i % 2) * 0.3); S.addStatic(cyl(0.07, 0.07, { x: px, z: pz }, 6, 0.04), 'oat'); }
    block(0, 0, 0.8);
    flowers(P, at, 8, 1.7, 2.5, MAGIC, rng, 0.5);
  },
  teaParty(c) {
    const { S, P, at, block, rng } = c;
    patch(S, at, 'lawn', 2.5, rng);
    // a long mossy log laid as a table, a toadstool seat each side, cups, a cake and candles
    const [x, z] = at(0, 0);
    S.addStatic(cyl(0.38, 2.6, { x, y: 0.45, z, rz: Math.PI / 2, ry: FACE }, 10, 0.34), 'bark');
    S.addStatic(box(2.5, 0.05, 0.5, { x, y: 0.82, z, ry: FACE }), 'moss');
    S.addStatic(merge([cyl(0.2, 0.15, { x, y: 0.85, z }, 10), cyl(0.15, 0.12, { x, y: 1.0, z }, 10)]), 'blush');
    S.addStatic(ball(0.05, { x, y: 1.2, z, sy: 1.4 }, 6, 5), lit('#ffd040')); glow(c, x, 1.2, z, 1.3);
    for (let i = 0; i < 4; i++) { const [px, pz] = at(-0.9 + i * 0.6, 0); S.addStatic(cyl(0.06, 0.08, { x: px, y: 0.87, z: pz }, 6, 0.04), 'card'); }
    for (const [i, [u, v]] of [[-1.0, 0.9], [0.1, 1.0], [1.0, 0.9], [-0.5, -0.9], [0.7, -0.9]].entries()) { const [px, pz] = at(u, v); S.addStatic(cyl(0.14, 0.3, { x: px, z: pz }, 8, 0.1), 'oat'); S.addStatic(ball(0.3, { x: px, y: 0.3, z: pz, sy: 0.45 }, 9, 6), CAPS[i % 4]); block(u, v, 0.3); }
    block(0, 0, 1.4);
    flowers(P, at, 8, 1.9, 2.5, MAGIC, rng, 0.5);
  },
});

const PROPS = [
  (c) => { const { S, at, block } = c; for (const [u, v, s] of [[0, 0, 2.0], [0.35, 0.2, 1.3], [-0.3, 0.3, 1.0]]) { const [x, z] = at(u, v); mushroom(S, x, z, s, CAPS[Math.round(s * 3) % 4]); } block(0, 0, 0.4); },
  (c) => { const [x, z] = c.at(0, 0); glowFlower(c, x, z, 0.7, '#f79cb3'); c.block(0, 0, 0.15); },
  (c) => { const { S, at, block } = c; const [x, z] = at(0, 0); S.addStatic(merge([cyl(0.03, 0.9, { x, z }, 5), cyl(0.05, 0.02, { x, y: 0.9, z }, 6)]), 'graphite'); S.addStatic(ball(0.12, { x, y: 1.0, z, sy: 1.2 }, 8, 6), lit('#ffe08a')); glow(c, x, 1.0, z, 1.1); block(0, 0, 0.15); },
  (c) => { const { S, at, block } = c; for (let i = 0; i < 7; i++) { const [x, z] = at(Math.cos(i * 2.1) * 0.2 * (1 + i % 2), Math.sin(i * 2.1) * 0.2); S.addStatic(merge([ball(0.08, { x, y: 0.06 + (i > 4 ? 0.1 : 0), z, sy: 1.0 }, 6, 5), cone(0.05, 0.05, { x, y: 0.14 + (i > 4 ? 0.1 : 0), z }, 5)]), 'oat'); } block(0, 0, 0.35); },
  (c) => { const { S, at, block } = c; const [x, z] = at(0, 0); S.addStatic(merge([cyl(0.02, 0.9, { x, z, rz: 0.2 }, 4), cyl(0.02, 0.9, { x: x + 0.2, z, rz: 0.2 }, 4), ...[0.2, 0.4, 0.6, 0.8].map(y => box(0.22, 0.02, 0.02, { x: x + 0.1 + y * 0.18, y, z, ry: FACE }))]), 'wood'); block(0, 0, 0.3); },
  (c) => { const { S, at, block, rng } = c; const [x, z] = at(0, 0); for (let i = 0; i < 3; i++) crystal(S, x + (i - 1) * 0.15, z + (i % 2) * 0.1, 0.5 + i * 0.12, CRYSTAL[i], (i - 1) * 0.2, 0); glow(c, x, 0.4, z, 0.8, 0.8); block(0, 0, 0.3); },
  (c) => { const { S, at, block } = c; const [x, z] = at(0, 0); snail(S, x, z, 1.5); block(0, 0, 0.15); },
  (c) => { const { S, at, rng } = c; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, [x, z] = at(Math.cos(a) * 0.4, Math.sin(a) * 0.4); S.addStatic(ball(0.07 + rng.f() * 0.03, { x, y: 0.04, z, sy: 0.55 }, 6, 4), 'stone'); } },
  (c) => { const { S, at, block } = c; const [x, z] = at(0, 0); S.addStatic(cyl(0.3, 0.35, { x, z }, 9, 0.25), 'bark'); S.addStatic(cyl(0.12, 0.03, { x: x + 0.2 * H, y: 0.12, z: z + 0.2 * H, rx: Math.PI / 2, ry: FACE }, 8), 'sky'); block(0, 0, 0.3); },
  (c) => { const { S, P, at, rng } = c; for (let i = 0; i < 5; i++) { const [x, z] = at((i - 2) * 0.12, (i % 2) * 0.15); wildflower(P, x, z, 0.35 + (i % 3) * 0.1, MAGIC[i % 5], rng); } },
];

const FEATURES = {
  mushroomForest(c) {
    const { S, P, at, block, rng } = c;
    patch(S, at, 'lawn', 4.2, rng, 0.25);
    for (let i = 0; i < 16; i++) {
      const t = i * 2.4, d = 0.7 + (i % 6) * 0.65, u = Math.cos(t) * d, v = Math.sin(t) * d * 0.9, [x, z] = at(u, v), s = 1.2 + rng.f() * 1.0;
      tree(S, 'mushroom', x, z, s, rng); block(u, v, 0.3 * s);
      if (i % 4 === 0) glow(c, x, 1.6 * s, z, 1.4 * s, 0.7);
    }
    for (let i = 0; i < 18; i++) { const t = i * 1.7, d = 0.6 + (i % 7) * 0.55, [x, z] = at(Math.cos(t) * d, Math.sin(t) * d * 0.9); mushroom(S, x, z, 1.5 + rng.f() * 1.5, CAPS[i % 4]); }
    flowers(P, at, 10, 3.0, 4.4, MAGIC, rng, 0.5);
  },
  fairyVillage(c) {
    const { S, P, at, block, rng } = c;
    patch(S, at, 'lawn', 4.2, rng, 0.2);
    // a ring of stump houses round a toadstool green, joined by stepping stones and strung with lights
    const homes = [[-2.8, -1.2, 1.1, 1.8], [-0.8, -2.6, 0.9, 1.5], [1.8, -2.0, 1.0, 1.7], [2.9, 0.4, 0.85, 1.3], [1.2, 2.5, 1.0, 1.6], [-1.8, 1.9, 0.9, 1.4]];
    for (const [i, [u, v, s, h]] of homes.entries()) { const [x, z] = at(u, v); stumpHouse(c, x, z, s, h, CAPS[i % 4]); block(u, v, 0.9 * s); }
    const [mx, mz] = at(0, 0); mushroom(S, mx, mz, 3.0, 'red'); block(0, 0, 0.5); glow(c, mx, 0.8, mz, 1.5, 0.8);
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, [x, z] = at(Math.cos(a) * 1.5, Math.sin(a) * 1.5); S.addStatic(cyl(0.13, 0.04, { x, y: 0.02, z, sx: 1.3 }, 7), 'stone'); }
    const [lx, lz] = at(-3.6, 0.4); glowFlower(c, lx, lz, 1.0, '#7fd6e6');
    flowers(P, at, 10, 3.3, 4.5, MAGIC, rng, 0.5);
  },
  moonGlade(c) {
    const { S, P, at, block, rng } = c;
    patch(S, at, 'lawn', 4.2, rng, 0.2);
    // a circle of tall standing stones round a glowing crystal altar, moonflowers in the gaps
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * 6.283, u = Math.cos(a) * 3.0, v = Math.sin(a) * 2.8, [x, z] = at(u, v), h = 1.3 + (i % 3) * 0.4;
      S.addStatic(box(0.55, h, 0.3, { x, y: 0, z, ry: -a, rz: (i % 2 ? 0.04 : -0.04) }), 'stone');
      S.addStatic(cone(0.3, 0.2, { x, y: h, z, ry: -a }, 4), 'stone');
      S.addStatic(ball(0.06, { x, y: h * 0.6, z: z + 0.16 }, 5, 4), lit('#7fd6e6', 0.8));
      block(u, v, 0.35);
      if (i % 3 === 0) glow(c, x, h * 0.6, z, 0.8, 0.7);
    }
    const [cx, cz] = at(0, 0);
    S.addStatic(cyl(0.6, 0.4, { x: cx, z: cz }, 8, 0.5), 'stone');
    for (let i = 0; i < 3; i++) crystal(S, cx + (i - 1) * 0.2, cz + (i % 2) * 0.15, 0.9 + i * 0.3, CRYSTAL[i], (i - 1) * 0.12, 0);
    glow(c, cx, 1.0, cz, 2.4, 0.9); block(0, 0, 0.8);
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.5, [x, z] = at(Math.cos(a) * 1.7, Math.sin(a) * 1.7); glowFlower(c, x, z, 0.6 + (i % 3) * 0.2, i % 2 ? '#f4f1ff' : '#b590ec'); }
    flowers(P, at, 8, 3.4, 4.5, MAGIC, rng, 0.5);
  },
  giantMeadow(c) {
    const { S, P, at, block, rng } = c;
    patch(S, at, 'lawn', 4.3, rng, 0.25);
    // flowers taller than a person: stalks, big heads in fairy colours, and mushrooms at their feet
    for (let i = 0; i < 12; i++) {
      const t = i * 2.4, d = 0.6 + (i % 5) * 0.75, u = Math.cos(t) * d, v = Math.sin(t) * d * 0.9, [x, z] = at(u, v), h = 1.6 + rng.f() * 1.4, hex = MAGIC[i % 5];
      S.addStatic(cyl(0.05, h, { x, z, rz: 0.04 }, 5, 0.04), 'moss');
      S.addStatic(ball(0.28, { x: x + 0.04, y: 0.15, z: z - 0.15, sx: 1.8, sy: 0.35 }, 7, 5), 'leaf');
      const petals = []; for (let k = 0; k < 7; k++) { const a = k * 0.9; petals.push(ball(0.17, { x: x + Math.cos(a) * 0.3, y: h + Math.sin(a) * 0.3 * 0.6, z: z + Math.sin(a) * 0.12, sx: 1.2, sy: 0.7 }, 6, 4)); }
      S.addStatic(merge(petals), lit(hex, 0.75));
      S.addStatic(ball(0.15, { x, y: h, z, sz: 0.5 }, 7, 5), lit('#ffd640', 0.85));
      if (i % 3 === 0) glow(c, x, h, z, 1.2, 0.7);
      block(u, v, 0.25);
    }
    for (let i = 0; i < 9; i++) { const t = i * 1.9, [x, z] = at(Math.cos(t) * (1 + (i % 4) * 0.8), Math.sin(t) * (1 + (i % 4) * 0.8)); mushroom(S, x, z, 1.4 + rng.f(), CAPS[i % 4]); }
    flowers(P, at, 12, 1.5, 4.4, MAGIC, rng, 0.6);
  },
};

export const fairyKit = { scenes: BUILD, centre, dressing: false, props: PROPS, features: FEATURES };

