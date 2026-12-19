/* eslint-disable */
// @ts-nocheck
// The lighthouse island's own dressing: harbour-side scenes on its lawn, and a compass-rose mosaic in the square with
// a great anchor and a ship's bell on it.
import * as THREE from "three";
import { rgb } from "../palette";
import { ball, box, boxC, cone, cyl, merge, slabShape, tf } from "../kit";
import { SQUARE_LAMPS } from "../../layout";
import { boulder, grassClump } from "../scenery";
import { FACE, flowers, glow, line, lit, patch, pennant, ring } from "./kit-b-util";

const H = Math.SQRT1_2;
const BEACH = ['#ffffff', '#f79cb3', '#b590ec', '#ffd640'];

// a gull standing at (x, y, z) looking toward the camera
const gull = (S, x, y, z, s = 1) => {
  S.addStatic(merge([ball(0.17 * s, { x, y: y + 0.2 * s, z, sx: 1.5, sy: 0.9, ry: -FACE }, 9, 6), ball(0.1 * s, { x: x + 0.17 * s * H, y: y + 0.34 * s, z: z + 0.17 * s * H }, 8, 6)]), 'card');
  S.addStatic(box(0.3 * s, 0.05 * s, 0.2 * s, { x: x - 0.12 * s * H, y: y + 0.26 * s, z: z - 0.12 * s * H, ry: -FACE }), 'mist');
  S.addStatic(cone(0.03 * s, 0.11 * s, { x: x + 0.27 * s * H, y: y + 0.33 * s, z: z + 0.27 * s * H, rz: -Math.PI / 2, ry: -FACE }, 5), 'mustard');
  S.addStatic(merge([cyl(0.012 * s, 0.14 * s, { x: x + 0.03, y, z }, 4), cyl(0.012 * s, 0.14 * s, { x: x - 0.03, y, z }, 4)]), 'mustard');
};
const crate = (S, x, y, z, ry, style = 'wood') => S.addStatic(box(0.6, 0.38, 0.45, { x, y, z, ry }), style);
const buoy = (S, x, y, z, r, a, b) => {
  S.addStatic(ball(r, { x, y: y + r, z, sy: 1.1 }, 10, 7), a);
  S.addStatic(cyl(r * 1.02, r * 0.35, { x, y: y + r * 0.8, z }, 10), b);
};

const BUILD = {
  nets({ S, P, at, block, rng }) {
    patch(S, at, 'sand', 2.6, rng);
    // two poles, a net slung between them in sagging lines, crates and floats at the foot
    const [ax, az] = at(-1.6, -0.3), [bx, bz] = at(1.6, -0.3);
    S.addStatic(merge([cyl(0.07, 2.4, { x: ax, z: az }, 6), cyl(0.07, 2.4, { x: bx, z: bz }, 6)]), 'wood');
    for (let r = 0; r < 6; r++) {
      const pts = [];
      for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(ax + (bx - ax) * t, 2.25 - r * 0.28 - Math.sin(t * Math.PI) * (0.3 + r * 0.05), az + (bz - az) * t); }
      line(S, pts, 0.025, r, 'soft');
    }
    for (let c = 0; c <= 10; c++) { const t = c / 10, x = ax + (bx - ax) * t, z = az + (bz - az) * t; line(S, [x, 2.25 - Math.sin(t * Math.PI) * 0.3, z, x, 0.75 + Math.sin(t * Math.PI) * 0.1, z], 0.02, 20 + c, 'soft'); }
    block(0, -0.3, 1.9);
    const [cx, cz] = at(-0.5, 1.0);
    crate(S, cx, 0, cz, FACE); crate(S, cx + 0.72 * H, 0, cz - 0.72 * H, FACE + 0.15); crate(S, cx + 0.3 * H, 0.38, cz - 0.3 * H, FACE - 0.1, 'kraft');
    const [fx, fz] = at(1.1, 1.0);
    for (let i = 0; i < 4; i++) { const [px, pz] = at(1.1 + i * 0.28, 1.0 + (i % 2) * 0.2); S.addStatic(ball(0.12, { x: px, y: 0.12, z: pz }, 8, 6), i % 2 ? 'red' : 'butter'); }
    block(-0.2, 1.0, 1.1); block(1.4, 1.0, 0.6);
    flowers(P, at, 5, 2.1, 2.6, BEACH, rng, 0.4);
  },
  rowboat({ S, P, at, block, rng }) {
    patch(S, at, 'sand', 2.5, rng);
    const [bx, bz] = at(0, 0);
    // an upturned hull on two trestles, tarred along the keel
    for (const d of [-0.7, 0.7]) {
      const [px, pz] = at(d, 0);
      S.addStatic(merge([box(0.12, 0.7, 0.9, { x: px, z: pz, ry: FACE, rz: 0 }), box(0.12, 0.7, 0.9, { x: px, z: pz, ry: FACE + 0.9 })]), 'wood');
    }
    S.addStatic(ball(0.62, { x: bx, y: 1.1, z: bz, sx: 2.5, sy: 0.55, sz: 1, ry: FACE }, 14, 8), 'bay');
    S.addStatic(box(2.7, 0.07, 0.12, { x: bx, y: 1.44, z: bz, ry: FACE }), 'graphite');
    S.addStatic(cyl(0.64, 0.07, { x: bx, y: 1.02, z: bz, ry: FACE, sx: 2.0 }, 10), 'red');
    // two oars leant against it, a paint pot and a brush
    const [o1x, o1z] = at(-1.4, 0.9), [o2x, o2z] = at(-1.15, 1.0);
    S.addStatic(merge([cyl(0.025, 1.7, { x: o1x, z: o1z, rz: 0.35 }, 5), cyl(0.025, 1.7, { x: o2x, z: o2z, rz: 0.28 }, 5)]), 'wood');
    S.addStatic(merge([box(0.16, 0.5, 0.05, { x: o1x + 0.6, y: 1.2, z: o1z, rz: 0.35 }), box(0.16, 0.5, 0.05, { x: o2x + 0.5, y: 1.2, z: o2z, rz: 0.28 })]), 'oat');
    const [px, pz] = at(1.5, 0.9);
    S.addStatic(cyl(0.17, 0.26, { x: px, z: pz }, 10), 'jade');
    block(0, 0, 1.6);
    flowers(P, at, 5, 2.1, 2.6, BEACH, rng, 0.4);
    for (let i = 0; i < 6; i++) { const t = i / 6 * 6.28, [x, z] = at(Math.cos(t) * 2.4, Math.sin(t) * 2.2); grassClump(P, x, z, 0.4, rng); }
  },
  anchor({ S, P, at, block, rng }) {
    patch(S, at, 'cobble', 1.9, rng);
    const [x, z] = at(-0.5, -0.2);
    // an old anchor propped on a stone, a coil of rope beside it
    S.addStatic(ball(0.55, { x, y: 0.2, z, sy: 0.55 }, 10, 6), 'stone');
    const parts = [cyl(0.07, 1.8, { x, y: 0.25, z, rz: -0.3, ry: -FACE }, 7), boxC(0.9, 0.08, 0.08, { x: x - 0.1, y: 1.65, z: z, ry: -FACE + Math.PI / 2 }),
      tf(new THREE.TorusGeometry(0.12, 0.035, 6, 12), { x: x - 0.55, y: 2.1, z, ry: FACE })];
    for (const s of [-1, 1]) parts.push(cyl(0.06, 0.8, { x: x + s * 0.4 * H - 0.1, y: 0.42, z: z - s * 0.4 * H, rz: s * 0.9 * -1, ry: -FACE }, 6));
    S.addStatic(merge(parts), 'graphite');
    block(-0.5, -0.2, 0.9);
    const [rx, rz] = at(1.1, 0.8);
    for (let i = 0; i < 4; i++) S.addStatic(ring(0.34 - i * 0.025, 0.07, { x: rx, y: 0.07 + i * 0.1, z: rz }, 5, 14), 'kraft');
    S.addStatic(ring(0.22, 0.07, { x: rx, y: 0.5, z: rz }, 5, 12), 'kraft');
    block(1.1, 0.8, 0.5);
    const [bx, bz] = at(1.6, -0.9);
    S.addStatic(cyl(0.2, 0.55, { x: bx, z: bz }, 9, 0.16), 'graphite');
    S.addStatic(cyl(0.16, 0.05, { x: bx, y: 0.55, z: bz }, 9), 'graphite');
    block(1.6, -0.9, 0.3);
    for (const [u, v] of [[-1.5, 1.0], [0.3, 1.4]]) { const [sx, sz] = at(u, v); boulder(S, sx, sz, 0.3, rng); }
    flowers(P, at, 7, 1.9, 2.5, BEACH, rng, 0.4);
  },
  pots({ S, P, at, block, rng }) {
    patch(S, at, 'sand', 2.4, rng);
    // lobster pots stacked and scattered, buoys hung on a post
    const pot = (u, v, y, ry) => { const [x, z] = at(u, v); S.addStatic(merge([box(0.9, 0.45, 0.6, { x, y, z, ry }), tf(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 8, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(0, 0.45, 0), { x, y, z, ry })]), 'kraft'); S.addStatic(box(0.92, 0.05, 0.62, { x, y: y + 0.12, z, ry }), 'wood'); };
    pot(-0.9, -0.6, 0, FACE); pot(0.1, -0.7, 0, FACE + 0.1); pot(-0.4, -0.65, 0.5, FACE - 0.08); pot(1.1, 0.7, 0, 0.5);
    block(-0.4, -0.65, 1.4); block(1.1, 0.7, 0.6);
    const [px, pz] = at(-1.6, 0.9);
    S.addStatic(cyl(0.07, 1.7, { x: px, z: pz }, 6), 'wood');
    S.addStatic(box(0.7, 0.07, 0.07, { x: px, y: 1.55, z: pz, ry: FACE }), 'wood');
    block(-1.6, 0.9, 0.3);
    buoy(S, px + 0.28 * H, 0.8, pz - 0.28 * H, 0.17, 'red', 'card'); buoy(S, px - 0.28 * H, 0.8, pz + 0.28 * H, 0.17, 'butter', 'red');
    const [b1x, b1z] = at(0.5, 1.3), [b2x, b2z] = at(0.95, 1.5), [b3x, b3z] = at(-0.4, 1.6);
    buoy(S, b1x, 0, b1z, 0.2, 'red', 'card'); buoy(S, b2x, 0, b2z, 0.17, 'sky', 'card'); buoy(S, b3x, 0, b3z, 0.2, 'butter', 'red');
    flowers(P, at, 5, 2.0, 2.5, BEACH, rng, 0.4);
  },
  gulls({ S, P, at, block, rng }) {
    patch(S, at, 'sand', 2.4, rng);
    // a row of mooring posts with a gull on each, a barrel, and a pair on the sand
    for (const [u, v, h, s] of [[-1.3, 0.2, 1.5, 1], [-0.1, -0.5, 1.9, 1.1], [1.2, 0.3, 1.2, 0.95]]) {
      const [x, z] = at(u, v);
      S.addStatic(cyl(0.12, h, { x, z }, 7, 0.1), 'wood');
      S.addStatic(cyl(0.15, 0.06, { x, y: h, z }, 7), 'graphite');
      gull(S, x, h + 0.06, z, s); block(u, v, 0.3);
    }
    const [wx, wz] = at(0.9, 1.4);
    S.addStatic(cyl(0.32, 0.8, { x: wx, z: wz }, 10), 'wood');
    S.addStatic(merge([cyl(0.335, 0.05, { x: wx, y: 0.2, z: wz }, 10), cyl(0.335, 0.05, { x: wx, y: 0.6, z: wz }, 10)]), 'graphite');
    block(0.9, 1.4, 0.4);
    const [g1x, g1z] = at(-0.9, 1.3), [g2x, g2z] = at(-0.4, 1.6);
    gull(S, g1x, 0.05, g1z, 0.9); gull(S, g2x, 0.05, g2z, 0.8);
    for (let i = 0; i < 4; i++) { const [x, z] = at(-1.8 + i * 0.5, -1.2 + (i % 2) * 0.3); S.addStatic(ball(0.1, { x, y: 0.05, z, sy: 0.5 }, 7, 5), i % 2 ? 'blush' : 'oat'); }
    flowers(P, at, 5, 2.0, 2.5, BEACH, rng, 0.4);
  },
};

// the great anchor and the bell
function centre(T, { colour, thanks, g, rng }) {
  T.glows = [];
  // compass-rose mosaic: a ring, eight points (the four main ones in the team's colour), a stone hub
  const disc = (R, n = 36) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * 6.283) * R, Math.sin(i / n * 6.283) * R]);
  T.addStatic(slabShape(disc(3.7), 0.03, 0.02), 'oat', { order: [0.2, 0.5] });
  T.addStatic(slabShape(disc(3.5).concat(disc(3.2).reverse()), 0.05, 0.02), 'ink', { order: [0.3, 0.6] });
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2 - FACE, main = i % 2 === 0, R = main ? 3.4 : 2.3, w = main ? 0.55 : 0.35;
    const pt = (r, d) => [Math.cos(a) * r - Math.sin(a) * d, Math.sin(a) * r + Math.cos(a) * d];
    T.addStatic(slabShape([pt(R, 0), pt(0.7, w), pt(0.7, -w)], 0.07, 0.02), main ? lit(colour, 0.7) : 'bay', { order: [0.3, 0.6] });
    T.addStatic(slabShape([pt(R, 0), pt(0.7, 0), pt(0.7, -w)], 0.09, 0.02), main ? 'card' : 'sky', { order: [0.35, 0.65] });
  }
  T.addStatic(cyl(0.9, 0.35, {}, 16, 0.75), 'stone');
  // the anchor: shank, stock, ring, and the curve of the flukes
  const sh = 3.6 * g;
  T.addStatic(merge([cyl(0.13, sh, { y: 0.3 }, 8, 0.1), boxC(1.5, 0.16, 0.16, { y: sh - 0.55, ry: -FACE }), tf(new THREE.TorusGeometry(0.25, 0.06, 6, 14), { y: sh + 0.45, ry: FACE }), ball(0.2, { y: sh + 0.05 }, 8, 6)]), 'graphite');
  const flukes = [];
  for (let i = 0; i <= 12; i++) { const t = -1.3 + i / 12 * 2.6; flukes.push(ball(0.11, { x: Math.sin(t) * 0.95 * H, y: 0.5 + (1 - Math.cos(t)) * 0.9, z: -Math.sin(t) * 0.95 * H }, 6, 5)); }
  T.addStatic(merge(flukes), 'graphite');
  for (const s of [-1, 1]) T.addStatic(cone(0.26, 0.5, { x: s * Math.sin(1.3) * 0.95 * H * 1.04, y: 0.5 + (1 - Math.cos(1.3)) * 0.9 + 0.12, z: -s * Math.sin(1.3) * 0.95 * H * 1.04, rz: -s * 1.0, ry: -FACE * 0 }, 5), 'graphite');
  // rope wound round the shank
  for (let i = 0; i < 6; i++) T.addStatic(ring(0.17, 0.045, { y: 1.1 + i * 0.09 + (i % 2) * 0.01 }, 5, 12), 'kraft');
  // the bell on its frame, behind and to the left of the anchor
  const bx = -2.0, bz = -0.4, top = 2.7;
  T.addStatic(merge([cyl(0.08, top, { x: bx - 0.8 * H, z: bz + 0.8 * H }, 6), cyl(0.08, top, { x: bx + 0.8 * H, z: bz - 0.8 * H }, 6), boxC(1.9, 0.12, 0.12, { x: bx, y: top, z: bz, ry: FACE })]), 'wood');
  T.addStatic(merge([cyl(0.35, 0.55, { x: bx, y: top - 0.9, z: bz }, 12, 0.18), ball(0.05, { x: bx, y: top - 0.42, z: bz }, 6, 5), cyl(0.37, 0.05, { x: bx, y: top - 0.9, z: bz }, 12)]), 'mustard');
  T.addStatic(ball(0.08, { x: bx, y: top - 0.88, z: bz }, 6, 5), 'graphite');
  line(T, [bx, top, bz, bx, top - 0.36, bz], 0.03, 5);
  // lanterns on the anchor's ring and the bell frame
  for (const [lx, ly, lz] of [[0, sh + 0.2, 0], [bx - 0.85 * H, top - 0.25, bz + 0.85 * H], [bx + 0.85 * H, top - 0.25, bz - 0.85 * H]]) {
    T.glows.push([lx, ly, lz, 1.1]);
    T.addStatic(ball(0.15, { x: lx, y: ly, z: lz, sy: 1.15 }, 9, 6), lit('#ffe08a'));
  }
  // a pennant for every thank-you, on lines from the anchor's stock out to the lamps, in the team's colour and cream
  const n = Math.min(36, 6 + thanks), k = 10;
  for (let li = 0; li < 4; li++) {
    const [lx, lz] = SQUARE_LAMPS[li], pts = [];
    for (let i = 0; i <= k; i++) { const t = i / k; pts.push(lx * t, sh - 0.2 + (3.15 - sh + 0.2) * t - Math.sin(t * Math.PI) * 0.45, lz * t); }
    line(T, pts, 0.02, 40 + li);
    for (let i = 1; i < k; i++) if (li * 9 + i <= n) pennant(T, pts[i * 3], pts[i * 3 + 1] - 0.01, pts[i * 3 + 2], i % 2 ? colour : '#fff4d8');
  }
}

export const lighthouseKit = { scenes: BUILD, centre, dressing: false };
