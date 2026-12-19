/* eslint-disable */
// @ts-nocheck
// Small helpers shared by the lighthouse, greenhouse, lake and fairy kits (the farm's own are private to ../vignettes).
import * as THREE from "three";
import { rgb } from "../palette";
import { ball, slabShape, tf } from "../kit";
import { wildflower } from "../scenery";
import { VIEW_R, VIEW_U } from "../shared";

export const FACE = Math.PI / 4;           // turns a thing's +x to picture right and its +z to the camera

/** A flat blob of one style on the ground, r metres across, a little uneven. */
export const patch = (S, at, style, r, rng, wob = 0.1) => {
  const pts = [];
  for (let i = 0; i < 24; i++) { const t = i / 24 * Math.PI * 2, k = r * (1 - wob / 2 + rng.f() * wob); pts.push(at(Math.cos(t) * k, Math.sin(t) * k)); }
  S.addStatic(slabShape(pts, 0.005, 0.02), style, { order: [0.1, 0.4] });
};

/** A clump of wildflowers every so often between two radii. */
export const flowers = (P, at, n, from, to, cols, rng, hMax = 0.6) => {
  for (let k = 0; k < n; k++) {
    const t = rng.f() * Math.PI * 2, d = from + rng.f() * (to - from), hex = rng.pick(cols);
    for (let j = 0; j < 4; j++) { const [x, z] = at(Math.cos(t) * d + (rng.f() - 0.5) * 0.5, Math.sin(t) * d + (rng.f() - 0.5) * 0.5); wildflower(P, x, z, 0.3 + rng.f() * (hMax - 0.3), hex, rng); }
  }
};

/** A glow after dark at a point of the scene's own coordinates (grown about the cell's middle like its geometry). */
export const glow = (c, px, y, pz, r, k = 1) => c.lights.glows.push([c.x + (px - c.x) * c.scale, y * c.scale, c.z + (pz - c.z) * c.scale, r * c.scale, k]);

/** A solid style in any colour, lit like a lantern. */
export const lit = (hex, lamp = 0.95) => ({ solid: { color: hex, shade: 0, fill: 0.96, lit: lamp, deep: 0.1, flat: 0 }, fill: null, line: { color: 'graphite', width: 0.05, pressure: 0.9, over: 0, overSd: 0.01, again: 0 } });

/** A flat ring/torus lying on the ground (rope, hoop, basin lip). */
export const ring = (R, r, o, tube = 6, seg = 16) => tf(new THREE.TorusGeometry(R, r, tube, seg).rotateX(Math.PI / 2), o);
/** An arch standing in the plane facing `ry`, half a torus. */
export const arch = (R, r, o, tube = 6, seg = 14) => tf(new THREE.TorusGeometry(R, r, tube, seg, Math.PI), o);

/** A little pennant at (x, y, z) hanging off a line, facing the camera. */
export const pennant = (S, x, y, z, hex, w = 0.15, h = 0.24) => {
  const A = [x - VIEW_R.x * w, y, z - VIEW_R.z * w], B = [x - VIEW_U.x * h, y - VIEW_U.y * h, z - VIEW_U.z * h], C = [x + VIEW_R.x * w, y, z + VIEW_R.z * w];
  S.tris([...A, ...B, ...C], rgb(hex));
};

/** A pencil line (rope, string, rod). */
export const line = (S, pts, w = 0.02, seed = 1, colour = 'graphite') =>
  S.stroke('pencil', pts, { width: w, color: rgb(colour), pressure: 0.9, seed, taper: 0.2, order0: 0.5, order1: 0.8 });

export { ball };
