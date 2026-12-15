/* eslint-disable */
// @ts-nocheck
// Ported from docs/reference/kudos-garden.html, lines 3110-3373.
import * as THREE from "three";
import { col, rgb } from "./palette";
import { U } from "./shared";
import { makeStrokeMaterial } from "./strokes";
import { colored, pencilSoft, registerStyles } from "./styles";
import { Builder } from "./builder";
import { BIG_KINDS, CENTRES, CENTRE_HEX, CROPS, FLOWER_HEX, KINDS, PETALS } from "../crayons";
import { gouacheMaterial, gouacheStroke } from "./look";

// ---- 10-kit.js
// =====================================================================================================
// The kit: page-wide state, seeded noise, plain shapes built straight into place (metres; x runs right-and-down
// on the page, z left-and-down, y up; the camera looks from +x,+z), the extra crayon styles the garden uses, and
// people (from Client Town, after Seven by Seven).
// =====================================================================================================
const $ = id => document.getElementById(id);
const state = { time: 0, frames: 0, calm: !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) };
const touchOnly = !!(window.matchMedia && window.matchMedia('(hover: none)').matches);
const narrowScreen = () => window.innerWidth <= 560;

const DEG = Math.PI / 180;
const MIN = 60e3, HOUR = 60 * MIN, DAY = 24 * HOUR;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hash2 = (x, y, s = 0) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};
const rngOf = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// ------------------------------------------------------------------------------------------ shapes
function tf(g, o = {}) {
  const { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = o;
  if (sx !== 1 || sy !== 1 || sz !== 1) g.scale(sx, sy, sz);
  if (rz) g.rotateZ(rz);
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (x || y || z) g.translate(x, y, z);
  return g;
}
const box = (w, h, d, o) => tf(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), o);
const boxC = (w, h, d, o) => tf(new THREE.BoxGeometry(w, h, d), o);
const cyl = (r, h, o, sides = 12, top: number | null = null) => tf(new THREE.CylinderGeometry(top ?? r, r, h, sides).translate(0, h / 2, 0), o);
const cone = (r, h, o, sides = 10) => tf(new THREE.ConeGeometry(r, h, sides).translate(0, h / 2, 0), o);
const ball = (r, o, w = 12, h = 8) => tf(new THREE.SphereGeometry(r, w, h), o);
function prismGeo(pts, depth, o) {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, steps: 1, curveSegments: 8 });
  g.translate(0, 0, -depth / 2);
  return tf(g, o);
}
// a flat shape on the ground (pts in x, z), raised to y, `h` thick
function slabShape(pts, y, h) {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], -p[1])));
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, steps: 1, curveSegments: 6 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, y, 0);
  return g;
}
function gable(cx, cz, w, d, y, h, along = 'x', over = 0.35) {
  if (along === 'z') return prismGeo([[-w / 2 - over, 0], [w / 2 + over, 0], [0, h]], d + over * 2, { x: cx, y, z: cz });
  return prismGeo([[-d / 2 - over, 0], [d / 2 + over, 0], [0, h]], w + over * 2, { ry: Math.PI / 2, x: cx, y, z: cz });
}

// geometry with only what the drawing needs, non-indexed
function plain(geo, matrix) {
  const g = new THREE.BufferGeometry();
  const src = geo.index ? geo.toNonIndexed() : geo;
  g.setAttribute('position', src.attributes.position.clone());
  if (src.attributes.normal) g.setAttribute('normal', src.attributes.normal.clone());
  else g.computeVertexNormals();
  if (matrix) g.applyMatrix4(matrix);
  return g;
}
// several geometries as one (positions and normals only, one style)
function merge(geos) {
  const parts = geos.filter(Boolean).map(g => (g.index ? g.toNonIndexed() : g));
  let n = 0;
  for (const s of parts) { if (!s.attributes.normal) s.computeVertexNormals(); n += s.attributes.position.count; }
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  let o = 0;
  for (const s of parts) {
    pos.set(s.attributes.position.array.subarray(0, s.attributes.position.count * 3), o * 3);
    nor.set(s.attributes.normal.array.subarray(0, s.attributes.position.count * 3), o * 3);
    o += s.attributes.position.count;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return g;
}

// Seen from far away, a crayon mark is a fraction of a pixel: every stroke material can drop them then (the
// solid colour and the pencil outlines stay). The shared uniform uHideMarks sends crayon strokes off screen.
U.uHideMarks = { value: 0 };
function strokeMat(tool, opts) {
  const m = makeStrokeMaterial(tool, opts);
  m.uniforms.uHideMarks = U.uHideMarks;
  m.vertexShader = m.vertexShader
    .replace('void main(){', 'uniform float uHideMarks;\nvoid main(){')
    .replace('float tool = iN.w; vTool = tool;', 'float tool = iN.w; vTool = tool;\n  if (uHideMarks > 0.5 && tool > 0.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }');
  return gouacheStroke(m);
}

// ------------------------------------------------------------------------------------------ the garden's crayons
// The box of crayons from Seven by Seven, plus the flower colours (names the flower artist chooses from).
// the kitchen garden: fruit and vegetables, grown big
// magical plants, drawn their own way; the big ones are for shout-outs
const MAGIC = new Set([...CROPS, 'starflower', 'crystal', 'lantern', 'moonflower', 'beanstalk']);
const STEM_GREEN = '#4c8a34', LEAF_GREEN = '#78b648', LEAF_LINE = '#3a6a26';
const pale = hex => hex === FLOWER_HEX.white || hex === FLOWER_HEX.cream;

{
  const extra = {
    blossom: {
      solid: { color: 'blush', shade: 0, fill: 0.95, lit: 0.88, deep: 0.14, flat: 0 },
      fill: [{ kind: 'tufts', color: [['fig', 2], ['blush', 1]], angle: 30, tuftJit: 70, spacing: 0.42, step: 0.6, len: 0.3, width: 0.1, widthJit: 0.3, pressure: 0.7, pressureJit: 0.3, bow: 0.25, valueJit: 0.08, maxSeg: 0.12, skip: 0.25 }],
      line: { color: 'fig', width: 0.07, pressure: 0.95, over: 0, overSd: 0.02, again: 0.25, weights: { outline: 1, border: 1, crease: 0, seam: 0 } },
    },
    pine: {
      solid: { color: 'olive', shade: 0, fill: 0.95, lit: 0.86, deep: 0.18, flat: 0 },
      fill: [{ kind: 'tufts', color: [['moss', 3], ['olive', 1]], angle: 60, tuftJit: 40, spacing: 0.4, step: 0.55, len: 0.32, width: 0.1, widthJit: 0.3, pressure: 0.7, pressureJit: 0.3, bow: 0.2, valueJit: 0.08, maxSeg: 0.12, skip: 0.2 }],
      line: { color: 'moss', width: 0.07, pressure: 0.95, over: 0, overSd: 0.02, again: 0.25, weights: { outline: 1, border: 1, crease: 0.5, seam: 0 } },
    },
    // tilled earth in a bed: dark kraft with rows scratched across it
    bedsoil: {
      solid: { color: '#6b4630', shade: 0, fill: 0.97, lit: 0.95, deep: 0.08, flat: 0 },
      fill: [{ kind: 'hatch', color: '#4a2d1c', angle: 'along', angleJit: 2, spacing: 0.36, width: 0.06, widthJit: 0.3, pressure: 0.5, pressureJit: 0.3, over: -0.02, overSd: 0.05, dash: 2.2, gap: 0.45, skip: 0.25, valueJit: 0.05 }],
      line: null,
    },
    // the wooden boards of a raised bed
    plank: colored('#dca865', '#8a5a2e', { fill: { angle: 'along', angleJit: 2, spacing: 0.16, dash: 6, gap: 0.12, skip: 0.15, pressure: 0.45 } }),
    // sandy garden paths
    gravel: {
      solid: { color: 'sandy', shade: 0, fill: 0.9, lit: 1, deep: 0.06, flat: 0 },
      fill: [{ kind: 'tufts', color: [['kraft', 2], ['oat', 1], ['stone', 1]], angle: 8, tuftJit: 80, spacing: 0.42, step: 0.7, len: 0.1, width: 0.08, widthJit: 0.4, pressure: 0.6, pressureJit: 0.3, bow: 0.05, valueJit: 0.08 }],
      line: null,
    },
    // the island's lawn: the same as Seven by Seven's, tufts a little longer
    meadow: {
      solid: { color: '#bdd394', shade: 0, fill: 0.95, lit: 1, deep: 0.06, flat: 0 },
      fill: [{ kind: 'tufts', color: [['#9fbd72', 3], ['#8fb065', 1]], angle: 70, tuftJit: 25, spacing: 1.7, step: 2.1, len: 0.17, width: 0.07, widthJit: 0.3, pressure: 0.42, pressureJit: 0.2, bow: 0.1, valueJit: 0.04, maxSeg: 0.2, skip: 0.3 }],
      line: null,
    },
    awning: colored('clay', 'rust', { plain: true }),
    awningCard: { solid: { color: 'card', shade: 0.6 }, fill: null, line: { color: 'rust', width: 0.06, pressure: 0.9, over: 0.02, overSd: 0.02, again: 0.1 } },
    chalkboard: colored('graphite', 'graphite', { plain: true }),
    pot: colored('brick', 'rust'),
    cobble: {
      solid: { color: 'stone', shade: 0, fill: 0.88, lit: 0.9, deep: 0.08, flat: 0 },
      fill: [{ kind: 'hatch', color: '#b8b0a2', angle: 'along', angleJit: 30, spacing: 0.55, width: 0.07, widthJit: 0.3, pressure: 0.45, pressureJit: 0.3, over: -0.02, overSd: 0.05, dash: 0.5, gap: 0.6, skip: 0.3, valueJit: 0.05 }],
      line: pencilSoft,
    },
  };
  registerStyles(extra);
}

// ------------------------------------------------------------------------------------------ people
// Built from the same turned shapes as the people of Seven by Seven: a big friendly head, a simple body, clothes
// as colour, an outline shell. Each is a body and two legs that swing when they walk.
const SKINS = ['skinA', 'skinA', 'skinB', 'skinB', 'skinC', 'skinD'];
const HAIRS = ['graphite', '#3b2a22', '#3b2a22', '#5a3a28', '#8a5a34', '#9a5230', '#d9b45f', 'ink'];
const TOPS = ['clay', 'mustard', 'sage', 'sky', 'fig', 'heather', 'oat', 'card', 'olive', 'ink', 'blush', 'bay', 'red', 'butter', 'jade'];
const BOTTOMS = ['ink', 'bay', 'ink', 'oat', 'olive', 'graphite', 'kraft', 'bay', 'card'];
const SHOES = ['card', 'card', 'clay', 'ink', 'mustard', 'graphite'];
const HEAD = 1.34, NECK_Y = 1.40, HIP_Y = 0.86;
const headXf = v => [v[0] * HEAD, NECK_Y + (v[1] - NECK_Y) * HEAD, v[2] * HEAD, v[3], v[4], v[5]];
let PERSON_MAT = null;
const personMat = () => PERSON_MAT || (PERSON_MAT = gouacheMaterial({ vertexColors: true, lit: 0.9, deep: 0.15, flat: 0, shade: 0, key: 'people-body', shell: { color: 'graphite', width: 0.014 } }));

function personGeometries(rng, over = {}) {
  const look = {
    skin: rng.pick(SKINS), hair: rng.pick(HAIRS), style: rng.pick(['short', 'bob', 'long', 'bun', 'short', 'curly', 'afro']),
    top: rng.pick(TOPS), bottom: rng.pick(BOTTOMS), shoes: rng.pick(SHOES), w: rng.range(0.93, 1.08), tee: rng.chance(0.4), hat: null, ...over,
  };
  if (look.bottom === look.top) look.bottom = 'ink';
  const skin = rgb(look.skin), hair = rgb(look.hair), top = rgb(look.top), bottom = rgb(look.bottom), shoes = rgb(look.shoes);
  const dark = rgb('graphite'), white = [1, 1, 1], blush = rgb('blush');
  const w = look.w;
  const b = new Builder(1);
  b.tube([
    { y: 0.76, rx: 0.085 * w, rz: 0.10 * w, b0: 0 }, { y: 0.86, rx: 0.115 * w, rz: 0.165 * w, b0: 0 }, { y: 0.93, rx: 0.108 * w, rz: 0.155 * w, b0: 0 },
    { y: 0.99, rx: 0.102 * w, rz: 0.148 * w, b0: 0 }, { y: 1.08, rx: 0.112 * w, rz: 0.165 * w, b0: 0 }, { y: 1.18, rx: 0.12 * w, rz: 0.18 * w, b0: 0 },
    { y: 1.29, rx: 0.108 * w, rz: 0.19 * w, b0: 0 }, { y: 1.35, rx: 0.07, rz: 0.09, b0: 0 },
  ], 12, y => (y < 0.86 ? bottom : top));
  b.tube([{ y: 1.33, rx: 0.052, rz: 0.052, b0: 0 }, { y: 1.44, rx: 0.05, rz: 0.05, b0: 0 }], 8, skin, { capTop: false, capBottom: false });
  const HY = 1.59, HRX = 0.182, HRY = 0.2, HRZ = 0.198;
  b.xf = headXf;
  b.ball(0, HY, 0, HRX, HRY, HRZ, 0, skin, { nLon: 12, nLat: 8 });
  b.outline = 0;
  for (const s of [1, -1]) {
    b.ball(0.166, 1.585, 0.082 * s, 0.016, 0.047, 0.031, 0, dark, { nLon: 8, nLat: 6 });
    b.ball(0.181, 1.606, 0.073 * s, 0.006, 0.013, 0.01, 0, white, { nLon: 6, nLat: 4 });
    b.ball(0.148, 1.532, 0.128 * s, 0.012, 0.02, 0.032, 0, blush, { nLon: 8, nLat: 4 });
  }
  b.outline = 1;
  const shell = (extra, front, side, back, col, opts = {}) => {
    const lim = ph => { const c = Math.cos(ph); const f = c > 0 ? front + (side - front) * (1 - c) ** 1.5 : side + (back - side) * (-c) ** 0.8; return f * DEG; };
    b.ball(0, HY, 0, HRX + extra, HRY + extra, HRZ + extra, 0, col, { nLon: 12, nLat: 7, limit: lim, ...opts });
  };
  if (look.hat) {
    // a gardener's sun hat in the visitor's own colour
    const hat = rgb(look.hat);
    shell(0.03, 40, 70, 90, hat);
    b.tube([{ y: 1.73, rx: 0.36, rz: 0.36, b0: 0 }, { y: 1.75, rx: 0.36, rz: 0.36, b0: 0 }], 14, hat);
  } else {
    const st = look.style;
    if (st === 'short') shell(0.016, 50, 88, 112, hair);
    else if (st === 'bob') shell(0.02, 52, 118, 128, hair, { bulge: th => 1 + 0.07 * Math.max(0, Math.sin(th * 0.9)) });
    else if (st === 'long') {
      shell(0.02, 50, 112, 122, hair);
      b.tube([{ y: 1.2, cx: -0.11, rx: 0.07, rz: 0.17, b0: 0 }, { y: 1.4, cx: -0.1, rx: 0.09, rz: 0.19, b0: 0 }, { y: 1.56, cx: -0.06, rx: 0.12, rz: 0.2, b0: 0 }], 10, hair, { capTop: false });
    } else if (st === 'bun') { shell(0.016, 52, 92, 112, hair); b.ball(-0.07, 1.83, 0, 0.075, 0.07, 0.075, 0, hair, { nLon: 10, nLat: 6 }); }
    else if (st === 'afro') shell(0.07, 58, 105, 118, hair, { bulge: (th, ph) => 1 + 0.035 * Math.sin(th * 7 + ph * 3) });
    else shell(0.035, 50, 110, 120, hair, { bulge: (th, ph) => 1 + 0.05 * Math.sin(th * 9) * Math.cos(ph * 5) });
  }
  b.xf = null;
  const sleeve = look.tee ? 1.13 : -1;
  for (const s of [1, -1]) {
    const z = 0.215 * s, zf = 0.224 * s;
    b.tube([
      { y: 0.76, cz: 0.228 * s, rx: 0.046, rz: 0.046, b0: 0 }, { y: 0.9, cz: zf, rx: 0.052, rz: 0.052, b0: 0 }, { y: 1.02, cz: zf, rx: 0.057, rz: 0.057, b0: 0 },
      { y: 1.2, cz: z, rx: 0.064 * w, rz: 0.064 * w, b0: 0 }, { y: 1.29, cz: z, rx: 0.066 * w, rz: 0.066 * w, b0: 0 }, { y: 1.33, cz: z * 0.97, rx: 0.044, rz: 0.044, b0: 0 },
    ], 8, y => (y > sleeve ? top : skin));
    b.ball(0, 0.695, 0.23 * s, 0.054, 0.07, 0.048, 0, skin, { nLon: 8, nLat: 6 });
  }
  const body = b.geometry();
  const l = new Builder(1);
  l.tube([
    { y: 0.09 - HIP_Y, rx: 0.06, rz: 0.06, b0: 0 }, { y: 0.30 - HIP_Y, rx: 0.068, rz: 0.068, b0: 0 }, { y: 0.52 - HIP_Y, rx: 0.078, rz: 0.078, b0: 0 },
    { y: 0.62 - HIP_Y, rx: 0.086 * w, rz: 0.086 * w, b0: 0 }, { y: 0.78 - HIP_Y, rx: 0.088 * w, rz: 0.088 * w, b0: 0 }, { y: 0.90 - HIP_Y, rx: 0.08 * w, rz: 0.08 * w, b0: 0 },
  ], 8, () => bottom);
  l.ball(0.055, 0.062 - HIP_Y, 0, 0.14, 0.064, 0.066, 0, shoes, { nLon: 10, nLat: 6, floor: -HIP_Y });
  const leg = l.geometry();
  return { body, leg, look };
}
function makePerson(rng, over) {
  const { body, leg } = personGeometries(rng, over);
  const mat = personMat();
  const g = new THREE.Group();
  const bm = new THREE.Mesh(body, mat);
  const lr = new THREE.Mesh(leg, mat), ll = new THREE.Mesh(leg, mat);
  lr.position.set(0, HIP_Y, 0.09); ll.position.set(0, HIP_Y, -0.09);
  g.add(bm, lr, ll);
  g.userData.parts = { body: bm, lr, ll };
  g.userData.geos = [body, leg];
  return g;
}
function walkPose(p, phase, amount = 1) {
  const { body, lr, ll } = p.userData.parts;
  const s = Math.sin(phase) * 0.5 * amount;
  lr.rotation.z = s; ll.rotation.z = -s;
  body.position.y = Math.abs(Math.cos(phase)) * 0.035 * amount;
  body.rotation.x = Math.sin(phase) * 0.035 * amount;
}


export { $, BIG_KINDS, BOTTOMS, CENTRES, CENTRE_HEX, CROPS, DAY, DEG, FLOWER_HEX, HAIRS, HEAD, HIP_Y, HOUR, KINDS, LEAF_GREEN, LEAF_LINE, MAGIC, MIN, NECK_Y, PERSON_MAT, PETALS, SHOES, SKINS, STEM_GREEN, TOPS, ball, box, boxC, clamp, cone, cyl, gable, hash2, headXf, makePerson, merge, narrowScreen, pale, personGeometries, personMat, plain, prismGeo, rngOf, slabShape, state, still, strokeMat, tf, touchOnly, walkPose };
