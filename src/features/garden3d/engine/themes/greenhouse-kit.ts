/* eslint-disable */
// @ts-nocheck
// The greenhouse island's own dressing: a market-gardener's scenes on its lawn, and a giant flower in the square.
import * as THREE from "three";
import { rgb } from "../palette";
import { ball, box, boxC, cone, cyl, merge, slabShape, tf } from "../kit";
import { SQUARE_LAMPS } from "../../layout";
import { mixHex } from "../scenery";
import { FACE, arch, flowers, line, lit, patch } from "./kit-b-util";

const H = Math.SQRT1_2;
const BLOOM = ['#ffffff', '#f79cb3', '#b590ec', '#ffd640', '#ff9e1c'];

const bedFrame = (S, x, z, w, d, ry) => {
  S.addStatic(box(w, 0.08, d, { x, y: 0.5, z, ry }), 'bedsoil', { order: [0.1, 0.4] });
  const hw = w / 2, hd = d / 2, c = Math.cos(ry), s = Math.sin(ry), at = (a, b) => [x + a * c + b * s, z - a * s + b * c];
  const sides = [];
  for (const [a, b, ww, dd] of [[0, -hd, w, 0.08], [0, hd, w, 0.08], [-hw, 0, 0.08, d], [hw, 0, 0.08, d]]) { const [px, pz] = at(a, b); sides.push(box(ww, 0.5, dd, { x: px, z: pz, ry })); }
  S.addStatic(merge(sides), 'plank');
};
const pot = (S, x, z, s = 1, y = 0, style = 'pot') => S.addStatic(cyl(0.16 * s, 0.26 * s, { x, y, z }, 9, 0.2 * s), style);
const can = (S, x, z, style = 'jade') => {
  S.addStatic(merge([cyl(0.15, 0.3, { x, z }, 10), cyl(0.03, 0.4, { x: x + 0.17, y: 0.15, z, rz: -0.9 }, 5), tf(new THREE.TorusGeometry(0.1, 0.018, 5, 10, Math.PI), { x: x - 0.02, y: 0.3, z, ry: 0 })]), style);
};

const BUILD = {
  veg({ S, P, at, block, rng }) {
    // two raised beds of cabbages, carrots and tomatoes
    for (const [u, v] of [[-0.3, -1.0], [-0.3, 0.8]]) {
      const [x, z] = at(u, v);
      bedFrame(S, x, z, 3.0, 1.15, FACE); block(u, v, 1.5);
      const cab = [], top = [], toms = [], sticks = [];
      for (let i = 0; i < 5; i++) {
        const [px, pz] = at(u - 1.1 + i * 0.55, v);
        if (v < 0) { cab.push(ball(0.22, { x: px, y: 0.68, z: pz, sy: 0.85 }, 8, 6)); top.push(ball(0.15, { x: px, y: 0.78, z: pz, sy: 0.6 }, 7, 5)); }
        else if (i % 2) { sticks.push(cyl(0.02, 1.0, { x: px, y: 0.5, z: pz }, 4)); for (let k = 0; k < 3; k++) toms.push(ball(0.07, { x: px + 0.08, y: 0.85 + k * 0.17, z: pz + 0.04 }, 6, 5)); }
        else { for (let k = 0; k < 3; k++) top.push(cone(0.08, 0.3, { x: px + (k - 1) * 0.1, y: 0.55, z: pz + (k - 1) * 0.06, rz: (k - 1) * 0.3 }, 5)); }
      }
      if (cab.length) S.addStatic(merge(cab), 'sage');
      if (top.length) S.addStatic(merge(top), v < 0 ? 'olive' : 'leaf');
      if (sticks.length) S.addStatic(merge(sticks), 'wood');
      if (toms.length) S.addStatic(merge(toms), 'red');
    }
    const [bx, bz] = at(1.6, 0.3);
    S.addStatic(merge([cyl(0.28, 0.45, { x: bx, z: bz }, 10, 0.34)]), 'wood');
    S.addStatic(cyl(0.3, 0.05, { x: bx, y: 0.45, z: bz }, 10), 'bedsoil');
    S.addStatic(merge([0, 1, 2].map(i => ball(0.12, { x: bx + (i - 1) * 0.1, y: 0.55, z: bz + (i % 2) * 0.05 }, 7, 5))), 'clay');
    block(1.6, 0.3, 0.4);
    flowers(P, at, 6, 2.1, 2.6, BLOOM, rng, 0.5);
  },
  coldFrames({ S, P, at, block, rng }) {
    patch(S, at, 'track', 2.3, rng);
    // two low frames with tilted glass lids, one propped open, seedlings inside
    for (const [i, [u, v]] of [[-0.2, -0.9], [-0.2, 0.9]].entries()) {
      const [x, z] = at(u, v);
      S.addStatic(box(2.3, 0.5, 1.3, { x, z, ry: FACE }), 'plank');
      S.addStatic(box(2.15, 0.06, 1.15, { x, y: 0.42, z, ry: FACE }), 'bedsoil');
      const lid = box(2.3, 0.05, 1.3, {}).translate(0, 0, 0.65).rotateX(i ? -0.5 : -0.12).translate(0, 0, -0.65).rotateY(FACE).translate(x, 0.52, z);
      S.addStatic(lid, 'glass');
      for (let k = 0; k < 6; k++) { const [px, pz] = at(u - 0.9 + k * 0.36, v + (k % 2) * 0.15 - 0.07); S.addStatic(cone(0.07, 0.22, { x: px, y: 0.45, z: pz }, 5), 'leaf'); }
      block(u, v, 1.3);
    }
    const [wx, wz] = at(1.5, 0.0);
    pot(S, wx, wz, 1.1); pot(S, wx + 0.35 * H, wz - 0.35 * H, 0.9); pot(S, wx, wz, 0.9, 0.26);
    can(S, ...at(1.5, 0.8));
    block(1.5, 0.2, 0.7);
    flowers(P, at, 6, 2.0, 2.5, BLOOM, rng, 0.5);
  },
  pottingBench({ S, P, at, block, rng }) {
    patch(S, at, 'track', 2.3, rng);
    const [x, z] = at(0, -0.5);
    // a long bench with an undershelf, pots in rows, a trowel, a bag of compost and the cans
    S.addStatic(box(2.6, 0.08, 0.9, { x, y: 0.9, z, ry: FACE }), 'wood');
    S.addStatic(box(2.4, 0.05, 0.75, { x, y: 0.35, z, ry: FACE }), 'plank');
    S.addStatic(merge([[-1.15, -0.85], [1.15, -0.85], [-1.15, -0.15], [1.15, -0.15]].map(([u, v]) => { const [lx, lz] = at(u, v); return cyl(0.05, 0.9, { x: lx, z: lz }, 5); })), 'graphite');
    for (let i = 0; i < 5; i++) { const [px, pz] = at(-1.0 + i * 0.5, -0.5 + (i % 2) * 0.15); pot(S, px, pz, 1.0, 0.94); if (i % 2 === 0) S.addStatic(ball(0.15, { x: px, y: 1.35, z: pz, sy: 0.8 }, 8, 6), rng.pick(['blush', 'heather', 'butter', 'leaf'])); }
    block(0, -0.5, 1.6);
    const [sx, sz] = at(-1.4, 0.9);
    S.addStatic(merge([box(0.7, 0.22, 0.5, { x: sx, z: sz, ry: FACE }), ball(0.33, { x: sx, y: 0.25, z: sz, sx: 1.1, sy: 0.5, sz: 0.8, ry: FACE }, 8, 5)]), 'kraft');
    can(S, ...at(0.4, 1.0)); can(S, ...at(1.0, 1.2), 'sky');
    for (let i = 0; i < 3; i++) pot(S, ...at(1.7, 0.1 + i * 0.1), 1.0, i * 0.26, 'pot');
    block(-0.6, 1.0, 0.9);
    flowers(P, at, 5, 2.1, 2.6, BLOOM, rng, 0.5);
  },
  flowerArch({ S, P, at, block, rng }) {
    patch(S, at, 'cobble', 1.8, rng);
    // a bowed arch of climbers over a short path: pink, white and mauve blooms
    const [x, z] = at(0, 0), R = 1.1;
    S.addStatic(merge([arch(R, 0.06, { x, y: 1.7, z, ry: FACE }, 6, 16), ...[-1, 1].map(s => cyl(0.06, 1.7, { x: x + s * R * H, z: z - s * R * H }, 6))]), 'wood');
    const leaves = [], pink = [], white = [], mauve = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14 * Math.PI, px = x + Math.cos(t) * R * H, pz = z - Math.cos(t) * R * H, py = 1.7 + Math.sin(t) * R;
      leaves.push(ball(0.2, { x: px, y: py, z: pz }, 7, 5));
      (i % 3 === 0 ? pink : i % 3 === 1 ? white : mauve).push(ball(0.12, { x: px + 0.1, y: py + 0.05, z: pz + 0.12 }, 7, 5));
    }
    for (const s of [-1, 1]) for (let k = 1; k < 5; k++) { const px = x + s * R * H, pz = z - s * R * H; leaves.push(ball(0.17, { x: px, y: k * 0.34, z: pz }, 6, 5)); (k % 2 ? pink : white).push(ball(0.1, { x: px + 0.1, y: k * 0.34 + 0.05, z: pz + 0.12 }, 6, 5)); }
    S.addStatic(merge(leaves), 'foliage');
    S.addStatic(merge(pink), 'blush'); S.addStatic(merge(white), 'card'); S.addStatic(merge(mauve), 'heather');
    block(0, 0, 1.6);
    for (const s of [-1, 1]) { const [px, pz] = at(s * 1.7, 0.9); S.addStatic(merge([cyl(0.2, 0.3, { x: px, z: pz }, 8, 0.24), ball(0.3, { x: px, y: 0.4, z: pz, sy: 0.7 }, 8, 6)]), 'foliage'); block(s * 1.7, 0.9, 0.35); }
    flowers(P, at, 12, 1.5, 2.4, BLOOM, rng, 0.8);
  },
  sunflowers({ S, P, at, block, rng }) {
    // a stand of sunflowers of different heights, faces to the camera
    const stalks = [], heads = [], seeds = [], leaves = [];
    for (let i = 0; i < 9; i++) {
      const t = i / 9 * Math.PI * 2 + 0.3, d = i === 0 ? 0 : 1.1 + (i % 3) * 0.3, [x, z] = at(Math.cos(t) * d - 0.2, Math.sin(t) * d - 0.2);
      const h = 1.4 + rng.f() * 1.0;
      stalks.push(cyl(0.04, h, { x, z }, 5));
      heads.push(cyl(0.26, 0.05, { x, y: h, z, rx: Math.PI / 2, ry: FACE }, 12));
      seeds.push(cyl(0.14, 0.07, { x: x + 0.03 * H, y: h, z: z + 0.03 * H, rx: Math.PI / 2, ry: FACE }, 10));
      leaves.push(ball(0.16, { x: x + 0.1, y: h * 0.5, z: z + 0.1, sy: 0.3, sx: 1.4 }, 6, 4));
      block(Math.cos(t) * d - 0.2, Math.sin(t) * d - 0.2, 0.25);
    }
    S.addStatic(merge(stalks), 'moss'); S.addStatic(merge(leaves), 'leaf'); S.addStatic(merge(heads), 'mustard'); S.addStatic(merge(seeds), 'bark');
    flowers(P, at, 8, 1.4, 2.5, ['#ffd640', '#ffffff', '#ff9e1c'], rng, 0.6);
    const [bx, bz] = at(1.7, 1.3);
    S.addStatic(merge([ball(0.35, { x: bx, y: 0.3, z: bz, sx: 1.3, sy: 0.7 }, 9, 6)]), 'oat');
  },
};

// a giant flower of the team's colour, in a round raised bed
function centre(T, { colour, thanks, g, rng }) {
  T.glows = [];
  const disc = (R, n = 32) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * 6.283) * R, Math.sin(i / n * 6.283) * R]);
  T.addStatic(slabShape(disc(3.0), 0.03, 0.4), 'stone');
  T.addStatic(slabShape(disc(2.7), 0.4, 0.1), 'bedsoil', { order: [0.1, 0.4] });
  // the stem, curving a little toward the camera, with big leaves
  const hh = 4.4 * g, stem = [];
  for (let i = 0; i < 9; i++) { const t = i / 8; stem.push(cyl(0.2 - t * 0.06, hh / 8 + 0.1, { x: t * t * 0.5 * H, y: 0.5 + t * hh, z: t * t * 0.5 * H }, 8)); }
  T.addStatic(merge(stem), 'moss');
  for (const [a, y, s] of [[0.2, 1.3, 1.0], [Math.PI + 0.1, 2.0, 0.85]]) {
    const lx = Math.cos(a) * 0.9 * s, lz = Math.sin(a) * 0.9 * s;
    T.addStatic(ball(0.8 * s, { x: lx, y, z: lz, sx: 1.2, sy: 0.14, sz: 0.55, ry: -a, rz: -0.2 }, 10, 5), 'leaf');
  }
  // the head faces the camera: a ring of petals in the team's colour (lighter between), seeds in the middle
  const cx = 0.5 * H, cy = 0.5 + hh + 0.4, cz = 0.5 * H, R = [H, 0, -H];
  const pet = [], petL = [];
  for (let k = 0; k < 14; k++) {
    const a = k / 14 * Math.PI * 2, d = 1.35 * g, ring2 = k % 2;
    (ring2 ? petL : pet).push(ball(0.62 * g, { x: cx + Math.cos(a) * d * R[0] * (1 - ring2 * 0.12), y: cy + Math.sin(a) * d * (1 - ring2 * 0.12), z: cz + Math.cos(a) * d * R[2] * (1 - ring2 * 0.12), sx: 1, sy: 1, sz: 0.3, ry: FACE }, 9, 6));
  }
  T.addStatic(merge(pet), lit(colour, 0.75));
  T.addStatic(merge(petL), lit(mixHex(colour, '#ffffff', 0.4), 0.8));
  T.addStatic(ball(0.95 * g, { x: cx + 0.12, y: cy, z: cz + 0.12, sz: 0.45, ry: FACE }, 14, 9), 'bark');
  T.addStatic(ball(0.55 * g, { x: cx + 0.35, y: cy, z: cz + 0.35, sz: 0.3, ry: FACE }, 12, 8), 'mustard');
  T.glows.push([cx + 0.5, cy, cz + 0.5, 1.8]);
  // a little bloom in the team's colour for every thank-you round the bed, with bulbs strung between the lamps
  const n = Math.min(44, 8 + thanks);
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + 0.2, d = 2.2 + (i % 3) * 0.2;
    const x = Math.cos(a) * d, z = Math.sin(a) * d, y = 0.5 + (i % 2) * 0.1;
    T.stroke('pencil', [x, 0.5, z, x, y + 0.35, z], { width: 0.025, color: rgb('moss'), pressure: 0.9, seed: i, taper: 0.6, order0: 0.5, order1: 0.8 });
    T.stroke('crayon', [x - 0.07, y + 0.37, z + 0.07, x + 0.07, y + 0.39, z - 0.07], { width: 0.17, color: rgb(i % 3 ? colour : mixHex(colour, '#ffffff', 0.5)), pressure: 1, seed: i + 50, taper: 0.3, order0: 0.6, order1: 0.95 });
  }
  for (const [lx, lz] of SQUARE_LAMPS) {
    const k = 8, pts = [];
    for (let i = 0; i <= k; i++) { const t = i / k; pts.push(lx * (1 - t * 0.55), 3.15 - Math.sin(t * Math.PI) * 0.4 + t * 0.1, lz * (1 - t * 0.55)); }
    line(T, pts, 0.02, lx * 7 + lz);
    for (let i = 2; i < k; i += 2) { T.glows.push([pts[i * 3], pts[i * 3 + 1] - 0.1, pts[i * 3 + 2], 0.8, 0.8]); T.addStatic(ball(0.09, { x: pts[i * 3], y: pts[i * 3 + 1] - 0.1, z: pts[i * 3 + 2] }, 6, 5), lit('#ffe9a8')); }
  }
}

export const greenhouseKit = { scenes: BUILD, centre };
