/* eslint-disable */
// @ts-nocheck
// Small drawing helpers shared by the orchard, meadow and camp kits.
import { rgb } from "../palette";
import { VIEW_R, VIEW_U } from "../shared";
import { mixHex } from "../scenery";

export const FACE = Math.PI / 4;         // turns a box's width to picture right

/** A pencil line through the flat list of points. */
export const cord = (S, pts, w = 0.025, color = 'graphite') =>
  S.stroke('pencil', pts, { width: w, color: rgb(color), pressure: 0.9, seed: pts[0] * 7 + pts[2], taper: 0.2, order0: 0.5, order1: 0.8 });

/** A crayon ribbon or dab. */
export const ribbon = (S, pts, w, hex, seed = 1) =>
  S.stroke('crayon', pts, { width: w, color: rgb(hex), pressure: 1, seed, taper: 0.3, order0: 0.6, order1: 0.95 });

/** A string from a to b with n little flags alternating team colour and cream, drawn into a real Sheet (it has `tris`). */
export function bunting(T, a, b, n, hex, sag = 0.45) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const t = i / n; pts.push(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t); }
  cord(T, pts);
  for (let i = 1; i < n; i++) {
    const j = i * 3, P = [pts[j], pts[j + 1] - 0.01, pts[j + 2]], w = 0.15, h = 0.24;
    T.tris([P[0] - VIEW_R.x * w, P[1], P[2] - VIEW_R.z * w, P[0] - VIEW_U.x * h, P[1] - VIEW_U.y * h, P[2] - VIEW_U.z * h, P[0] + VIEW_R.x * w, P[1], P[2] + VIEW_R.z * w], rgb(i % 2 ? hex : '#fff4d8'));
  }
}

export const light = (hex, t = 0.45) => mixHex(hex, '#ffffff', t);
