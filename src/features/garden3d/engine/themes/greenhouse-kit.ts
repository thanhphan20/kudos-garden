/* eslint-disable */
// @ts-nocheck
// The greenhouse island's own dressing: a market-gardener's scenes on its lawn, and a giant flower in the square.
import * as THREE from "three";
import { rgb } from "../palette";
import { ball, box, boxC, cone, cyl, merge, slabShape, tf } from "../kit";
import { SQUARE_LAMPS } from "../../layout";
import { mixHex, tree, wildflower } from "../scenery";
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

// ---- more scenes, small props for cell corners, and big countryside features ----
const bush = (S, x, z, s = 1, style = 'leaf') => S.addStatic(ball(0.3 * s, { x, y: 0.28 * s, z, sy: 0.8 }, 8, 6), style);
const cloche = (S, x, z, s = 1) => {
  S.addStatic(ball(0.22 * s, { x, y: 0.05, z, sy: 1.1 }, 9, 6), 'glass');
  S.addStatic(ball(0.04 * s, { x, y: 0.28 * s, z }, 5, 4), 'graphite');
  S.addStatic(cone(0.06 * s, 0.14 * s, { x, y: 0.02, z }, 5), 'leaf');
};
const pumpkin = (S, x, z, s = 1, style = 'clay') => S.addStatic(merge([ball(0.28 * s, { x, y: 0.2 * s, z, sy: 0.7 }, 9, 6), cyl(0.03 * s, 0.1 * s, { x, y: 0.38 * s, z }, 4)]), style);
const barrow = (S, x, z, ry) => {
  S.addStatic(merge([box(0.9, 0.25, 0.55, { x, y: 0.3, z, ry }), cyl(0.15, 0.06, { x: x + 0.5 * H, y: 0.15, z: z - 0.5 * H, rx: Math.PI / 2, ry }, 8)]), 'jade');
  S.addStatic(merge([cyl(0.02, 0.9, { x: x - 0.7 * H, y: 0.35, z: z + 0.7 * H, rz: 1.3, ry }, 4)]), 'wood');
};

Object.assign(BUILD, {
  seedlings({ S, P, at, block, rng }) {
    patch(S, at, 'track', 2.3, rng);
    // a long trestle table of seed trays and a rack of pots under it
    const [tx, tz] = at(0, -0.3);
    S.addStatic(merge([box(3.0, 0.07, 1.0, { x: tx, y: 0.85, z: tz, ry: FACE }), ...[-1.3, 1.3].flatMap(d => [-0.4, 0.4].map(e => { const [x, z] = at(d, -0.3 + e); return cyl(0.04, 0.85, { x, z }, 5); }))]), 'plank');
    for (let i = 0; i < 4; i++) {
      const [x, z] = at(-1.1 + i * 0.75, -0.3);
      S.addStatic(box(0.65, 0.1, 0.8, { x, y: 0.92, z, ry: FACE }), 'bedsoil');
      const sp = []; for (let k = 0; k < 6; k++) { const [px, pz] = at(-1.1 + i * 0.75 + (k % 3 - 1) * 0.18, -0.3 + (k < 3 ? -0.2 : 0.2)); sp.push(cone(0.05, 0.2, { x: px, y: 1.0, z: pz }, 4)); }
      S.addStatic(merge(sp), i % 2 ? 'leaf' : 'sage');
    }
    for (let i = 0; i < 5; i++) { const [x, z] = at(-1.0 + i * 0.5, 1.2 + (i % 2) * 0.15); pot(S, x, z, 1, 0, 'pot'); }
    block(0, -0.3, 1.9); block(0, 1.2, 1.2);
    flowers(P, at, 6, 2.0, 2.6, BLOOM, rng, 0.5);
  },
  compost({ S, P, at, block, rng }) {
    patch(S, at, 'track', 2.2, rng);
    // a three-bay slatted compost heap, a wheelbarrow and a fork
    const [cx, cz] = at(-0.3, -0.6);
    for (let i = 0; i < 3; i++) {
      const [x, z] = at(-1.2 + i * 0.9, -0.6);
      S.addStatic(box(0.85, 0.7, 0.8, { x, z, ry: FACE }), 'plank');
      S.addStatic(ball(0.4, { x, y: 0.62 - i * 0.1, z, sy: 0.55 }, 8, 6), i === 0 ? 'bedsoil' : i === 1 ? 'clay' : 'olive');
    }
    block(-0.3, -0.6, 1.5);
    const [bx, bz] = at(0.8, 1.0); barrow(S, bx, bz, FACE); block(0.8, 1.0, 0.7);
    const [fx, fz] = at(-1.2, 0.8);
    S.addStatic(merge([cyl(0.025, 1.2, { x: fx, y: 0.1, z: fz, rz: 0.15 }, 5), box(0.3, 0.04, 0.04, { x: fx + 0.1, y: 0.12, z: fz, ry: FACE })]), 'wood');
    for (let i = 0; i < 5; i++) { const [x, z] = at(1.5 + (i % 2) * 0.2, -0.5 + i * 0.25); S.addStatic(ball(0.06, { x, y: 0.06, z }, 5, 4), 'red'); }
    flowers(P, at, 5, 2.0, 2.6, BLOOM, rng, 0.5);
  },
  herbSpiral({ S, P, at, block, rng }) {
    // a snail of stone rings that climbs, green with herbs at every turn
    const [x, z] = at(0, 0);
    for (let i = 0; i < 4; i++) {
      S.addStatic(cyl(1.4 - i * 0.3, 0.28, { x, y: i * 0.27, z }, 14), 'stone');
      S.addStatic(cyl(1.3 - i * 0.3, 0.05, { x, y: i * 0.27 + 0.26, z }, 14), 'bedsoil');
      for (let k = 0; k < 7 - i; k++) { const a = k / (7 - i) * 6.283 + i; bush(S, x + Math.cos(a) * (1.0 - i * 0.25), z + Math.sin(a) * (1.0 - i * 0.25) * H * 1.4, 0.5, i % 2 ? 'sage' : 'leaf'); }
    }
    for (const [u, v] of [[1.9, 0.9], [-1.8, 1.2]]) { const [px, pz] = at(u, v); pot(S, px, pz, 1.1, 0, 'pot'); bush(S, px, pz, 0.35); block(u, v, 0.3); }
    block(0, 0, 1.5);
    flowers(P, at, 6, 1.9, 2.6, BLOOM, rng, 0.5);
  },
  pumpkins({ S, P, at, block, rng }) {
    patch(S, at, 'track', 2.5, rng);
    // a patch of vines and fat pumpkins, a scarecrow in the middle
    for (let i = 0; i < 9; i++) { const u = -1.6 + (i % 3) * 1.4 + (rng.f() - 0.5) * 0.4, v = -1.2 + Math.floor(i / 3) * 1.1, [x, z] = at(u, v); pumpkin(S, x, z, 0.8 + rng.f() * 0.7, i % 4 === 0 ? 'butter' : 'clay'); S.addStatic(ball(0.4, { x: x - 0.3, y: 0.08, z: z + 0.3, sy: 0.25 }, 7, 5), 'leaf'); block(u, v, 0.4); }
    const [sx, sz] = at(0.2, 0.2);
    S.addStatic(merge([cyl(0.04, 1.9, { x: sx, z: sz }, 5), box(1.2, 0.05, 0.05, { x: sx, y: 1.4, z: sz, ry: FACE })]), 'wood');
    S.addStatic(merge([ball(0.17, { x: sx, y: 1.85, z: sz }, 7, 5), cone(0.32, 0.18, { x: sx, y: 1.95, z: sz }, 8)]), 'oat');
    S.addStatic(box(0.35, 0.5, 0.2, { x: sx, y: 1.0, z: sz, ry: FACE }), 'sky');
    block(0.2, 0.2, 0.3);
  },
  beans({ S, P, at, block, rng }) {
    patch(S, at, 'track', 2.3, rng);
    // two tall wigwams of poles with scarlet runner flowers, and a row of lettuces
    for (const [u, v] of [[-0.9, -0.3], [0.9, -0.3]]) {
      const [x, z] = at(u, v), parts = [], leaves = [];
      for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; parts.push(cyl(0.025, 2.2, { x: x + Math.cos(a) * 0.5, z: z + Math.sin(a) * 0.5, rz: -Math.cos(a) * 0.22, rx: Math.sin(a) * 0.22 }, 4)); }
      for (let k = 0; k < 8; k++) { const a = k * 0.9, y = 0.3 + k * 0.22; leaves.push(ball(0.12, { x: x + Math.cos(a) * (0.5 - k * 0.04), y, z: z + Math.sin(a) * (0.5 - k * 0.04), sy: 1.4 }, 6, 4)); }
      S.addStatic(merge(parts), 'wood'); S.addStatic(merge(leaves), 'leaf');
      for (let k = 0; k < 4; k++) S.addStatic(ball(0.05, { x: x + Math.cos(k * 1.9) * 0.4, y: 0.7 + k * 0.35, z: z + Math.sin(k * 1.9) * 0.4 }, 5, 4), 'red');
      block(u, v, 0.8);
    }
    for (let i = 0; i < 7; i++) { const [x, z] = at(-1.5 + i * 0.5, 1.3); S.addStatic(ball(0.17, { x, y: 0.12, z, sy: 0.6 }, 7, 5), i % 2 ? 'sage' : 'leaf'); }
    block(0, 1.3, 1.0);
    flowers(P, at, 6, 2.0, 2.6, BLOOM, rng, 0.5);
  },
  cloches({ S, P, at, block, rng }) {
    patch(S, at, 'track', 2.3, rng);
    // rows of glass bell-jars over young plants, with a hand fork and a seed packet on a stick
    for (const v of [-0.9, 0.2, 1.2]) for (let i = 0; i < 6; i++) { const [x, z] = at(-1.4 + i * 0.55, v + (i % 2) * 0.1); cloche(S, x, z, 1.1); }
    block(0, 0.2, 2.0);
    const [sx, sz] = at(1.9, -1.1);
    S.addStatic(merge([cyl(0.02, 0.6, { x: sx, z: sz }, 4), box(0.15, 0.2, 0.02, { x: sx, y: 0.55, z: sz, ry: FACE })]), 'wood');
    flowers(P, at, 6, 2.1, 2.6, BLOOM, rng, 0.5);
  },
});

const PROPS = [
  ({ S, at, block }) => { for (const [u, v, y] of [[0, 0, 0], [0.3, 0.1, 0], [0.15, 0.05, 0.28]]) { const [x, z] = at(u * 0.6, v * 0.6); pot(S, x, z, 1.1, y, 'pot'); } block(0, 0, 0.4); },
  ({ S, at, block }) => { const [x, z] = at(0, 0); can(S, x, z); block(0, 0, 0.25); },
  ({ S, at, block }) => { const [x, z] = at(0, 0); S.addStatic(merge([box(0.35, 0.5, 0.18, { x, y: 0.02, z, ry: FACE, rz: 0.05 }), ball(0.1, { x, y: 0.52, z, sx: 1.6, sy: 0.4 }, 6, 4)]), 'kraft'); S.addStatic(box(0.2, 0.12, 0.02, { x: x + 0.05, y: 0.3, z: z + 0.1, ry: FACE }), 'card'); block(0, 0, 0.25); },
  ({ S, at, block, rng }) => { const [x, z] = at(0, 0); S.addStatic(merge([cyl(0.02, 1.0, { x: x - 0.2 * H, z: z + 0.2 * H }, 4), cyl(0.02, 1.0, { x: x + 0.2 * H, z: z - 0.2 * H }, 4), ...[0.3, 0.55, 0.8].map(y => box(0.4, 0.02, 0.02, { x, y, z, ry: FACE }))]), 'wood'); for (let k = 0; k < 4; k++) S.addStatic(ball(0.06, { x: x + (k - 1.5) * 0.1 * H, y: 0.3 + k * 0.18, z: z - (k - 1.5) * 0.1 * H }, 5, 4), 'blush'); block(0, 0, 0.3); },
  ({ S, P, at, block, rng }) => { const [x, z] = at(0, 0); S.addStatic(cyl(0.24, 0.4, { x, z }, 9, 0.18), 'sky'); for (let k = 0; k < 5; k++) { const [px, pz] = at((k - 2) * 0.07, (k % 2) * 0.1); wildflower(P, px, pz, 0.6 + (k % 3) * 0.1, BLOOM[k % 5], rng); } block(0, 0, 0.3); },
  ({ S, at, block }) => { const [x, z] = at(0, 0); S.addStatic(merge([ball(0.15, { x, y: 0.3, z, sy: 0.9 }, 8, 6), cone(0.2, 0.4, { x, y: 0.42, z }, 6), cyl(0.12, 0.3, { x, z, }, 8)]), 'jade'); S.addStatic(merge([ball(0.14, { x, y: 0.52, z: z + 0.04 }, 7, 5), cone(0.14, 0.4, { x, y: 0.55, z }, 6)]), 'red'); S.addStatic(ball(0.05, { x: x + 0.1 * H, y: 0.52, z: z + 0.1 * H }, 4, 3), 'blush'); block(0, 0, 0.25); },
  ({ S, at }) => { const [x, z] = at(0, 0); cloche(S, x, z, 1.4); },
  ({ S, P, at, block }) => { const [x, z] = at(0, 0); pot(S, x, z, 1.3, 0, 'pot'); for (let k = 0; k < 6; k++) { const a = k * 1.05; S.addStatic(cone(0.05, 0.3, { x: x + Math.cos(a) * 0.08, y: 0.4, z: z + Math.sin(a) * 0.08, rz: Math.cos(a) * 0.4, rx: Math.sin(a) * 0.4 }, 4), k % 2 ? 'sage' : 'leaf'); } block(0, 0, 0.25); },
  ({ S, at, block }) => { const [x, z] = at(0, 0); barrow(S, x, z, FACE); block(0, 0, 0.5); },
  ({ S, at, rng }) => { for (let k = 0; k < 5; k++) { const [x, z] = at(-0.5 + k * 0.25, (k % 2) * 0.12); S.addStatic(cone(0.06, 0.22, { x, y: 0, z }, 5), 'leaf'); } },
];

const FEATURES = {
  glasshouse({ S, P, at, block, rng }) {
    patch(S, at, 'track', 4.2, rng, 0.15);
    // a long glasshouse: brick plinth, glass walls, a ridge roof, plants and a lantern visible inside
    const [x, z] = at(0, -0.4), L = 6.4, W = 2.8;
    S.addStatic(box(L, 0.4, W, { x, z, ry: FACE }), 'stone');
    S.addStatic(box(L - 0.1, 1.5, W - 0.1, { x, y: 0.4, z, ry: FACE }), 'glass');
    const fr = [];
    for (let i = 0; i <= 8; i++) { const [px, pz] = at(-L / 2 + i * L / 8, -0.4); fr.push(box(0.08, 1.5, W + 0.05, { x: px, y: 0.4, z: pz, ry: FACE })); }
    S.addStatic(merge(fr), 'card');
    S.addStatic(cone(W * 0.95, 1.1, { x, y: 1.9, z, ry: FACE + Math.PI / 4, sx: L / W * 0.7 }, 4), 'glass');
    S.addStatic(box(L * 0.92, 0.07, 0.1, { x, y: 2.95, z, ry: FACE }), 'card');
    for (let i = 0; i < 7; i++) { const [px, pz] = at(-2.7 + i * 0.9, -0.4 + (i % 2 ? 0.5 : -0.5)); S.addStatic(ball(0.28, { x: px, y: 0.8, z: pz, sy: 1.3 }, 8, 6), i % 3 ? 'leaf' : 'sage'); S.addStatic(ball(0.08, { x: px + 0.1, y: 1.0, z: pz }, 5, 4), 'red'); }
    block(0, -0.4, 3.6);
    for (let i = 0; i < 5; i++) { const [px, pz] = at(-2.5 + i * 1.2, 1.9); pot(S, px, pz, 1.2, 0, 'pot'); bush(S, px, pz, 0.4); block(-2.5 + i * 1.2, 1.9, 0.3); }
    flowers(P, at, 8, 3.4, 4.4, BLOOM, rng, 0.5);
  },
  allotments({ S, P, at, block, rng }) {
    for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) {
      const u = -2.2 + c * 3.2 - (r % 2) * 0.3, v = -2.8 + r * 2.5, [x, z] = at(u, v);
      bedFrame(S, x, z, 2.8, 1.1, FACE); block(u, v, 1.5);
      const crop = [], dots = [];
      for (let i = 0; i < 6; i++) { const [px, pz] = at(u - 1.1 + i * 0.44, v); (r === 0 ? crop : dots).push(r === 0 ? ball(0.2, { x: px, y: 0.65, z: pz, sy: 0.85 }, 7, 5) : cone(0.09, 0.4, { x: px, y: 0.55, z: pz }, 5)); }
      S.addStatic(merge(r === 0 ? crop : dots), r === 0 ? (c ? 'olive' : 'sage') : r === 1 ? 'leaf' : 'clay');
    }
    const [sx, sz] = at(3.3, 0.8);
    S.addStatic(merge([box(1.1, 1.1, 0.9, { x: sx, z: sz, ry: FACE }), cone(0.9, 0.5, { x: sx, y: 1.1, z: sz, ry: FACE + Math.PI / 4, sx: 1.2 }, 4)]), 'plank');
    block(3.3, 0.8, 0.9);
    const [bx, bz] = at(-3.3, 1.8); barrow(S, bx, bz, FACE); block(-3.3, 1.8, 0.6);
    flowers(P, at, 8, 3.7, 4.6, BLOOM, rng, 0.5);
  },
  sunflowerField({ S, P, at, block, rng }) {
    patch(S, at, 'lawn', 4.0, rng, 0.25);
    for (let i = 0; i < 26; i++) {
      const t = i * 2.4, d = 0.5 + (i % 7) * 0.58, u = Math.cos(t) * d, v = Math.sin(t) * d * 0.9, [x, z] = at(u, v), h = 1.7 + rng.f() * 0.9;
      S.addStatic(cyl(0.04, h, { x, z }, 5, 0.035), 'moss');
      S.addStatic(merge([cyl(0.28, 0.06, { x, y: h, z, rx: 0.5, ry: -FACE }, 10), ...Array.from({ length: 8 }, (_, k) => ball(0.09, { x: x + Math.cos(k * 0.785) * 0.28, y: h + Math.sin(k * 0.785) * 0.28 * 0.8, z: z + Math.cos(k * 0.785) * 0.0 + Math.sin(k * 0.785) * 0.1, sx: 1.2 }, 5, 4))]), 'butter');
      S.addStatic(ball(0.12, { x, y: h, z, sz: 0.5 }, 6, 4), 'bark');
      block(u, v, 0.2);
    }
    flowers(P, at, 8, 3.3, 4.4, BLOOM, rng, 0.6);
  },
  dwarfOrchard({ S, P, at, block, rng }) {
    patch(S, at, 'lawn', 4.2, rng, 0.2);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
      const u = -3 + c * 2 + (r % 2) * 0.8, v = -2.5 + r * 2.4, [x, z] = at(u, v);
      tree(S, 'fruit', x, z, 0.55, rng); block(u, v, 0.35);
      const [gx, gz] = at(u + 0.5, v + 0.6); S.addStatic(ball(0.1, { x: gx, y: 0.1, z: gz }, 6, 4), r % 2 ? 'red' : 'butter');
    }
    const [cx, cz] = at(3.6, 3.2); S.addStatic(merge([box(0.9, 0.5, 0.7, { x: cx, z: cz, ry: FACE })]), 'kraft'); block(3.6, 3.2, 0.5);
    for (let i = 0; i < 4; i++) { const [x, z] = at(-3.2 + i * 0.35, 3.3); pot(S, x, z, 0.9, 0, 'pot'); }
    flowers(P, at, 8, 3.4, 4.4, BLOOM, rng, 0.5);
  },
};

export const greenhouseKit = { scenes: BUILD, centre, props: PROPS, features: FEATURES };

