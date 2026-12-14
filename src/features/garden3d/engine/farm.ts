/* eslint-disable */
// @ts-nocheck
// The small farm: sheep, goats, pigs, a cow and horses, and the fenced fields they live in (see FIELDS in ../placement).
// Built like the other animals: a body, a head, one leg (used four times) and a tail, facing +x.
import { FIELD_HALF, FIELDS } from "../placement";
import { Builder } from "./builder";
import { box, boxC, cyl, ball, gable, merge, slabShape } from "./kit";
import { stringLights } from "./light-layout";
import { buildPorchLight, buildWindow } from "./props";
import { rgb } from "./palette";

// An egg whose rings run along x, so its colour can change along the back: col(x from its middle, angle round the
// spine, 0 underneath). For stripes, bibs and patches.
function barrel(b, cx, cy, cz, rx, ry, rz, col, opts = {}) {
  const outer = b.xf;
  b.xf = v => {
    const w = [cx + v[1], cy - v[0], cz + v[2], v[3], v[4], v[5]];
    return outer ? outer(w) : w;
  };
  b.ball(0, 0, 0, ry, rx, rz, 0, typeof col === 'function' ? col : () => col, opts);
  b.xf = outer;
}
const fluffy = k => (th, ph) => 1 + k * Math.sin(th * 6) * Math.sin(ph * 7);
// a pointed ear (or horn), from (x, y, z) to (x + dx, y + h, z + dz)
const point = (b, x, y, z, h, r, col, dx = 0, dz = 0) =>
  b.tube([{ y, cx: x, cz: z, rx: r, rz: r * 0.75, b0: 0 }, { y: y + h, cx: x + dx, cz: z + dz, rx: 0.006, rz: 0.006, b0: 0 }], 6, col, { capTop: false });
// two eyes on the sides of a head
function eyes(h, x, y, z, r, col = 'graphite') {
  h.outline = 0;
  for (const s of [1, -1]) {
    h.ball(x, y, z * s, r, r * 1.15, r * 0.8, 0, rgb(col), { nLon: 8, nLat: 5 });
    h.ball(x + r * 0.6, y + r * 0.45, (z + r * 0.35) * s, r * 0.34, r * 0.34, r * 0.3, 0, [1, 1, 1], { nLon: 6, nLat: 4 });
  }
  h.outline = 1;
}
/** A leg hanging from the hip: `len` long, with a foot (or hoof) at the bottom. */
function legGeometry(len, r, leg, foot) {
  const l = new Builder(1);
  l.tube([{ y: -len, rx: r * 0.75, rz: r * 0.75, b0: 0 }, { y: -len * 0.5, rx: r * 0.8, rz: r * 0.8, b0: 0 }, { y: 0, rx: r * 1.3, rz: r * 1.2, b0: 0 }], 8, leg);
  l.ball(r * 0.25, -len + r * 0.5, 0, r * 1.15, r * 0.7, r, 0, foot, { nLon: 8, nLat: 5, floor: -len - 0.015 });
  return l.geometry();
}
// shift a body built at ground level so that it turns about its back hips
const about = (b, x, y) => { b.xf = v => [v[0] - x, v[1] - y, v[2], v[3], v[4], v[5]]; };

export function sheepGeometries(look) {
  const wool = rgb(look.wool), face = rgb(look.face), pale = rgb(look.muzzle);
  const b = new Builder(1);
  about(b, -0.2, 0.36);
  barrel(b, -0.02, 0.52, 0, 0.33, 0.23, 0.25, wool, { nLon: 16, nLat: 12, bulge: fluffy(0.09) });
  b.ball(-0.22, 0.54, 0, 0.17, 0.18, 0.2, 0, wool, { nLon: 12, nLat: 8, bulge: fluffy(0.1) });
  b.ball(0.18, 0.55, 0, 0.16, 0.19, 0.19, 0, wool, { nLon: 12, nLat: 8, bulge: fluffy(0.1) });
  const body = b.geometry();
  const h = new Builder(1);                          // about the neck
  h.ball(0.11, 0.02, 0, 0.12, 0.095, 0.085, 0, face, { nLon: 12, nLat: 8 });
  h.ball(0.2, -0.015, 0, 0.055, 0.052, 0.058, 0, pale, { nLon: 9, nLat: 5 });
  h.ball(0.04, 0.11, 0, 0.095, 0.075, 0.1, 0, wool, { nLon: 10, nLat: 7, bulge: fluffy(0.12) });
  for (const s of [1, -1]) h.ball(0.045, 0.045, 0.12 * s, 0.035, 0.022, 0.07, 0, face, { nLon: 8, nLat: 5 });
  eyes(h, 0.17, 0.052, 0.065, 0.02, '#f6f2e9');
  h.outline = 0;
  for (const s of [1, -1]) h.ball(0.188, 0.052, 0.072 * s, 0.01, 0.012, 0.009, 0, rgb('graphite'), { nLon: 6, nLat: 4 });
  const head = h.geometry();
  const t = new Builder(1);
  t.ball(-0.02, 0, 0, 0.07, 0.07, 0.07, 0, wool, { nLon: 9, nLat: 6, bulge: fluffy(0.12) });
  return { body, head, leg: legGeometry(0.34, 0.036, face, rgb('graphite')), tail: t.geometry() };
}

export function goatGeometries(look) {
  const fur = rgb(look.fur), patch = rgb(look.patch), horn = rgb('#8a7458'), dark = rgb('graphite');
  const b = new Builder(1);
  about(b, -0.2, 0.42);
  barrel(b, -0.01, 0.55, 0, 0.3, 0.15, 0.135, (x, a) => (Math.cos(a) > 0.45 || (x > -0.1 && x < 0.05 && Math.cos(a) > -0.4) ? patch : fur), { nLon: 16, nLat: 12 });
  b.ball(0.2, 0.58, 0, 0.12, 0.14, 0.12, 0, fur, { nLon: 12, nLat: 8 });
  const body = b.geometry();
  const h = new Builder(1);                          // about the neck
  h.tube([{ y: -0.05, cx: -0.01, rx: 0.075, rz: 0.07, b0: 0 }, { y: 0.13, cx: 0.08, rx: 0.055, rz: 0.055, b0: 0 }], 8, fur, { capTop: false, capBottom: false });
  barrel(h, 0.14, 0.15, 0, 0.125, 0.075, 0.072, (x, a) => (x > 0.035 || (Math.cos(a) < -0.6 && x > -0.06) ? patch : fur), { nLon: 12, nLat: 9 });
  for (const s of [1, -1]) {
    h.ball(0.07, 0.15, 0.115 * s, 0.028, 0.02, 0.07, 0, fur, { nLon: 8, nLat: 5 });   // ears out sideways
    if (look.horns) point(h, 0.11, 0.2, 0.035 * s, 0.14, 0.024, horn, -0.11, 0.03 * s);
  }
  if (look.horns) point(h, 0.2, 0.09, 0, -0.14, 0.028, rgb('#efe7d8'), -0.02);        // the beard
  eyes(h, 0.19, 0.185, 0.062, 0.019, '#e0aa3c');
  h.outline = 0;
  h.ball(0.262, 0.145, 0, 0.012, 0.018, 0.03, 0, dark, { nLon: 6, nLat: 4 });
  const head = h.geometry();
  const t = new Builder(1);
  point(t, 0, 0, 0, 0.13, 0.038, fur, -0.05);
  return { body, head, leg: legGeometry(0.4, 0.033, fur, dark), tail: t.geometry() };
}

export function pigGeometries(look) {
  const skin = rgb(look.skin), snout = rgb(look.snout), dark = rgb('#7c3f48');
  const b = new Builder(1);
  about(b, -0.2, 0.26);
  barrel(b, -0.01, 0.37, 0, 0.33, 0.21, 0.205, skin, { nLon: 16, nLat: 10 });
  const body = b.geometry();
  const h = new Builder(1);
  h.ball(0.07, 0.01, 0, 0.14, 0.13, 0.135, 0, skin, { nLon: 12, nLat: 8 });
  barrel(h, 0.21, -0.015, 0, 0.05, 0.06, 0.07, snout, { nLon: 10, nLat: 6 });
  for (const s of [1, -1]) point(h, 0.06, 0.1, 0.075 * s, 0.11, 0.05, snout, 0.05, 0.035 * s);
  eyes(h, 0.165, 0.055, 0.085, 0.017);
  h.outline = 0;
  for (const s of [1, -1]) h.ball(0.262, -0.01, 0.025 * s, 0.008, 0.018, 0.012, 0, dark, { nLon: 6, nLat: 4 });
  const head = h.geometry();
  const t = new Builder(1);                          // a curl
  for (let i = 0; i < 9; i++) { const a = i * 0.85; t.ball(-0.012 - i * 0.008, Math.sin(a) * 0.04, Math.cos(a) * 0.04 - 0.04, 0.018, 0.018, 0.018, 0, snout, { nLon: 6, nLat: 4 }); }
  return { body, head, leg: legGeometry(0.25, 0.048, skin, dark), tail: t.geometry() };
}

export function cowGeometries(look) {
  const hide = rgb(look.hide), spot = rgb(look.spot), pink = rgb('#efb6ad'), dark = rgb('graphite'), horn = rgb('#e8dcc0');
  const b = new Builder(1);
  about(b, -0.34, 0.55);
  barrel(b, -0.02, 0.7, 0, 0.52, 0.27, 0.26, (x, a) => (Math.sin(x * 11 + 1) + Math.cos(a * 2 + x * 5) > 0.35 ? spot : hide), { nLon: 20, nLat: 16 });
  b.ball(-0.18, 0.46, 0, 0.11, 0.08, 0.11, 0, pink, { nLon: 10, nLat: 6 });
  const body = b.geometry();
  const h = new Builder(1);
  h.tube([{ y: -0.14, cx: -0.04, rx: 0.13, rz: 0.11, b0: 0 }, { y: 0.1, cx: 0.09, rx: 0.1, rz: 0.1, b0: 0 }], 10, hide, { capTop: false, capBottom: false });
  barrel(h, 0.19, 0.11, 0, 0.19, 0.12, 0.125, (x, a) => (Math.abs(Math.sin(a)) > 0.75 && x < 0.06 ? spot : hide), { nLon: 14, nLat: 9 });
  h.ball(0.355, 0.075, 0, 0.075, 0.085, 0.1, 0, pink, { nLon: 10, nLat: 7 });
  for (const s of [1, -1]) {
    h.ball(0.1, 0.19, 0.17 * s, 0.04, 0.03, 0.085, 0, spot, { nLon: 8, nLat: 5 });
    point(h, 0.13, 0.2, 0.06 * s, 0.13, 0.028, horn, 0.02, 0.05 * s);
  }
  eyes(h, 0.3, 0.165, 0.095, 0.022);
  h.outline = 0;
  for (const s of [1, -1]) h.ball(0.428, 0.09, 0.04 * s, 0.008, 0.02, 0.016, 0, dark, { nLon: 6, nLat: 4 });
  const head = h.geometry();
  const t = new Builder(1);
  t.tube([{ y: -0.42, cx: -0.1, rx: 0.016, rz: 0.016, b0: 0 }, { y: -0.18, cx: -0.08, rx: 0.02, rz: 0.02, b0: 0 }, { y: 0, rx: 0.03, rz: 0.03, b0: 0 }], 7, hide);
  t.ball(-0.105, -0.45, 0, 0.042, 0.075, 0.042, 0, spot, { nLon: 8, nLat: 6 });
  return { body, head, leg: legGeometry(0.53, 0.058, hide, dark), tail: t.geometry() };
}

/** Long neck, mane, a tail to the hocks and hooves. The ears are a part of their own, so they can flick. */
export function horseGeometries(look) {
  const coat = rgb(look.coat), mane = rgb(look.mane), lower = rgb(look.lower), muzzle = rgb(look.muzzle), dark = rgb('graphite');
  const b = new Builder(1);
  about(b, -0.3, 0.72);
  barrel(b, -0.02, 0.88, 0, 0.44, 0.215, 0.19, coat, { nLon: 16, nLat: 12 });
  b.ball(-0.28, 0.91, 0, 0.2, 0.22, 0.205, 0, coat, { nLon: 12, nLat: 9 });
  b.ball(0.27, 0.89, 0, 0.18, 0.22, 0.18, 0, coat, { nLon: 12, nLat: 9 });
  const body = b.geometry();
  const h = new Builder(1);                          // about the foot of the neck
  h.tube([{ y: -0.08, cx: -0.04, rx: 0.135, rz: 0.11, b0: 0 }, { y: 0.19, cx: 0.13, rx: 0.095, rz: 0.075, b0: 0 }, { y: 0.45, cx: 0.27, rx: 0.07, rz: 0.058, b0: 0 }], 10, coat, { capTop: false, capBottom: false });
  for (let i = 0; i < 8; i++) {                      // the mane, down the back of the neck
    const t = i / 7, r = 0.135 - 0.065 * t;
    h.ball(-0.04 + 0.3 * t - 0.87 * r, -0.05 + 0.5 * t + 0.48 * r, 0, 0.055, 0.08, 0.034, 0, mane, { nLon: 8, nLat: 6 });
  }
  h.ball(0.31, 0.51, 0, 0.065, 0.045, 0.04, 0, mane, { nLon: 8, nLat: 5 });   // forelock
  // the head, carried nose down: everything from here is tipped about the top of the neck
  const c = Math.cos(-0.65), sn = Math.sin(-0.65);
  h.xf = v => [0.28 + (v[0] - 0.28) * c - (v[1] - 0.45) * sn, 0.45 + (v[0] - 0.28) * sn + (v[1] - 0.45) * c, v[2], v[3], v[4], v[5]];
  barrel(h, 0.36, 0.45, 0, 0.17, 0.095, 0.082, (x, a) => (look.blaze && Math.cos(a) < -0.8 ? rgb(look.blaze) : coat), { nLon: 18, nLat: 10 });
  h.ball(0.5, 0.435, 0, 0.075, 0.07, 0.07, 0, muzzle, { nLon: 10, nLat: 7 });
  if (look.blaze) h.ball(0.46, 0.492, 0, 0.075, 0.022, 0.028, 0, rgb(look.blaze), { nLon: 8, nLat: 5 });
  eyes(h, 0.32, 0.485, 0.073, 0.02);
  h.outline = 0;
  for (const s of [1, -1]) h.ball(0.56, 0.45, 0.033 * s, 0.014, 0.018, 0.015, 0, dark, { nLon: 6, nLat: 4 });
  const head = h.geometry();
  const e = new Builder(1);                          // about the poll
  for (const s of [1, -1]) point(e, 0, -0.01, 0.052 * s, 0.14, 0.034, coat, 0.01, 0.022 * s);
  const t = new Builder(1);
  t.tube([{ y: -0.64, cx: -0.17, rx: 0.012, rz: 0.012, b0: 0 }, { y: -0.46, cx: -0.18, rx: 0.075, rz: 0.062, b0: 0 }, { y: -0.2, cx: -0.14, rx: 0.07, rz: 0.058, b0: 0 }, { y: 0, rx: 0.04, rz: 0.036, b0: 0 }], 9, mane);
  const l = new Builder(1);
  l.tube([{ y: -0.72, rx: 0.038, rz: 0.038, b0: 0 }, { y: -0.4, rx: 0.042, rz: 0.042, b0: 0 }, { y: -0.34, rx: 0.052, rz: 0.05, b0: 0 }, { y: 0, rx: 0.095, rz: 0.075, b0: 0 }], 8, y => (y < -0.36 ? lower : coat));
  l.ball(0.012, -0.68, 0, 0.062, 0.05, 0.056, 0, rgb('#4a423c'), { nLon: 9, nLat: 6, floor: -0.732 });   // hoof
  return { body, head, ears: e.geometry(), leg: l.geometry(), tail: t.geometry() };
}

// ------------------------------------------------------------------------------------------ the fields
function hayBale(S, x, z, ry, y = 0) {
  S.addStatic(box(0.9, 0.5, 0.55, { x, y, z, ry }), 'butter');
  const c = Math.cos(ry), s = -Math.sin(ry);
  S.addStatic(merge([-0.22, 0.22].map(d => boxC(0.06, 0.52, 0.57, { x: x + c * d, y: y + 0.25, z: z + s * d, ry }))), 'kraft');
}

// post-and-rail all round, and a gate in the middle of the side that faces the garden (-z); k makes it taller
function fence(S, x, z, lights, k = 1, levels = [0.3, 0.55]) {
  const h = FIELD_HALF, gate = 0.75, posts = [], rails = [];
  const run = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 1.6), ry = Math.atan2(-(z1 - z0), x1 - x0);
    for (let i = 0; i <= n; i++) posts.push(box(0.13, 0.72 * k, 0.13, { x: x0 + (x1 - x0) * i / n, z: z0 + (z1 - z0) * i / n }));
    const offset = z1 === z0 ? [0, Math.sign(z0 - z) * 0.07] : [Math.sign(x0 - x) * 0.07, 0];
    const anchor = i => [x0 + (x1 - x0) * i / n + offset[0], 0.71 * k, z0 + (z1 - z0) * i / n + offset[1]];
    for (let i = 0; i < n; i += 2) {
      stringLights(lights.bulbs, pts => S.addWire(pts, 'crayon_graphite_thin'), anchor(i), anchor(Math.min(i + 2, n)), 0.15 * k);
    }
    for (const y of levels) rails.push(boxC(len, 0.07, 0.05, { x: (x0 + x1) / 2, y, z: (z0 + z1) / 2, ry }));
  };
  run(x - h, z + h, x + h, z + h);
  run(x + h, z + h, x + h, z - h);
  run(x - h, z - h, x - h, z + h);
  run(x - h, z - h, x - gate, z - h);
  run(x + gate, z - h, x + h, z - h);
  S.addStatic(merge(posts), 'wood');
  S.addStatic(merge(rails), 'plank');
  // the gate: taller posts, three bars and a brace
  S.addStatic(merge([-gate, gate].map(d => box(0.18, 0.95 * k, 0.18, { x: x + d, z: z - h }))), 'wood');
  S.addStatic(merge([
    ...[0.2, 0.42, 0.66].map(y => boxC(gate * 2 - 0.2, 0.08, 0.06, { x, y: y * k, z: z - h })),
    boxC(Math.hypot(gate * 2 - 0.2, 0.46 * k), 0.06, 0.05, { x, y: 0.43 * k, z: z - h + 0.02, rz: Math.atan2(0.46 * k, gate * 2 - 0.2) }),
    ...[-gate + 0.13, gate - 0.13].map(d => boxC(0.06, 0.6 * k, 0.07, { x: x + d, y: 0.43 * k, z: z - h })),
  ]), 'plank');
}

// a lean-to in the back corner (open to the front), a hay net hung from its post, and a water trough
function corral(S, x, z, lights) {
  const { shelter, trough } = FIELDS.corral, sx = x + shelter.x, sz = z + shelter.z;
  S.addStatic(merge([-1.35, 1.35].flatMap(dx => [box(0.14, 1.6, 0.14, { x: sx + dx, z: sz - 0.65 }), box(0.14, 2.05, 0.14, { x: sx + dx, z: sz + 0.65 })])), 'wood');
  S.addStatic(merge([box(2.7, 1.5, 0.07, { x: sx, z: sz - 0.65 }), box(0.07, 1.2, 1.3, { x: sx - 1.35, z: sz })]), 'plank');
  S.addStatic(boxC(3.1, 0.1, 1.7, { x: sx, y: 1.9, z: sz, rx: -0.335 }), 'brick');
  S.addStatic(box(2.55, 0.03, 1.2, { x: sx, z: sz }), 'butter');
  buildWindow(S, lights, sx - 0.51, 0.94, sz - 0.59, 0.62, 0.49);
  buildPorchLight(S, lights, sx - 1.35, 1.57, sz + 0.73);
  const hx = sx + 1.42, hy = 1.08, hz = sz + 0.86, r = 0.27;
  S.addStatic(ball(r, { x: hx, y: hy, z: hz, sy: 1.15 }, 10, 8), 'butter');
  for (const lon of [-1.2, -0.6, 0, 0.6, 1.2])
    S.addWire(Array.from({ length: 9 }, (_, i) => {
      const t = (i / 8 - 0.5) * Math.PI, out = r * 1.05 * Math.cos(t);
      return [hx + out * Math.sin(lon), hy + r * 1.2 * Math.sin(t), hz + out * Math.cos(lon)];
    }), 'crayon_kraft_thin');
  S.addWire([[hx, hy + r * 1.2, hz], [sx + 1.35, 1.95, sz + 0.68]], 'crayon_kraft_thin');
  const tx = x + trough.x, tz = z + trough.z;
  S.addStatic(merge([-0.5, 0.5].map(dx => box(0.14, 0.2, 0.55, { x: tx + dx, z: tz }))), 'wood');
  S.addStatic(box(1.4, 0.34, 0.6, { x: tx, y: 0.2, z: tz }), 'plank');
  S.addStatic(box(1.24, 0.02, 0.44, { x: tx, y: 0.54, z: tz }), 'water');
}

/** Draws one field on the island's ground sheet, centred on its lot. */
export function buildField(S, field, x, z, lights) {
  if (field === 'corral') { fence(S, x, z, lights, 1.4, [0.36, 0.64, 0.92]); corral(S, x, z, lights); return; }
  fence(S, x, z, lights);
  const at = FIELDS[field];
  if (field === 'paddock') {
    // a hay rack on legs, and the rock the goat likes to stand on
    const { x: fx, z: fz } = at.feeder, hx = x + fx, hz = z + fz;
    S.addStatic(merge([-0.55, 0.55].flatMap(dx => [-0.25, 0.25].map(dz => box(0.09, 0.62, 0.09, { x: hx + dx, z: hz + dz })))), 'wood');
    S.addStatic(box(1.35, 0.22, 0.62, { x: hx, y: 0.34, z: hz }), 'plank');
    S.addStatic(merge([-0.36, 0.02, 0.38].map((dx, i) => ball(0.26, { x: hx + dx, y: 0.6, z: hz + (i % 2) * 0.06, sy: 0.72 }, 8, 6))), 'butter');
    const r = at.rock;
    S.addStatic(ball(r.r, { x: x + r.x, y: 0.16, z: z + r.z, sy: 0.62 }, 9, 6), 'stone');
    S.addStatic(ball(0.34, { x: x + r.x + 0.55, y: 0.08, z: z + r.z + 0.3, sy: 0.7 }, 8, 5), 'stone');
    return;
  }
  // the farmyard: a water trough, a mud wallow and a couple of bales
  const t = at.trough;
  S.addStatic(box(1.5, 0.34, 0.6, { x: x + t.x, z: z + t.z }), 'plank');
  S.addStatic(box(1.34, 0.02, 0.44, { x: x + t.x, y: 0.34, z: z + t.z }), 'water');
  const m = at.mud, round = [], wet = [];
  for (let i = 0; i < 18; i++) {
    const a = i / 18 * Math.PI * 2, k = 0.86 + 0.14 * Math.sin(a * 3 + 1);
    round.push([x + m.x + Math.cos(a) * m.r * k, z + m.z + Math.sin(a) * m.r * k * 0.8]);
    wet.push([x + m.x + 0.2 + Math.cos(a) * m.r * 0.45 * k, z + m.z + Math.sin(a) * m.r * 0.34 * k]);
  }
  S.addStatic(slabShape(round, 0.005, 0.02), 'bark');
  S.addStatic(slabShape(wet, 0.012, 0.02), 'bedsoil');
  const bl = at.bales;
  const hx = x + bl.x, hz = z + bl.z - 0.37;
  S.addStatic(box(1.35, 1.13, 1.0, { x: hx, z: hz }), 'plank');
  S.addStatic(gable(hx, hz, 1.35, 1.0, 1.13, 0.42, 'x', 0.10), 'brick');
  buildWindow(S, lights, hx - 0.23, 0.73, hz + 0.53, 0.44, 0.34);
  buildPorchLight(S, lights, hx + 0.39, 0.92, hz + 0.54);
  hayBale(S, hx + 0.1, hz + 0.77, 0.35);
}

export { barrel, fluffy, point, eyes };
