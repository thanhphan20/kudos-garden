/* eslint-disable */
// @ts-nocheck
// Ported from docs/reference/kudos-garden.html, lines 6204-6655.
import * as THREE from "three";
import { col, rgb } from "./palette";
import { StrokeSet } from "./strokes";
import { facing } from "./meshdata";
import { Builder } from "./builder";
import { clock } from "./moods";
import { clamp, personMat, rngOf, strokeMat } from "./kit";
import { pond } from "./scenery";
import { Batches } from "./batches";
import { barrel, cowGeometries, eyes, fluffy, goatGeometries, horseGeometries, pigGeometries, point, sheepGeometries } from "./farm";
import { BED_SPOTS, BED_W, LOT, lotCentre } from "../layout";
import { FIELD_HALF, FIELDS, isField } from "../placement";

// ---- 47-critters.js
// =====================================================================================================
// Animals that live on the island. Dogs, bunnies and cats wander all over it, never through a bed, a tree or a
// pond: dogs keep to the paths and trot, bunnies hop about the grass and stop to nibble, cats stroll, sit, wash,
// stretch and loaf on a bench or the rim of a bed. Sheep, goats, pigs, a cow and horses keep to their fenced fields.
// Ducks paddle round the ponds with their ducklings. They are built like the people, from turned shapes with an
// outline, out of a few parts that move: legs that trot, a tail that wags, a head that looks about. Animals that
// look alike share one instanced mesh per part.
// =====================================================================================================

// ------------------------------------------------------------------------------------------ where they can walk
// The island in half-metre squares: 0 nobody can stand there, 1 lawn, 2 path. Routes are found with A* and then
// pulled straight wherever there's a clear line, so animals cut across the grass the way animals do.
const NAV_DX = [1, -1, 0, 0, 1, 1, -1, -1], NAV_DZ = [0, 0, 1, -1, 1, -1, 1, -1];
class NavGrid {
  constructor(half, cell = 0.5) {
    this.half = half; this.cell = cell;
    const n = this.n = Math.ceil(half * 2 / cell), N = n * n;
    this.kind = new Uint8Array(N);
    this.g = new Float32Array(N); this.f = new Float32Array(N); this.from = new Int32Array(N);
    this.seen = new Uint32Array(N); this.closed = new Uint32Array(N); this.stamp = 0;
    this.heap = new Int32Array(Math.max(N, 90000));
  }
  i(x) { return Math.floor((x + this.half) / this.cell); }
  c(i) { return -this.half + (i + 0.5) * this.cell; }
  at(x, z) { const i = this.i(x), j = this.i(z), n = this.n; return i < 0 || j < 0 || i >= n || j >= n ? 0 : this.kind[j * n + i]; }
  each(fn) { const n = this.n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) this.kind[j * n + i] = fn(this.c(i), this.c(j), this.kind[j * n + i]); }
  area(x0, z0, x1, z1, fn) {
    const n = this.n, i0 = Math.max(0, this.i(x0)), i1 = Math.min(n - 1, this.i(x1)), j0 = Math.max(0, this.i(z0)), j1 = Math.min(n - 1, this.i(z1));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * n + i; this.kind[k] = fn(this.c(i), this.c(j), this.kind[k]); }
  }
  disc(x, z, r) { this.area(x - r, z - r, x + r, z + r, (u, v, k) => ((u - x) ** 2 + (v - z) ** 2 <= r * r ? 0 : k)); }
  oval(x, z, a, b) { this.area(x - a, z - b, x + a, z + b, (u, v, k) => (((u - x) / a) ** 2 + ((v - z) / b) ** 2 <= 1 ? 0 : k)); }
  box(x0, z0, x1, z1) { this.area(x0, z0, x1, z1, () => 0); }
  sight(ax, az, bx, bz, want = 0) {
    if (want && (this.at(ax, az) !== want || this.at(bx, bz) !== want)) return false;
    const k = Math.ceil(Math.hypot(bx - ax, bz - az) / (this.cell * 0.45));
    for (let s = 1; s < k; s++) {
      const kind = this.at(ax + (bx - ax) * s / k, az + (bz - az) * s / k);
      if (!kind || (want && kind !== want)) return false;
    }
    return true;
  }
  // the nearest place one can stand
  near(x, z) {
    if (this.at(x, z)) return [x, z];
    for (let r = this.cell; r < 8; r += this.cell) for (let a = 0; a < 16; a++) {
      const u = x + Math.cos(a / 16 * Math.PI * 2) * r, v = z + Math.sin(a / 16 * Math.PI * 2) * r;
      if (this.at(u, v)) return [this.c(this.i(u)), this.c(this.i(v))];
    }
    return null;
  }
  // somewhere to go, between rMin and rMax away; `want` (1 lawn, 2 path) is chosen when it can be
  pick(x, z, rMin, rMax, rnd, want = 0) {
    let any = null;
    for (let k = 0; k < 40; k++) {
      const a = rnd() * Math.PI * 2, r = rMin + rnd() * (rMax - rMin);
      const u = x + Math.cos(a) * r, v = z + Math.sin(a) * r, kind = this.at(u, v);
      if (!kind) continue;
      if (!want || kind === want) return [u, v];
      any = any || [u, v];
    }
    return any;
  }
  // A*, eight ways, never cutting a corner; cost: what a step costs on [nothing, lawn, path]
  route(ax, az, bx, bz, cost, want = 0) {
    const n = this.n, K = this.kind;
    const canWalk = kind => kind && (!want || kind === want);
    if (!canWalk(this.at(ax, az)) || !canWalk(this.at(bx, bz))) return null;
    const s = this.i(az) * n + this.i(ax), t = this.i(bz) * n + this.i(bx);
    if (s === t) return [[ax, az], [bx, bz]];
    const stamp = ++this.stamp, { g, f, from, seen, closed, heap } = this;
    const tx = t % n, tz = (t / n) | 0, low = Math.min(cost[1], cost[2]);
    const h = i => { const dx = Math.abs(i % n - tx), dz = Math.abs(((i / n) | 0) - tz); return (Math.max(dx, dz) + 0.414 * Math.min(dx, dz)) * low; };
    let hn = 0;
    const push = i => { let k = hn++; while (k > 0) { const p = (k - 1) >> 1; if (f[heap[p]] <= f[i]) break; heap[k] = heap[p]; k = p; } heap[k] = i; };
    const pop = () => {
      const top = heap[0], last = heap[--hn];
      let k = 0;
      for (;;) { let c = 2 * k + 1; if (c >= hn) break; if (c + 1 < hn && f[heap[c + 1]] < f[heap[c]]) c++; if (f[heap[c]] >= f[last]) break; heap[k] = heap[c]; k = c; }
      if (hn) heap[k] = last;
      return top;
    };
    g[s] = 0; f[s] = h(s); from[s] = -1; seen[s] = stamp; push(s);
    let steps = 0;
    while (hn) {
      const cur = pop();
      if (closed[cur] === stamp) continue;
      closed[cur] = stamp;
      if (cur === t || ++steps > 12000) break;
      const cx = cur % n, cz = (cur / n) | 0;
      for (let d = 0; d < 8; d++) {
        const nx = cx + NAV_DX[d], nz = cz + NAV_DZ[d];
        if (nx < 0 || nz < 0 || nx >= n || nz >= n) continue;
        const ni = nz * n + nx, kk = K[ni];
        if (!canWalk(kk) || closed[ni] === stamp) continue;
        if (d >= 4 && (!canWalk(K[cz * n + nx]) || !canWalk(K[nz * n + cx]))) continue;
        const ng = g[cur] + (d >= 4 ? 1.414 : 1) * cost[kk];
        if (seen[ni] === stamp && ng >= g[ni]) continue;
        seen[ni] = stamp; g[ni] = ng; from[ni] = cur; f[ni] = ng + h(ni);
        if (hn < heap.length) push(ni);
      }
    }
    if (closed[t] !== stamp) return null;
    const cells = [];
    for (let i = t; i !== -1; i = from[i]) cells.push(i);
    cells.reverse();
    const pts = cells.map(i => [this.c(i % n), this.c((i / n) | 0)]);
    pts[0] = [ax, az]; pts[pts.length - 1] = [bx, bz];
    const out = [pts[0]];
    let a = 0;
    for (let k = 2; k < pts.length; k++) if (!this.sight(pts[a][0], pts[a][1], pts[k][0], pts[k][1], want)) { a = k - 1; out.push(pts[a]); }
    if (pts.length > 1) out.push(pts[pts.length - 1]);
    return out;
  }
}

// ------------------------------------------------------------------------------------------ the animals
// Each is a few meshes on one ground-level group facing +x: rotation.y = atan2(-dz, dx) faces it along (dx, dz).
// Builder (the people's) takes [x, y, z, ...] vertices; `turn` makes a vertex function that tips a part about a point.
const turn = (px, py, pz, az, ax = 0) => v => {
  let x = v[0] - px, y = v[1] - py, z = v[2] - pz;
  if (ax) { const c = Math.cos(ax), s = Math.sin(ax); [y, z] = [y * c - z * s, y * s + z * c]; }
  if (az) { const c = Math.cos(az), s = Math.sin(az); [x, y] = [x * c - y * s, x * s + y * c]; }
  return [x + px, y + py, z + pz, v[3], v[4], v[5]];
};
const DOGS = [
  { fur: '#d9a35b', ear: '#a8713a', muzzle: '#f1dcb6', collar: '#cf3f2f', name: 'Biscuit' },
  { fur: '#3d3631', ear: '#2b2622', muzzle: '#efe6d6', collar: '#4b80e6', name: 'Pepper' },
  { fur: '#efe6d6', ear: '#8b5a3c', muzzle: '#f7f1e6', collar: '#2e9e6b', name: 'Noodle' },
  { fur: '#8b5a3c', ear: '#5e3820', muzzle: '#d9b48a', collar: '#e0aa3c', name: 'Mochi' },
];
const BUNNIES = [{ fur: '#c9a27e', belly: '#efe2cc' }, { fur: '#f3eee4', belly: '#ffffff' }, { fur: '#8c7a6b', belly: '#d8cbbb' }, { fur: '#6b5444', belly: '#cdb8a0' }, { fur: '#d8c7ad', belly: '#f6efe2' }];
const POMERANIAN = { fur: '#ec8c32', ruff: '#f8bd6a', muzzle: '#fce8c8', name: 'Pumpkin', pom: true };
const CATS = [
  { coat: 'tuxedo', fur: '#34302c', muzzle: '#f7f3ea', name: 'Inky' },
  { coat: 'ginger', fur: '#e8903c', muzzle: '#f8dfb8', stripe: '#b4521d', name: 'Marmalade' },
  { coat: 'tabby', fur: '#978a7b', muzzle: '#e9e1d4', stripe: '#4a4138', name: 'Smoke' },
  { coat: 'siamese', fur: '#f1e5cc', muzzle: '#4a3326', point: '#4a3326', eye: '#4b80e6', name: 'Mocha' },
];
const SHEEP = [{ wool: '#f5f0e4', face: '#3b332d', muzzle: '#6a5c50' }, { wool: '#3f3934', face: '#27221e', muzzle: '#54483e' }];
const GOATS = [
  { fur: '#9a6a44', patch: '#f4efe6', horns: true },
  { fur: '#a7a29a', patch: '#e9e5dd', climber: true },
  { fur: '#f1ebe0', patch: '#8a5a3a' },
];
const PIG = { skin: '#f0a9ae', snout: '#e27f8d' };
const COW = { hide: '#f6f2e9', spot: '#33302c' };
// a bay, a chestnut with a blaze and a grey; the bay has a foal
const HORSES = [
  { name: 'Conker', coat: '#8a4a25', mane: '#26201d', lower: '#26201d', muzzle: '#4a2f24' },
  { name: 'Rusty', coat: '#c4662a', mane: '#9c4a1c', lower: '#c4662a', muzzle: '#d99a72', blaze: '#fbf6ea' },
  { name: 'Misty', coat: '#e0ded8', mane: '#8b8782', lower: '#a9a59f', muzzle: '#77706a' },
];
// the circle they trot, about the corral's middle: clear of the shelter and the trough
const LAP = { x: 0, z: 0.2, r: 2.9 }, TROT = 2;

function dogGeometries(look) {
  const fur = rgb(look.fur), ear = rgb(look.ear), muzzle = rgb(look.muzzle), collar = rgb(look.collar), dark = rgb('graphite'), white = [1, 1, 1], pink = rgb('#e46f86');
  const b = new Builder(1);                        // the body, about the back hips (x -0.2, y 0.38)
  b.xf = v => [v[0] + 0.2, v[1] - 0.38, v[2], v[3], v[4], v[5]];
  b.ball(-0.02, 0.45, 0, 0.3, 0.165, 0.15, 0, fur, { nLon: 14, nLat: 8 });
  b.ball(0.19, 0.48, 0, 0.17, 0.175, 0.145, 0, fur, { nLon: 12, nLat: 8 });
  b.ball(0.27, 0.43, 0, 0.09, 0.1, 0.1, 0, muzzle, { nLon: 10, nLat: 6 });
  b.tube([{ y: 0.53, cx: 0.3, rx: 0.1, rz: 0.115, b0: 0 }, { y: 0.585, cx: 0.31, rx: 0.1, rz: 0.115, b0: 0 }], 12, collar);
  b.ball(0.405, 0.53, 0, 0.025, 0.03, 0.012, 0, rgb('#e0aa3c'), { nLon: 8, nLat: 4 });
  const body = b.geometry();
  const h = new Builder(1);                        // the head, about the top of the neck
  h.ball(0.05, 0.08, 0, 0.13, 0.125, 0.12, 0, fur, { nLon: 12, nLat: 8 });
  h.ball(0.17, 0.025, 0, 0.105, 0.075, 0.08, 0, muzzle, { nLon: 10, nLat: 6 });
  for (const s of [1, -1]) { h.xf = turn(0.02, 0.15, 0.1 * s, 0, 0.3 * s); h.ball(0.0, 0.06, 0.12 * s, 0.06, 0.12, 0.03, 0, ear, { nLon: 10, nLat: 6 }); }
  h.xf = null;
  h.outline = 0;
  h.ball(0.272, 0.05, 0, 0.034, 0.028, 0.036, 0, dark, { nLon: 8, nLat: 5 });
  h.ball(0.2, -0.03, 0.025, 0.04, 0.012, 0.03, 0, pink, { nLon: 8, nLat: 4 });
  for (const s of [1, -1]) { h.ball(0.15, 0.12, 0.062 * s, 0.018, 0.024, 0.016, 0, dark, { nLon: 8, nLat: 5 }); h.ball(0.163, 0.13, 0.058 * s, 0.006, 0.007, 0.005, 0, white, { nLon: 6, nLat: 4 }); }
  const head = h.geometry();
  const l = new Builder(1);
  l.tube([{ y: -0.36, rx: 0.046, rz: 0.046, b0: 0 }, { y: -0.18, rx: 0.05, rz: 0.05, b0: 0 }, { y: 0, rx: 0.066, rz: 0.06, b0: 0 }], 9, fur);
  l.ball(0.03, -0.345, 0, 0.066, 0.036, 0.052, 0, look.fur === '#efe6d6' ? fur : muzzle, { nLon: 9, nLat: 5, floor: -0.38 });
  const leg = l.geometry();
  const t = new Builder(1);
  t.tube([{ y: 0, cx: 0, rx: 0.042, rz: 0.042, b0: 0 }, { y: 0.12, cx: -0.05, rx: 0.036, rz: 0.036, b0: 0 }, { y: 0.24, cx: -0.075, rx: 0.02, rz: 0.02, b0: 0 }], 8, y => (y > 0.17 ? muzzle : fur));
  const tail = t.geometry();
  return { body, head, leg, tail };
}
function catGeometries(look) {
  const { coat } = look;
  const fur = rgb(look.fur), muzzle = rgb(look.muzzle), stripe = look.stripe ? rgb(look.stripe) : fur;
  const points = look.point ? rgb(look.point) : fur, white = rgb('#f7f3ea'), tux = coat === 'tuxedo';
  const dark = rgb('graphite'), pink = rgb('#e98aa0'), eye = rgb(look.eye || '#9bbd4a');
  // which band along a body of half-length r, cut into n, the face at x is in
  const band = (x, r, n) => Math.floor(Math.acos(clamp(x / r, -1, 1)) / Math.PI * n);
  const back = (r, n) => (x, a) => (band(x, r, n) % 2 && Math.cos(a) < 0.3 ? stripe : Math.cos(a) > 0.6 && look.stripe ? muzzle : fur);
  const b = new Builder(1);                        // about the back hips (x -0.18, y 0.3)
  b.xf = v => [v[0] + 0.18, v[1] - 0.3, v[2], v[3], v[4], v[5]];
  barrel(b, -0.01, 0.34, 0, 0.27, 0.125, 0.115, tux ? (x, a) => (Math.cos(a) > 0.55 && x > -0.06 ? white : fur) : back(0.27, 14), { nLon: 14, nLat: 14 });
  barrel(b, 0.17, 0.36, 0, 0.12, 0.125, 0.105, tux ? (x, a) => (Math.cos(a) > 0.1 && x > -0.05 ? white : fur) : back(0.12, 7), { nLon: 12, nLat: 7 });
  if (tux) b.ball(0.248, 0.35, 0, 0.05, 0.088, 0.07, 0, white, { nLon: 10, nLat: 6 });
  const body = b.geometry();
  const h = new Builder(1);
  // the head, its rings running to the nose: stripes over the crown, or the Siamese's dark face
  barrel(h, 0.05, 0.07, 0, 0.11, 0.1, 0.11, (x, a) => {
    if (coat === 'siamese') return x > 0.05 ? points : fur;
    const k = Math.floor(a / (Math.PI * 2) * 12);
    return look.stripe && Math.cos(a) < -0.2 && x < 0.06 && (k === 4 || k === 7) ? stripe : fur;
  }, { nLon: 12, nLat: 10 });
  h.ball(0.13, 0.035, 0, 0.05, 0.04, 0.055, 0, muzzle, { nLon: 9, nLat: 5 });
  for (const s of [1, -1]) point(h, 0.03, 0.13, 0.065 * s, 0.095, 0.042, points, 0.005, 0.01 * s);
  h.outline = 0;
  if (tux) h.ball(0.142, 0.085, 0, 0.022, 0.06, 0.018, 0, white, { nLon: 7, nLat: 5 });
  if (coat === 'tabby') {                           // the "M" on its forehead
    for (const [y, z, tilt] of [[0.14, 0.037, 0], [0.134, 0.013, 0.6], [0.134, -0.013, -0.6], [0.14, -0.037, 0]]) {
      const x = 0.05 + 0.11 * Math.sqrt(Math.max(0, 1 - ((y - 0.07) / 0.1) ** 2 - (z / 0.11) ** 2));
      h.xf = turn(x, y, z, 0, tilt);
      h.ball(x, y, z, 0.01, 0.033, 0.008, 0, stripe, { nLon: 6, nLat: 5 });
    }
    h.xf = null;
  }
  h.ball(0.176, 0.05, 0, 0.016, 0.012, 0.018, 0, pink, { nLon: 6, nLat: 4 });
  for (const s of [1, -1]) { h.ball(0.146, 0.094, 0.049 * s, 0.015, 0.022, 0.018, 0, eye, { nLon: 8, nLat: 5 }); h.ball(0.158, 0.094, 0.049 * s, 0.006, 0.017, 0.008, 0, dark, { nLon: 6, nLat: 4 }); }
  const head = h.geometry();
  const rings = (col, n) => y => (look.stripe && Math.floor(Math.abs(y) * n) % 2 ? stripe : col);
  const l = new Builder(1);
  const sock = tux ? white : points, legCol = rings(fur, 18);
  l.tube([-0.29, -0.23, -0.17, -0.11, -0.055, 0].map(y => ({ y, rx: 0.046 + y * 0.04, rz: 0.044 + y * 0.035, b0: 0 })), 8, y => (y < -0.18 && (tux || look.point) ? sock : legCol(y)));
  l.ball(0.015, -0.28, 0, 0.042, 0.026, 0.036, 0, tux ? white : look.point ? points : muzzle, { nLon: 8, nLat: 5, floor: -0.3 });
  const leg = l.geometry();
  const t = new Builder(1);
  const spine = [[0, 0], [-0.045, 0.08], [-0.08, 0.16], [-0.085, 0.24], [-0.08, 0.32], [-0.05, 0.385], [-0.01, 0.44]];
  t.tube(spine.map(([cx, y], i) => ({ y, cx, rx: 0.035 - i * 0.0012, rz: 0.035 - i * 0.0012, b0: 0 })), 8, y => (tux && y > 0.38 ? white : look.point ? points : rings(fur, 12.5)(y)));
  const tail = t.geometry();
  return { body, head, leg, tail };
}
// a small ball of orange fluff: a great ruff round its head, sharp ears and a plume curled over its back
function pomGeometries(look) {
  const fur = rgb(look.fur), ruff = rgb(look.ruff), muzzle = rgb(look.muzzle), dark = rgb('graphite'), pink = rgb('#e46f86');
  const b = new Builder(1);                        // about the back hips (x -0.14, y 0.27)
  b.xf = v => [v[0] + 0.14, v[1] - 0.27, v[2], v[3], v[4], v[5]];
  b.ball(-0.02, 0.33, 0, 0.19, 0.16, 0.155, 0, fur, { nLon: 16, nLat: 10, bulge: fluffy(0.09) });
  b.ball(-0.11, 0.32, 0, 0.12, 0.135, 0.145, 0, fur, { nLon: 12, nLat: 8, bulge: fluffy(0.1) });
  b.ball(0.13, 0.35, 0, 0.13, 0.155, 0.155, 0, ruff, { nLon: 16, nLat: 10, bulge: fluffy(0.13) });
  const body = b.geometry();
  const h = new Builder(1);                        // about the neck
  h.ball(-0.025, 0.05, 0, 0.095, 0.16, 0.18, 0, ruff, { nLon: 18, nLat: 12, bulge: fluffy(0.13) });
  h.ball(0.045, 0.075, 0, 0.1, 0.095, 0.105, 0, fur, { nLon: 12, nLat: 8 });
  h.ball(0.13, 0.042, 0, 0.055, 0.042, 0.055, 0, muzzle, { nLon: 10, nLat: 6 });
  for (const s of [1, -1]) point(h, 0.025, 0.14, 0.07 * s, 0.11, 0.042, fur, 0.01, 0.028 * s);
  eyes(h, 0.13, 0.1, 0.045, 0.016);
  h.outline = 0;
  h.ball(0.184, 0.058, 0, 0.017, 0.015, 0.021, 0, dark, { nLon: 7, nLat: 4 });
  h.ball(0.155, 0.005, 0, 0.028, 0.01, 0.024, 0, pink, { nLon: 7, nLat: 4 });
  const head = h.geometry();
  const l = new Builder(1);
  l.tube([{ y: -0.25, rx: 0.03, rz: 0.03, b0: 0 }, { y: -0.12, rx: 0.036, rz: 0.036, b0: 0 }, { y: 0, rx: 0.07, rz: 0.062, b0: 0 }], 8, fur);
  l.ball(0.018, -0.235, 0, 0.045, 0.03, 0.04, 0, muzzle, { nLon: 8, nLat: 5, floor: -0.262 });
  const leg = l.geometry();
  const t = new Builder(1);
  [[-0.04, 0.04, 0.065], [-0.075, 0.12, 0.085], [-0.05, 0.215, 0.1], [0.04, 0.265, 0.095], [0.125, 0.24, 0.07]]
    .forEach(([x, y, r], i) => t.ball(x, y, 0, r, r, r, 0, i % 2 ? ruff : fur, { nLon: 12, nLat: 8, bulge: fluffy(0.14) }));
  return { body, head, leg, tail: t.geometry() };
}
function bunnyGeometries(look) {
  const fur = rgb(look.fur), belly = rgb(look.belly), dark = rgb('graphite'), pink = rgb('#eaa0ae'), white = [1, 1, 1];
  const b = new Builder(1);
  b.ball(-0.03, 0.17, 0, 0.19, 0.16, 0.145, 0, fur, { nLon: 12, nLat: 8 });
  b.ball(0.06, 0.15, 0, 0.11, 0.11, 0.1, 0, belly, { nLon: 10, nLat: 6 });
  b.ball(-0.215, 0.2, 0, 0.065, 0.065, 0.065, 0, white, { nLon: 8, nLat: 6 });
  for (const s of [1, -1]) {
    b.ball(-0.06, 0.045, 0.1 * s, 0.115, 0.045, 0.05, 0, fur, { nLon: 9, nLat: 5, floor: 0 });
    b.ball(0.13, 0.035, 0.055 * s, 0.045, 0.035, 0.035, 0, belly, { nLon: 8, nLat: 5, floor: 0 });
  }
  const body = b.geometry();
  const h = new Builder(1);                        // about the neck (0.12, 0.26)
  h.ball(0.06, 0.06, 0, 0.1, 0.09, 0.09, 0, fur, { nLon: 12, nLat: 8 });
  h.ball(0.13, 0.03, 0, 0.05, 0.045, 0.06, 0, belly, { nLon: 9, nLat: 5 });
  for (const s of [1, -1]) {
    h.xf = turn(0.03, 0.12, 0.035 * s, 0.28, 0.18 * s);
    h.ball(0.03, 0.25, 0.035 * s, 0.036, 0.13, 0.022, 0, fur, { nLon: 9, nLat: 6 });
    h.outline = 0;
    h.ball(0.05, 0.25, 0.035 * s, 0.018, 0.1, 0.012, 0, pink, { nLon: 7, nLat: 5 });
    h.outline = 1;
  }
  h.xf = null; h.outline = 0;
  h.ball(0.172, 0.045, 0, 0.017, 0.014, 0.02, 0, pink, { nLon: 6, nLat: 4 });
  for (const s of [1, -1]) { h.ball(0.115, 0.085, 0.066 * s, 0.022, 0.024, 0.016, 0, dark, { nLon: 8, nLat: 5 }); h.ball(0.128, 0.094, 0.064 * s, 0.006, 0.007, 0.005, 0, white, { nLon: 6, nLat: 4 }); }
  const head = h.geometry();
  return { body, head };
}
function duckGeometries(look) {
  const body = rgb(look.body), head = rgb(look.head), wing = rgb(look.wing), beak = rgb('#f2a43a'), dark = rgb('graphite');
  const b = new Builder(1);
  b.ball(0, 0.1, 0, 0.17, 0.09, 0.11, 0, body, { nLon: 12, nLat: 7 });
  b.ball(-0.15, 0.15, 0, 0.06, 0.04, 0.05, 0, body, { nLon: 8, nLat: 5 });
  for (const s of [1, -1]) b.ball(-0.02, 0.13, 0.075 * s, 0.11, 0.05, 0.04, 0, wing, { nLon: 9, nLat: 5 });
  b.tube([{ y: 0.12, cx: 0.11, rx: 0.045, rz: 0.045, b0: 0 }, { y: 0.22, cx: 0.13, rx: 0.04, rz: 0.04, b0: 0 }], 8, head, { capTop: false, capBottom: false });
  b.ball(0.135, 0.255, 0, 0.068, 0.066, 0.062, 0, head, { nLon: 10, nLat: 7 });
  b.ball(0.205, 0.245, 0, 0.055, 0.017, 0.034, 0, beak, { nLon: 8, nLat: 4 });
  b.outline = 0;
  for (const s of [1, -1]) b.ball(0.165, 0.275, 0.045 * s, 0.012, 0.014, 0.01, 0, dark, { nLon: 6, nLat: 4 });
  return { body: b.geometry() };
}

// how each four-legged kind is put together and how it moves
// hip, head and tail: where those parts hang, on the model; fx, bx, lz: the legs, forward, back and to the sides
// lie: how far the body comes down to rest; graze: where the head goes to reach the ground; hind: the back
// legs' swing when it sits (cats and the pomeranian tuck their feet in front of them)
const RIGS = {
  dog: { geo: dogGeometries, hip: [-0.2, 0.38], head: [0.33, 0.58], fx: 0.22, bx: -0.18, lz: 0.09, tail: [-0.3, 0.5], size: 1.3, speed: 1.7, gait: 7.5, swing: 0.55, bounce: 0.025, sit: 0.19, lie: 0.2, graze: [0, 0, -0.55], shade: 0.36 },
  pom: { geo: pomGeometries, hip: [-0.14, 0.27], head: [0.2, 0.43], fx: 0.12, bx: -0.13, lz: 0.08, hind: 0.9, tail: [-0.2, 0.37], size: 1.25, speed: 1.5, gait: 16, swing: 0.65, bounce: 0.045, sit: 0.13, lie: 0.13, graze: [0, 0, -0.45], shade: 0.3 },
  cat: { geo: catGeometries, hip: [-0.18, 0.3], head: [0.27, 0.44], fx: 0.17, bx: -0.16, lz: 0.065, hind: 0.9, tail: [-0.27, 0.37], size: 1.35, speed: 0.85, gait: 9, swing: 0.4, bounce: 0.025, sit: 0.16, lie: 0.185, graze: [0, 0, -0.55], shade: 0.3 },
  sheep: { geo: sheepGeometries, hip: [-0.2, 0.36], head: [0.3, 0.58], fx: 0.16, bx: -0.18, lz: 0.11, tail: [-0.38, 0.52], size: 1.3, speed: 0.32, gait: 8, swing: 0.32, bounce: 0.015, sit: 0, lie: 0.24, graze: [0.05, -0.24, -0.85], shade: 0.4 },
  goat: { geo: goatGeometries, hip: [-0.2, 0.42], head: [0.27, 0.62], fx: 0.18, bx: -0.19, lz: 0.085, tail: [-0.3, 0.6], size: 1.25, speed: 0.75, gait: 9, swing: 0.5, bounce: 0.04, sit: 0, lie: 0.3, graze: [0.05, -0.28, -0.95], shade: 0.34 },
  pig: { geo: pigGeometries, hip: [-0.2, 0.26], head: [0.29, 0.4], fx: 0.16, bx: -0.19, lz: 0.11, tail: [-0.34, 0.44], size: 1.25, speed: 0.36, gait: 10, swing: 0.4, bounce: 0.012, sit: 0, lie: 0.13, graze: [0.02, -0.1, -0.5], shade: 0.38 },
  cow: { geo: cowGeometries, hip: [-0.34, 0.55], head: [0.44, 0.86], fx: 0.27, bx: -0.36, lz: 0.16, tail: [-0.54, 0.84], size: 1.35, speed: 0.28, gait: 6, swing: 0.3, bounce: 0.012, sit: 0, lie: 0.38, graze: [0.08, -0.4, -0.9], shade: 0.58 },
  horse: { geo: horseGeometries, hip: [-0.3, 0.72], head: [0.36, 0.95], ears: [0.29, 0.52], fx: 0.26, bx: -0.3, lz: 0.11, tail: [-0.46, 1.0], size: 1.45, speed: 0.45, gait: 5, swing: 0.4, bounce: 0.012, sit: 0, lie: 0, graze: [0.04, -0.15, -2], shade: 0.52 },
};
RIGS.foal = { ...RIGS.horse, size: 0.85, speed: 0.55, gait: 7, shade: 0.45 };
RIGS.piglet = { ...RIGS.pig, size: 0.6, speed: 0.55, gait: 14, shade: 0.34 };
const FARM = new Set(['sheep', 'goat', 'pig', 'piglet', 'cow']);
const isHorse = kind => kind === 'horse' || kind === 'foal';
const POSES = ['sit', 'lie', 'groom', 'stretch', 'graze'];

class Critter {
  // parts(key, geometries) -> (parent, name) -> a part hung there, drawn with all the others like it
  constructor(kind, look, rnd, parts) {
    this.kind = kind; this.look = look; this.rnd = rnd;
    this.g = new THREE.Group();
    this.x = 0; this.z = 0; this.y = 0; this.ang = rnd() * Math.PI * 2;
    this.route = []; this.go = false; this.wait = rnd() * 3; this.mode = 'stand';
    this.phase = rnd() * 10; this.seed = rnd() * 100; this.hop = 0;
    this.sit = 0; this.lie = 0; this.groom = 0; this.stretch = 0; this.graze = 0;
    this.field = null; this.mother = null; this.friend = null; this.lapping = false; this.spot = null; this.perched = false; this.jump = null;
    this.torso = new THREE.Group(); this.g.add(this.torso);
    const rig = this.rig = look.pom ? RIGS.pom : RIGS[kind];
    const key = (kind === 'piglet' ? 'pig' : kind === 'foal' ? 'horse' : kind) + ':' + (look.name || look.fur || look.body || look.wool || look.skin || look.hide);
    if (rig) {
      const part = parts(key, () => rig.geo(look));
      const [hx, hy] = rig.hip;
      this.torso.position.set(hx, hy, 0);
      part(this.torso, 'body');
      this.head = part(this.torso, 'head'); this.head.position.set(rig.head[0] - hx, rig.head[1] - hy, 0);
      this.legs = [[rig.fx, rig.lz], [rig.fx, -rig.lz], [rig.bx, rig.lz], [rig.bx, -rig.lz]].map(([x, z]) => { const leg = part(this.torso, 'leg'); leg.position.set(x - hx, 0, z); return leg; });
      this.tail = part(this.torso, 'tail'); this.tail.position.set(rig.tail[0] - hx, rig.tail[1] - hy, 0);
      if (rig.ears) { this.ears = part(this.head, 'ears'); this.ears.position.set(rig.ears[0], rig.ears[1], 0); }
      this.size = rig.size; this.speed = rig.speed;
    } else if (kind === 'bunny') {
      const part = parts(key, () => bunnyGeometries(look));
      part(this.torso, 'body');
      this.head = part(this.torso, 'head'); this.head.position.set(0.12, 0.26, 0);
      this.size = 1.45; this.speed = 1.6;
    } else {
      parts(key, () => duckGeometries(look))(this.torso, 'body');
      this.size = look.small ? 0.55 : 1.25; this.speed = 0.5;
    }
    this.g.scale.setScalar(this.size);
  }
  place(x, z) { this.leave(); this.x = x; this.z = z; this.y = 0; this.route = []; this.go = false; this.settle(); }
  settle(nav) {
    const deck = !this.perched && !this.jump ? (nav?.deckHeight?.(this.x, this.z) ?? 0) : 0;
    this.g.position.set((this.field ? this.field.ox : 0) + this.x, 0.03 + this.y + deck, (this.field ? this.field.oz : 0) + this.z);
    this.g.rotation.y = this.ang;
  }
  // up onto a bench, the rim of a bed or a rock, and off it again
  claim(spot) { this.spot = spot; spot.by = this; }
  leave() { if (this.spot) this.spot.by = null; this.spot = null; this.perched = false; this.jump = null; }
  perch() {
    const s = this.spot;
    this.x = s.x; this.z = s.z; this.y = s.y; this.ang = s.ang; this.perched = true; this.go = false;
    this.mode = this.kind === 'cat' ? 'loaf' : 'stand';
    this.wait = 14 + this.rnd() * 22;
  }
  leap(x, y, z, down) {
    this.jump = { x: this.x, y: this.y, z: this.z, tx: x, ty: y, tz: z, u: 0, down };
    this.ang = Math.atan2(-(z - this.z), x - this.x);
    this.perched = false; this.go = false; this.mode = 'stand';
  }
  fly(dt) {
    const j = this.jump;
    j.u = Math.min(1, j.u + dt / 0.55);
    this.x = j.x + (j.tx - j.x) * j.u; this.z = j.z + (j.tz - j.z) * j.u;
    this.y = j.y + (j.ty - j.y) * j.u + Math.sin(Math.PI * j.u) * 0.4;
    if (j.u < 1) return;
    this.jump = null;
    if (!j.down) this.perch();
    else { this.y = 0; this.leave(); this.wait = 1 + this.rnd() * 2; }
  }

  // somewhere new to go
  plan(nav, home, spots) {
    const r = this.rnd, k = this.kind;
    if (isHorse(k)) return this.amble(nav);
    let to = null;
    // cats like somewhere warm to loaf, and one of the goats likes to be on top of things
    if (spots && (k === 'cat' ? r() < 0.4 : this.look.climber && r() < 0.5)) {
      const free = spots.filter(s => !s.by && Math.hypot(s.x - this.x, s.z - this.z) < 26);
      const spot = free[Math.floor(r() * free.length)];
      if (spot) { to = nav.near(spot.ax, spot.az); if (to) this.claim(spot); }
    }
    if (k === 'dog' && home && r() < 0.2) to = nav.near(home[0] + (r() - 0.5), home[1] + (r() - 0.5));
    if (!to && k === 'piglet' && this.mother) to = nav.near(this.mother.x + (r() - 0.5) * 2, this.mother.z + (r() - 0.5) * 2);
    if (!to && k === 'pig' && r() < 0.35) { const m = FIELDS.farmyard.mud; to = nav.near(m.x + (r() - 0.5) * m.r, m.z + (r() - 0.5) * m.r); }
    if (!to) to = k === 'dog' ? nav.pick(this.x, this.z, 6, 24, r, 2) : k === 'bunny' ? nav.pick(this.x, this.z, 2, 8, r, 1) : FARM.has(k) ? nav.pick(this.x, this.z, 0.8, 4.5, r) : nav.pick(this.x, this.z, 4, 14, r);
    if (!to) { this.wait = 2; return; }
    this.walk(nav, to, k === 'dog' ? [0, 1.6, 1] : k === 'bunny' ? [0, 1, 2.4] : [0, 1.2, 1]);
  }
  walk(nav, to, cost = [0, 1.2, 1]) {
    const path = to && nav.route(this.x, this.z, to[0], to[1], cost);
    if (!path || path.length < 2) { this.leave(); this.wait = 1 + this.rnd() * 2; return false; }
    this.route = path.slice(1); this.go = true; this.mode = 'go';
    return true;
  }
  // a horse's next idea: a lap at a trot, nose to nose with another, or a few steps and more grass
  amble(nav) {
    const r = this.rnd, herd = this.field.herd, others = herd.filter(o => o !== this), dice = r();
    this.friend = null;
    const calm = !herd.some(o => o.lapping);
    if (calm && this.kind === 'horse' && dice < 0.12 && !others.some(o => o.friend)) return this.lap(nav);
    const idle = others.filter(o => !o.friend);
    if (calm && dice < 0.3 && idle.length && this.meet(idle[Math.floor(r() * idle.length)], nav)) return;
    let to = null;
    if (this.mother && r() < 0.7) to = nav.near(this.mother.x + (r() - 0.5) * 3, this.mother.z + (r() - 0.5) * 3);
    for (let i = 0; !to && i < 12; i++) {
      const p = nav.pick(this.x, this.z, 0.8, 4, r);
      // not where another stands, or is heading
      if (p && others.every(o => { const [u, v] = o.go ? o.route[o.route.length - 1] : [o.x, o.z]; return Math.hypot(p[0] - u, p[1] - v) > 2; })) to = p;
    }
    this.walk(nav, to);
  }
  lap(nav) {
    const a0 = Math.atan2(this.z - LAP.z, this.x - LAP.x), dir = this.rnd() < 0.5 ? 1 : -1;
    const ring = Array.from({ length: 17 }, (_, i) => { const a = a0 + dir * i * Math.PI / 8; return [LAP.x + Math.cos(a) * LAP.r, LAP.z + Math.sin(a) * LAP.r]; });
    if (!this.walk(nav, ring[0])) return;
    this.route.push(...ring.slice(1));
    this.lapping = true; this.speed = TROT;
    // the others come in off the track
    for (const o of this.field.herd) {
      const dx = o.x - LAP.x, dz = o.z - LAP.z, d = Math.hypot(dx, dz);
      if (o !== this && d > 1.6) o.walk(nav, nav.near(LAP.x + dx / d * 1.2, LAP.z + dz / d * 1.2));
    }
  }
  // both walk to a spot between them, the last stretch head on, until their noses all but touch
  meet(o, nav) {
    let mx = (this.x + o.x) / 2, mz = (this.z + o.z) / 2;
    const d = Math.hypot(mx - LAP.x, mz - LAP.z), l = Math.hypot(o.x - this.x, o.z - this.z) || 1;
    if (d > 1) { mx = LAP.x + (mx - LAP.x) / d; mz = LAP.z + (mz - LAP.z) / d; }
    const ux = (o.x - this.x) / l, uz = (o.z - this.z) / l;
    for (const [h, s] of [[this, -1], [o, 1]]) {
      const nose = 0.9 * h.size;                     // from its middle to its muzzle
      if (!h.walk(nav, [mx + ux * s * (nose + 0.7), mz + uz * s * (nose + 0.7)])) { this.friend = o.friend = null; return false; }
      h.route.push([mx + ux * s * nose, mz + uz * s * nose]);
      h.friend = h === this ? o : this;
    }
    return true;
  }
  rest() {
    const r = this.rnd(), k = this.kind, q = this.rnd();
    this.go = false;
    if (isHorse(k)) {
      this.lapping = false; this.speed = this.rig.speed;
      this.mode = this.friend ? 'nose' : r < 0.7 ? 'sniff' : 'stand';
      this.wait = this.mode === 'nose' ? 5 + q * 3 : this.mode === 'sniff' ? 6 + q * 10 : 2 + q * 4;
    } else if (this.spot) { const s = this.spot; this.leap(s.x, s.y, s.z, false); }
    else if (k === 'dog') { this.mode = r < 0.55 ? 'sit' : r < 0.85 ? 'sniff' : 'stand'; this.wait = 2 + q * 5; }
    else if (k === 'cat') {
      this.mode = r < 0.4 ? 'sit' : r < 0.7 ? 'groom' : r < 0.84 ? 'stretch' : 'stand';
      this.wait = this.mode === 'stretch' ? 2.6 : 4 + q * 9;
    } else if (k === 'sheep' || k === 'cow') { this.mode = r < 0.6 ? 'sniff' : r < 0.85 ? 'lie' : 'stand'; this.wait = this.mode === 'lie' ? 10 + q * 14 : 3 + q * 7; }
    else if (k === 'goat') { this.mode = r < 0.4 ? 'sniff' : r < 0.9 ? 'stand' : 'lie'; this.wait = this.mode === 'lie' ? 6 + q * 8 : 1 + q * 4; }
    else if (k === 'pig' || k === 'piglet') { this.mode = r < 0.5 ? 'sniff' : r < 0.75 ? 'lie' : 'stand'; this.wait = this.mode === 'lie' ? 6 + q * 12 : 1 + q * 5; }
    else { this.mode = r < 0.6 ? 'nibble' : 'look'; this.wait = 1.5 + q * 5; }
  }

  update(dt, t, nav, home, spots, moving) {
    // after dark the cats and the farm sleep where they are, once they have got there
    const asleep = clock.night && (this.kind === 'cat' || FARM.has(this.kind) || isHorse(this.kind)) && !this.jump && !this.go;
    if (asleep) {
      const mode = this.kind === 'cat' ? 'loaf' : isHorse(this.kind) ? 'doze' : 'lie';
      if (this.mode !== mode) { this.mode = mode; this.wait = 1 + this.rnd() * 6; }      // and wake one by one
    }
    if (moving && !asleep) {
      if (this.jump) this.fly(dt);
      else if (this.perched) { this.wait -= dt; if (this.wait <= 0) { const s = this.spot; this.leap(s.ax, 0, s.az, true); } }
      else if (!this.go) {
        // (nose to nose: the first to arrive waits for the other)
        if (!(this.friend && this.friend.go && this.friend.friend === this)) this.wait -= dt;
        if (this.wait <= 0) this.plan(nav, home, spots);
      }
      else {
        const [tx, tz] = this.route[0];
        const dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz);
        if (d < 0.06) { this.route.shift(); if (!this.route.length) this.rest(); }
        else {
          // turn toward where it's going, then go
          const want = Math.atan2(-dz, dx);
          let da = want - this.ang; da = Math.atan2(Math.sin(da), Math.cos(da));
          this.ang += clamp(da, -7 * dt, 7 * dt);
          const facing = Math.cos(da) > 0.3;
          let step = 0;
          if (this.kind === 'bunny') {
            // hops: a third of a second in the air, a moment on the ground
            this.hop = (this.hop + dt / 0.46) % 1;
            step = this.hop < 0.7 && facing ? this.speed * dt : 0;
          } else step = facing ? this.speed * dt : this.speed * dt * 0.3;
          step = Math.min(step, d);
          this.x += dx / d * step; this.z += dz / d * step;
          this.phase += step / this.size * (this.rig ? this.rig.gait : 9);
        }
      }
    }
    this.pose(asleep && !moving ? 1 : dt, t, moving);       // with motion off, lie down at once
    this.settle(nav);
  }

  pose(dt, t, moving) {
    const k = this.kind, going = this.go && moving, rig = this.rig;
    const ease = (v, to, rate) => v + (to - v) * Math.min(1, dt * rate);
    if (rig) {
      const m = going || this.jump ? 'go' : this.mode;
      const want = { sit: m === 'sit' || m === 'groom' ? 1 : 0, lie: m === 'lie' || m === 'loaf' ? 1 : 0, groom: m === 'groom' ? 1 : 0, stretch: m === 'stretch' ? 1 : 0, graze: m === 'sniff' ? 1 : m === 'doze' ? 0.38 : 0 };
      for (const p of POSES) this[p] = ease(this[p], want[p], p === 'stretch' ? 3 : 5);
      const { sit: s, lie, groom, stretch, graze } = this;
      const trot = going && this.lapping;
      const swing = going ? Math.sin(this.phase) * rig.swing * (trot ? 1.5 : 1) : 0;
      const [hx, hy] = rig.hip, [gx, gy, gz] = rig.graze;
      this.torso.rotation.z = 0.62 * s - 0.42 * stretch;
      this.torso.position.y = hy - rig.sit * s - rig.lie * lie + (going ? Math.abs(Math.cos(this.phase)) * rig.bounce * (trot ? 5 : 1) : 0);
      const [fl, fr, bl, br] = this.legs;
      const fold = lie * Math.PI / 2;
      // washing: one forepaw comes up to its face
      fl.rotation.z = swing - 0.62 * s + fold + 1.5 * stretch + groom * (2.7 + Math.sin(t * 7 + this.seed) * 0.14);
      fr.rotation.z = -swing - 0.62 * s + fold + 1.5 * stretch;
      const hind = (rig.hind ?? -1.5) * s;
      bl.rotation.z = -swing + hind + fold + 0.42 * stretch;
      br.rotation.z = swing + hind + fold + 0.42 * stretch;
      for (const leg of this.legs) leg.scale.y = 1 - lie * (k === 'cat' ? 0.45 : 0.68);
      // the head looks about, down to graze or at a smell, or dips to lick a paw
      const nibble = Math.sin(t * (k === 'dog' ? 9 : 5) + this.seed) * 0.06;
      this.head.position.set(rig.head[0] - hx + gx * graze, rig.head[1] - hy + gy * graze, 0);
      const tilt = m === 'sniff' ? gz + nibble
        : m === 'doze' ? -0.55
        : m === 'nose' ? (k === 'foal' ? 0.3 : -0.12) + nibble * 0.5
        : trot ? 0.18
        : -0.62 * s + 0.55 * stretch - groom * (0.35 + Math.sin(t * 7 + this.seed) * 0.16) + (going ? Math.sin(this.phase * 2) * 0.04 : 0);
      this.head.rotation.z = ease(this.head.rotation.z, tilt, 6);
      this.head.rotation.y = ease(this.head.rotation.y, going || m === 'sniff' || m === 'stretch' || m === 'nose' || m === 'doze' ? 0 : m === 'groom' ? 0.35 : Math.sin(t * 0.7 + this.seed) * 0.55, 3);
      const tail = this.tail.rotation;
      if (k === 'cat') {
        // swishing: along the ground when it loafs, behind it otherwise
        tail.set(Math.sin(t * 1.3 + this.seed) * (s > 0.5 ? 0.55 : 0.35) * (1 - lie), Math.sin(t * 1.7 + this.seed) * 0.7 * lie, going ? 0.1 : -0.5 * s * (1 - lie) + 1.5 * lie);
      } else if (k === 'dog') {
        tail.x = Math.sin(t * (going ? 16 : 10) + this.seed) * (going || s > 0.5 ? (this.look.pom ? 0.3 : 0.6) : 0.25);
        tail.z = this.look.pom ? 0 : -0.3 * s;
      } else if (isHorse(k)) {
        // a lazy swing, now and then a hard swish at a fly; streaming out behind at a trot
        tail.x = m === 'doze' ? 0 : Math.sin(t * 1.6 + this.seed) * 0.14 + (Math.sin(t * 0.8 + this.seed * 2) > 0.75 ? Math.sin(t * 9) * 0.55 : 0);
        tail.z = ease(tail.z, trot ? -0.95 : 0, 4);
        this.ears.rotation.x = m !== 'doze' && Math.sin(t * 1.1 + this.seed * 3) > 0.9 ? Math.sin(t * 22) * 0.45 : 0;
      } else tail.x = Math.sin(t * (k === 'cow' ? 1.7 : 4) + this.seed) * (k === 'cow' ? 0.4 : 0.25);
    } else if (k === 'bunny') {
      const air = going && this.hop < 0.7 ? Math.sin(this.hop / 0.7 * Math.PI) : 0;
      this.torso.position.y = air * 0.13;
      this.torso.rotation.z = going ? (this.hop < 0.35 ? 0.18 : -0.12) * air : ease(this.torso.rotation.z, this.mode === 'look' ? 0.35 : 0, 4);
      this.torso.scale.set(1 - air * 0.06, 1 + air * 0.1, 1);
      const nib = !going && this.mode === 'nibble';
      this.head.rotation.z = ease(this.head.rotation.z, nib ? -0.45 + Math.sin(t * 13 + this.seed) * 0.06 : 0, 6);
      this.head.rotation.y = ease(this.head.rotation.y, nib || going ? 0 : Math.sin(t * 0.9 + this.seed) * 0.5, 3);
    }
  }
}

// ducks: a mother and her ducklings in a line, or a pair, paddling round a pond
class Ducks {
  constructor(pond, rnd, family, parts) {
    this.pond = pond; this.list = [];
    this.t = rnd() * 50; this.dir = rnd() < 0.5 ? 1 : -1; this.seed = rnd() * 100;
    const mallard = { body: '#d9cdb8', head: '#2f6b4f', wing: '#8a7a66' }, white = { body: '#f7f3ea', head: '#f7f3ea', wing: '#e3dccd' };
    const looks = family ? [rnd() < 0.5 ? mallard : white, ...Array.from({ length: 3 }, () => ({ body: '#f6d54a', head: '#f6d54a', wing: '#e8bf2e', small: true }))] : [mallard, white];
    for (const look of looks) this.list.push(new Critter('duck', look, rnd, parts));
  }
  update(dt, moving) {
    if (moving) this.t += dt * 0.12 * this.dir;
    const { x, z, a, b, dy = 0 } = this.pond;
    this.list.forEach((d, i) => {
      // round a gently wobbling loop well inside the bank; the little ones follow on behind
      const s = this.t - (i ? 0.05 + (i - 1) * 0.04 : 0) * this.dir;
      const w = 0.5 + 0.08 * Math.sin(s * 3 + this.seed);
      const px = x + Math.cos(s * 2 * Math.PI) * a * w, pz = z + Math.sin(s * 2 * Math.PI) * b * w;
      const dx = -Math.sin(s * 2 * Math.PI) * a * this.dir, dz = Math.cos(s * 2 * Math.PI) * b * this.dir;
      d.x = px; d.z = pz; d.ang = Math.atan2(-dz, dx);
      d.g.position.set(px, dy + 0.035 + Math.sin(this.t * 40 + i * 1.7) * 0.006, pz);
      d.g.rotation.y = d.ang;
      d.torso.rotation.z = Math.sin(this.t * 25 + i) * 0.04;
    });
  }
}

// where a cat can get up and loaf: the benches in the square, and the near edges of the beds
function loafSpots(lots) {
  const out = [
    { x: 4.45, z: -0.8, y: 0.53, ang: -Math.PI / 2, ax: 5.7, az: -0.8 },
    { x: -0.8, z: 4.45, y: 0.53, ang: 0, ax: -0.8, az: 5.7 },
  ];
  for (const lot of lots) {
    if (lot.kind !== 'plot') continue;
    const [lx, lz] = lotCentre(lot.a, lot.b), edge = BED_W / 2 - 0.08;
    for (const [bx, bz] of BED_SPOTS[clamp(lot.beds || 1, 1, BED_SPOTS.length - 1)]) {
      const x = lx + bx, z = lz + bz;
      out.push({ x: x - 0.7, z: z + edge, y: 0.46, ang: 0, ax: x - 0.7, az: z + edge + 0.9 });
      out.push({ x: x + edge, z: z - 0.5, y: 0.46, ang: -Math.PI / 2, ax: x + edge + 0.9, az: z - 0.5 });
    }
  }
  return out;
}

// a fenced field has a small grid of its own, so what lives there cannot get out
function makeField(kind, a, b) {
  // (the horses are long: they keep further from the rails)
  const nav = new NavGrid(FIELD_HALF, 0.4), inner = FIELD_HALF - (kind === 'corral' ? 1.2 : 0.6);
  nav.each((x, z) => (Math.abs(x) < inner && Math.abs(z) < inner ? 1 : 0));
  for (const [name, o] of Object.entries(FIELDS[kind])) if (name !== 'mud') nav.disc(o.x, o.z, o.r);
  const rock = FIELDS[kind].rock;
  const spots = rock ? [{ x: rock.x, z: rock.z, y: 0.58, ang: -0.7, ax: rock.x - 1.3, az: rock.z + 0.4 }] : null;
  return { kind, nav, spots, herd: [], ox: a * LOT, oz: b * LOT };
}

// all the animals on the island
class Critters {
  constructor(root) {
    this.group = new THREE.Group();
    root.add(this.group);
    this.list = []; this.ducks = []; this.spots = [];
    this.nav = null; this.home = null;
    this.batches = new Batches(this.group, personMat, 64);
    this.geos = new Map();
    // a soft scribble of shadow under each, so they stand on the grass (and hop off it)
    this.shadow = new StrokeSet('crayon', { capacity: 256, dynamic: true, material: strokeMat('crayon') });
    this.group.add(this.shadow.mesh());
  }
  clear() {
    this.batches.dispose();
    this.geos.clear();
    this.list = []; this.ducks = [];
  }
  dispose() {
    this.clear();
    const shadow = this.shadow.mesh();
    shadow.geometry.dispose();
    shadow.material.dispose();
    this.group.removeFromParent();
  }
  // a new island: new animals, as many as it has room for
  populate(sc, nav, wild, many = false, salt = 0, lots = []) {
    this.clear();
    this.nav = nav; this.home = sc.home || null;
    this.spots = loafSpots(lots);
    const rnd = rngOf(1234 + wild * 7 + salt);
    const parts = (key, build) => {
      let G = this.geos.get(key);
      if (!G) this.geos.set(key, (G = build()));
      return (parent, name) => this.batches.part(parent, key + ':' + name, () => G[name]);
    };
    const add = (kind, look, near, field = null) => {
      const where = field ? field.nav : nav, reach = field ? FIELD_HALF : sc.half * 0.85;
      let at = null;
      if (near) at = where.near(near[0] + (rnd() - 0.5) * 3, near[1] + (rnd() - 0.5) * 3);
      for (let k = 0; !at && k < 40; k++) at = where.near((rnd() - 0.5) * reach * 2, (rnd() - 0.5) * reach * 2);
      if (!at) return null;
      const c = new Critter(kind, look, rnd, parts);
      c.field = field;
      c.place(at[0], at[1]);
      this.list.push(c);
      return c;
    };
    // fewer to an island when there are several islands
    const nDogs = many ? 2 : 3 + (wild > 2 ? 1 : 0), nCats = many ? CATS.length : 6, nBunnies = many ? 3 : 5 + Math.min(4, wild);
    const o = Math.abs(salt) % 7;
    for (let i = 0; i < nDogs; i++) {
      const c = add('dog', i === 1 ? POMERANIAN : DOGS[(i + o) % DOGS.length], i === 0 ? this.home : null);
      if (c) c.mode = 'sit';
    }
    // every coat in turn, so all four are about
    for (let i = 0; i < nCats; i++) {
      const c = add('cat', CATS[(i + o) % CATS.length]);
      if (!c) continue;
      // two start out loafing (one on a bench, one on a bed), the rest sit or wash
      const spot = i === 0 ? this.spots[0] : i === 1 ? this.spots[2 + Math.floor(rnd() * (this.spots.length - 2))] : null;
      if (spot) { c.claim(spot); c.perch(); }
      else c.mode = i % 2 ? 'groom' : 'sit';
      c.wait = 5 + rnd() * 12;
    }
    for (let i = 0; i < nBunnies; i++) add('bunny', BUNNIES[(i + o) % BUNNIES.length]);
    for (const lot of lots) {
      if (!isField(lot.feature)) continue;
      const field = makeField(lot.feature, lot.a, lot.b);
      const herd = (kind, look, mother) => {
        const c = add(kind, look, mother && [mother.x, mother.z], field);
        if (c) { c.mother = mother || null; c.rest(); c.wait *= rnd(); }
        return c;
      };
      if (field.kind === 'corral') {
        const [bay] = [[-1.8, 1], [1.8, 1.8], [1.4, -1.6]].map((at, i) => add('horse', HORSES[i], at, field));
        const foal = bay && add('foal', HORSES[0], [bay.x, bay.z], field);
        if (foal) foal.mother = bay;
        field.herd = this.list.filter(c => c.field === field);
        for (const c of field.herd) { c.rest(); c.wait *= rnd(); }
      } else if (field.kind === 'paddock') {
        for (let i = 0; i < 5; i++) herd('sheep', SHEEP[i === 4 ? 1 : 0]);
        for (const look of GOATS) {
          const c = herd('goat', look);
          if (c && look.climber && field.spots) { c.claim(field.spots[0]); c.perch(); }
        }
      } else {
        const sows = [herd('pig', PIG), herd('pig', PIG)];
        for (let i = 0; i < 3; i++) if (sows[i % 2]) herd('piglet', PIG, sows[i % 2]);
        herd('cow', COW);
      }
    }
    [...sc.ponds, ...(sc.river && !sc.river.dry ? [sc.river.habitat] : [])].forEach((p) => {
      const d = new Ducks(p, rnd, p.a > 3, parts);
      d.update(0, false);
      this.ducks.push(d);
    });
    for (const c of this.list) { c.pose(1, 0, false); c.settle(); }
    this.paint();
  }
  // the beds changed: anyone now standing in one steps out, and finds a new way
  setNav(nav, lots = []) {
    this.nav = nav;
    this.spots = loafSpots(lots);
    for (const c of this.list) {
      if (c.field) continue;
      if (c.spot || !nav.at(c.x, c.z)) { const at = nav.near(c.x, c.z); if (at) { c.place(at[0], at[1]); c.mode = 'sit'; } }
      if (c.go) { c.route = []; c.go = false; c.wait = 0.2; }
    }
  }
  paint() {
    this.batches.paint([...this.list, ...this.ducks.flatMap(d => d.list)].map(c => c.g));
  }
  update(dt, t, moving) {
    if (!this.nav) return;
    for (const c of this.list) c.update(dt, t, c.field ? c.field.nav : this.nav, c.field ? null : this.home, c.field ? c.field.spots : this.spots, moving);
    for (const d of this.ducks) d.update(dt, moving);
    // Keep animal behavior continuous when an island comes back into focus.
    if (!this.group.visible) return;
    this.paint();
    const sh = this.shadow;
    sh.clear();
    // shading under each, hatched in pencil like the shadows of the drawing: a few short strokes along the body
    const col = rgb('#7d776a');
    const hatch = (x, z, rx, rz, ang, k) => {
      const ca = Math.cos(ang), sa = -Math.sin(ang);
      for (let i = -2; i <= 2; i++) {
        const off = i * rz * 0.42, len = rx * Math.sqrt(Math.max(0.05, 1 - (i / 2.7) ** 2));
        const cx = x - sa * off, cz = z + ca * off;
        sh.add(new Float32Array([cx - ca * len, 0.05, cz - sa * len, cx + ca * len, 0.05, cz + sa * len]), 2, { width: 0.075, color: col, pressure: 0.8 * k, seed: i * 7 + 3, taper: 0.7 });
      }
    };
    for (const c of this.list) {
      if (c.perched || c.jump) continue;           // up on something
      const air = c.kind === 'bunny' && c.go && c.hop < 0.7 ? Math.sin(c.hop / 0.7 * Math.PI) : 0;
      const s = c.size * (c.rig ? c.rig.shade : 0.24);
      const x = (c.field ? c.field.ox : 0) + c.x, z = (c.field ? c.field.oz : 0) + c.z;
      hatch(x - Math.cos(c.ang) * 0.04 * c.size, z + Math.sin(c.ang) * 0.04 * c.size, s * (1 - air * 0.25), s * 0.42 * (1 - air * 0.25), c.ang, 1 - air * 0.5);
    }
    sh.flush();
  }
  set visible(v) { this.group.visible = v; }
}


export { BUNNIES, CATS, Critter, Critters, DOGS, Ducks, NAV_DX, NAV_DZ, NavGrid, POMERANIAN, bunnyGeometries, catGeometries, dogGeometries, duckGeometries, pomGeometries, turn };
