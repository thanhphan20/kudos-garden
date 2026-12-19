/* eslint-disable */
// @ts-nocheck
// The snow island's kit: snowmen, an igloo, sleds and skis, an ice-fishing pond, ice sculptures and snowy pines on
// its bare cells, and a giant ice crystal ringed with the team's lights in the middle of its square. See ./kits.
import { rgb } from "../palette";
import { ball, box, boxC, cone, cyl, gable, merge, slabShape } from "../kit";
import { colored } from "../styles";
import { boulder, tree } from "../scenery";
import type { Kit } from "./kits";

const FACE = Math.PI / 4;
const snow = colored("chalk", "bay", { plain: true, solid: { fill: 0.99, lit: 0.98, deep: 0.12 }, line: { width: 0.045, pressure: 0.58, over: 0, again: 0.08 } });
const drift = { ...snow, line: null };
const ice = colored("#d6ebf7", "#7397c0", { plain: true, solid: { fill: 0.9, lit: 1, deep: 0.2 } });
const deepIce = colored("#a9cfe9", "#5f7fa8", { plain: true });
const disc = (at, ru, rv, n = 20) => Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2; return at(Math.cos(t) * ru, Math.sin(t) * rv); });
// low mounds of snow, so the scene sits in a drift
const drifts = (S, at, list) => S.addStatic(merge(list.map(([u, v, r]) => { const [x, z] = at(u, v); return ball(r, { x, y: 0, z, sy: 0.18, ry: u }, 14, 6); })), drift);
const snowman = (S, x, z, s, scarf) => {
  S.addStatic(merge([ball(0.5 * s, { x, y: 0.42 * s, z, sy: 0.9 }, 12, 8), ball(0.36 * s, { x, y: 1.0 * s, z }, 12, 8), ball(0.26 * s, { x, y: 1.48 * s, z }, 10, 7)]), snow);
  S.addStatic(cyl(0.28 * s, 0.09 * s, { x, y: 1.22 * s, z }, 10, 0.27 * s), scarf);
  S.addStatic(cone(0.05 * s, 0.24 * s, { x: x + 0.17 * s, y: 1.48 * s, z: z + 0.17 * s, rx: Math.PI / 2, ry: FACE }, 6), "clay");
  S.addStatic(merge([-1, 1].map(d => ball(0.035 * s, { x: x + 0.17 * s + d * 0.07 * s, y: 1.56 * s, z: z + 0.17 * s - d * 0.07 * s }, 6, 4))), "tyre");
};
const glow = ({ x, z, scale = 1, lights }, [px, pz], y, d = 1.1) => lights.glows.push([x + (px - x) * scale, y * scale, z + (pz - z) * scale, d * scale, 1]);
const fur = colored("#8a6040", "#4a3020");
const water = colored("aqua", "bay", { plain: true });
const pencil = (S, pts, color = "graphite", w = 0.02, seed = 1) => S.stroke("pencil", pts, { width: w, color: rgb(color), pressure: 0.8, seed, taper: 0.3, order0: 0.4, order1: 0.7 });
// a reindeer at (x, z) facing `turn` (0 is picture right), its antlers drawn in pencil
const reindeer = (S, x, z, s, turn) => {
  const r = FACE + turn, fx = Math.cos(r), fz = -Math.sin(r), sx = Math.sin(r), sz = Math.cos(r);
  const legs = [];
  for (const [f, d] of [[0.35, 0.12], [0.35, -0.12], [-0.35, 0.12], [-0.35, -0.12]]) legs.push(cyl(0.04 * s, 0.62 * s, { x: x + (fx * f + sx * d) * s, z: z + (fz * f + sz * d) * s }, 5));
  S.addStatic(merge([...legs, ball(0.32 * s, { x, y: 0.8 * s, z, sx: 1.6, sy: 0.85, ry: r }, 10, 7), cyl(0.08 * s, 0.45 * s, { x: x + fx * 0.4 * s, y: 0.85 * s, z: z + fz * 0.4 * s, rz: -0.5, ry: r }, 6), ball(0.13 * s, { x: x + fx * 0.66 * s, y: 1.28 * s, z: z + fz * 0.66 * s, sx: 1.5, ry: r }, 8, 6)]), fur);
  S.addStatic(ball(0.05 * s, { x: x + fx * 0.86 * s, y: 1.26 * s, z: z + fz * 0.86 * s }, 6, 4), "red");
  S.addStatic(ball(0.14 * s, { x: x + fx * 0.42 * s, y: 0.85 * s, z: z + fz * 0.42 * s }, 7, 5), snow);
  const hx = x + fx * 0.6 * s, hz = z + fz * 0.6 * s, hy = 1.38 * s;
  for (const d of [-1, 1]) {
    const bx = hx + sx * d * 0.08 * s, bz = hz + sz * d * 0.08 * s, tx = bx + sx * d * 0.2 * s - fx * 0.1 * s, tz = bz + sz * d * 0.2 * s - fz * 0.1 * s;
    pencil(S, [bx, hy, bz, tx, hy + 0.35 * s, tz], "bark", 0.035, d + 2);
    pencil(S, [tx - (tx - bx) * 0.4, hy + 0.2 * s, tz - (tz - bz) * 0.4, tx + fx * 0.12 * s, hy + 0.35 * s, tz + fz * 0.12 * s], "bark", 0.03, d + 4);
  }
};
// a skater in a coloured coat with a bobble hat
const skater = (S, x, z, coat, hat, lean = 0) => {
  S.addStatic(merge([cyl(0.12, 0.5, { x, y: 0.1, z, rz: lean }, 8, 0.1), ball(0.11, { x: x - lean * 0.6, y: 0.72, z }, 8, 6)]), coat);
  S.addStatic(merge([ball(0.12, { x: x - lean * 0.6, y: 0.78, z, sy: 0.6 }, 8, 5), ball(0.05, { x: x - lean * 0.6, y: 0.88, z }, 6, 4)]), hat);
  S.addStatic(merge([-1, 1].map(d => cyl(0.03, 0.42, { x: x + d * 0.18, y: 0.38, z: z - d * 0.18, rz: d * 1.1, ry: FACE }, 5))), coat);
  S.addStatic(merge([-1, 1].map(d => cyl(0.03, 0.12, { x: x + d * 0.05, z: z - d * 0.05 }, 5))), "graphite");
};
// a log cabin with a snowy roof, a lit window and smoke from the chimney; front toward the camera
const cabin = (ctx, u, v, s = 1) => {
  const { S, at } = ctx, [x, z] = at(u, v);
  S.addStatic(box(1.6 * s, 1.1 * s, 1.3 * s, { x, z, ry: FACE }), "wood");
  for (let y = 0.2; y < 1.1; y += 0.22) { const [ax, az] = at(u - 0.8 * s, v + 0.66 * s), [bx, bz] = at(u + 0.8 * s, v + 0.66 * s); pencil(S, [ax, y * s, az, bx, y * s, bz], "bark", 0.025, y * 10); }
  S.addStatic(gable(0, 0, 1.6 * s, 1.3 * s, 1.1 * s, 0.75 * s, "x", 0.2 * s).rotateY(FACE).translate(x, 0, z), snow);
  { const [dx, dz] = at(u + 0.35 * s, v + 0.67 * s); S.addStatic(boxC(0.38 * s, 0.72 * s, 0.04, { x: dx, y: 0.36 * s, z: dz, ry: FACE }), "bark"); }
  const [wx, wz] = at(u - 0.35 * s, v + 0.67 * s);
  S.addStatic(boxC(0.36 * s, 0.32 * s, 0.04, { x: wx, y: 0.65 * s, z: wz, ry: FACE }), "butter"); glow(ctx, [wx, wz], 0.65 * s, 0.8);
  const [cx, cz] = at(u + 0.45 * s, v - 0.3 * s);
  S.addStatic(box(0.25 * s, 0.75 * s, 0.25 * s, { x: cx, y: 1.25 * s, z: cz, ry: FACE }), "stone");
  S.addStatic(merge([0, 1, 2].map(i => ball((0.14 + i * 0.05) * s, { x: cx + i * 0.08, y: (2.15 + i * 0.28) * s, z: cz - i * 0.05, sy: 0.75 }, 8, 5))), "mist");
};
// a pair of skis stood in the snow, leaning together
const skiPair = (S, x, z, col, s = 1) => {
  S.addStatic(merge([-1, 1].map(d => boxC(0.09 * s, 1.6 * s, 0.03, { x: x + d * 0.06 * s, y: 0.75 * s, z: z - d * 0.06 * s, ry: FACE, rz: -d * 0.07 }))), col);
};
const sleigh = (S, x, z, s, body) => {
  S.addStatic(merge([boxC(1.2 * s, 0.4 * s, 0.7 * s, { x, y: 0.45 * s, z, ry: FACE }), boxC(0.25 * s, 0.75 * s, 0.7 * s, { x: x - 0.5 * s * Math.SQRT1_2, y: 0.62 * s, z: z + 0.5 * s * Math.SQRT1_2, ry: FACE })]), body);
  const runners = [];
  for (const d of [-0.3, 0.3]) runners.push(boxC(1.5 * s, 0.05 * s, 0.05 * s, { x: x + d * s * Math.SQRT1_2, y: 0.12 * s, z: z + d * s * Math.SQRT1_2, ry: FACE }));
  S.addStatic(merge(runners), "mustard");
};

const scenes = {
  snowmen({ S, at, block, rng }) {
    drifts(S, at, [[0, 0, 2.3], [1.3, 1.1, 1.2]]);
    for (const [u, v, s, scarf] of [[-0.8, -0.3, 1.2, "red"], [0.5, -0.6, 1.0, "bay"], [0.2, 0.7, 0.6, "mustard"]]) { const [x, z] = at(u, v); snowman(S, x, z, s, scarf); block(u, v, 0.5 * s); }
    // a hat on the big one, a pile of snowballs by the little one
    const [hx, hz] = at(-0.8, -0.3);
    S.addStatic(merge([cyl(0.28, 0.05, { x: hx, y: 1.75, z: hz }, 10), cyl(0.18, 0.3, { x: hx, y: 1.78, z: hz }, 10)]), "ink");
    const balls = [];
    for (let i = 0; i < 6; i++) { const [x, z] = at(1.1 + (i % 3) * 0.22, 0.9 + (i > 2 ? 0.2 : 0)); balls.push(ball(0.12, { x, y: i > 4 ? 0.28 : 0.1, z }, 8, 6)); }
    S.addStatic(merge(balls), snow);
    for (const [u, v] of [[-1.8, 1.2], [1.9, -1.4]]) { const [x, z] = at(u, v); boulder(S, x, z, 0.28, rng); }
  },
  igloo(ctx) {
    const { S, at, block, rng } = ctx;
    drifts(S, at, [[0, 0, 2.6]]);
    const [ix, iz] = at(-0.2, -0.4);
    S.addStatic(ball(1.3, { x: ix, y: 0, z: iz, sy: 0.85 }, 16, 10), snow);
    // a tunnel out toward the camera, dark in its mouth
    const [tx, tz] = at(-0.2, 0.75);
    S.addStatic(ball(0.55, { x: tx, y: 0, z: tz, sx: 1, sz: 1.6, sy: 1.05, ry: FACE }, 12, 8), snow);
    const [dx, dz] = at(-0.2, 1.42);
    S.addStatic(ball(0.33, { x: dx, y: 0.05, z: dz, sz: 0.2, sy: 1.15, ry: FACE }, 10, 6), "shadow");
    // the courses of snow blocks
    for (const [y, r] of [[0.4, 1.24], [0.8, 1.08], [1.1, 0.78]]) {
      const pts = [];
      for (let i = 0; i <= 16; i++) { const a = -0.9 + i / 16 * 3.0; pts.push(ix + Math.cos(a + FACE) * r, y, iz + Math.sin(a + FACE) * r); }
      S.stroke("pencil", pts, { width: 0.02, color: rgb("#7397c0"), pressure: 0.6, seed: y * 10, taper: 0.4, order0: 0.4, order1: 0.7 });
    }
    block(-0.2, -0.4, 1.35); block(-0.2, 0.75, 0.55);
    // a lantern by the door and a stack of blocks still to lay
    const [lx, lz] = at(0.8, 1.3);
    S.addStatic(cyl(0.12, 0.3, { x: lx, z: lz }, 8), "butter"); S.addStatic(cone(0.15, 0.12, { x: lx, y: 0.3, z: lz }, 8), "graphite");
    glow(ctx, [lx, lz], 0.2, 0.9);
    const blocks = [];
    for (let i = 0; i < 5; i++) { const [x, z] = at(1.3 + (i % 3) * 0.5, -0.9 + (i > 2 ? 0 : 0) + (i % 3) * 0.1); blocks.push(boxC(0.45, 0.25, 0.3, { x, y: 0.125 + (i > 2 ? 0.25 : 0), z, ry: FACE + rng.f() * 0.2 })); }
    S.addStatic(merge(blocks), snow);
    block(1.8, -0.8, 0.7);
  },
  sled({ S, at, block, rng }) {
    drifts(S, at, [[0, 0, 2.4]]);
    // a red sled with a rope, its runners curling up at the front
    const [sx, sz] = at(-0.5, 0.3);
    S.addStatic(boxC(1.3, 0.08, 0.6, { x: sx, y: 0.32, z: sz, ry: FACE + 0.3 }), "red");
    const runners = [];
    for (const d of [-0.26, 0.26]) { const [x, z] = at(-0.5 + Math.sin(0.3) * d, 0.3 + Math.cos(0.3) * d); runners.push(boxC(1.4, 0.05, 0.05, { x, y: 0.1, z, ry: FACE + 0.3 })); for (const e of [-0.45, 0.45]) { const [px, pz] = at(-0.5 + e * Math.cos(0.3) + Math.sin(0.3) * d, 0.3 - e * Math.sin(0.3) + Math.cos(0.3) * d); runners.push(cyl(0.03, 0.22, { x: px, y: 0.1, z: pz }, 5)); } }
    S.addStatic(merge(runners), "graphite");
    block(-0.5, 0.3, 0.75);
    // skis and poles stood up in the snow
    const skis = [], poles = [];
    for (const [u, v, lean] of [[0.9, -0.9, 0.08], [1.15, -0.85, -0.06]]) { const [x, z] = at(u, v); skis.push(boxC(0.09, 1.7, 0.03, { x, y: 0.8, z, ry: FACE, rz: lean })); }
    for (const [u, v, lean] of [[1.5, -0.6, 0.15], [1.65, -0.5, -0.12]]) { const [x, z] = at(u, v); poles.push(cyl(0.02, 1.3, { x, z, rz: lean }, 5), cyl(0.09, 0.02, { x, y: 0.2, z }, 8)); }
    S.addStatic(merge(skis), "bay"); S.addStatic(merge(poles), "graphite");
    block(1.2, -0.75, 0.5);
    for (const [u, v] of [[-1.7, -1.2], [-1.5, -0.6]]) { const [x, z] = at(u, v); tree(S, "snowpine", x, z, 0.45, rng); block(u, v, 0.4); }
  },
  fishing({ S, at, block, rng }) {
    S.addStatic(slabShape(disc(at, 2.3, 1.8, 24), 0.005, 0.04), ice, { order: [0.1, 0.4] });
    for (let i = 0; i < 4; i++) { const a = rng.f() * 6.28, [x0, z0] = at(Math.cos(a) * 0.5, Math.sin(a) * 0.4), [x1, z1] = at(Math.cos(a) * 1.6, Math.sin(a) * 1.3); S.stroke("pencil", [x0, 0.05, z0, x1, 0.05, z1], { width: 0.02, color: rgb("#7397c0"), pressure: 0.5, seed: i, taper: 0.5, order0: 0.3, order1: 0.5 }); }
    // the hole, a stool, a rod bent over it and a bucket with the catch
    const [hx, hz] = at(0.2, 0);
    S.addStatic(cyl(0.3, 0.02, { x: hx, y: 0.04, z: hz }, 12), deepIce);
    S.addStatic(cyl(0.36, 0.06, { x: hx, y: 0.03, z: hz }, 12), snow);
    const [sx, sz] = at(-0.5, 0.3);
    S.addStatic(cyl(0.22, 0.06, { x: sx, y: 0.4, z: sz }, 10), "wood");
    S.addStatic(merge([0, 1, 2].map(i => cyl(0.025, 0.42, { x: sx + Math.cos(i * 2.1) * 0.13, z: sz + Math.sin(i * 2.1) * 0.13 }, 5))), "graphite");
    S.addStatic(cyl(0.02, 1.2, { x: sx, y: 0.45, z: sz, rz: -1.0, ry: FACE }, 5), "bark");
    S.stroke("pencil", [sx + 1.01 * Math.SQRT1_2, 1.1, sz - 1.01 * Math.SQRT1_2, hx, 0.05, hz], { width: 0.015, color: rgb("graphite"), pressure: 0.7, seed: 3, taper: 0, order0: 0.5, order1: 0.7 });
    const [bx, bz] = at(-0.2, 0.9);
    S.addStatic(cyl(0.2, 0.32, { x: bx, z: bz }, 10, 0.24), "bay");
    S.addStatic(ball(0.08, { x: bx, y: 0.36, z: bz, sx: 2.4, sy: 0.6 }, 8, 5), "mist");
    block(0, 0.3, 0.9);
    // a little skater out on the ice
    const [kx, kz] = at(-1.2, -0.7);
    S.addStatic(merge([cyl(0.12, 0.5, { x: kx, y: 0.1, z: kz }, 8, 0.1), ball(0.11, { x: kx, y: 0.72, z: kz }, 8, 6)]), "fig");
    S.addStatic(ball(0.12, { x: kx, y: 0.78, z: kz, sy: 0.6 }, 8, 5), "mustard");
    S.addStatic(merge([-1, 1].map(d => cyl(0.03, 0.42, { x: kx + d * 0.18, y: 0.38, z: kz - d * 0.18, rz: d * 1.1, ry: FACE }, 5))), "fig");
    S.addStatic(merge([-1, 1].map(d => cyl(0.03, 0.12, { x: kx + d * 0.05, z: kz - d * 0.05 }, 5))), "graphite");
    block(-1.2, -0.7, 0.3);
  },
  iceSculptures(ctx) {
    const { S, at, block, rng } = ctx;
    drifts(S, at, [[0, 0, 2.3]]);
    // a swan, a star on a plinth and a crystal spire, all in clear ice
    const [wx, wz] = at(-0.9, 0.2);
    S.addStatic(box(0.9, 0.4, 0.9, { x: wx, z: wz, ry: FACE }), snow);
    S.addStatic(merge([ball(0.38, { x: wx, y: 0.65, z: wz, sx: 1.5, sy: 0.7, ry: FACE }, 10, 7), cyl(0.07, 0.6, { x: wx + 0.25, y: 0.75, z: wz - 0.25, rz: -0.2, ry: FACE }, 6), ball(0.12, { x: wx + 0.3, y: 1.35, z: wz - 0.3, sx: 1.5, ry: FACE }, 8, 6)]), ice);
    S.addStatic(ball(0.38, { x: wx - 0.05, y: 0.8, z: wz + 0.05, sx: 1.3, sy: 0.35, sz: 0.4, rz: 0.4, ry: FACE }, 8, 5), ice);
    block(-0.9, 0.2, 0.65);
    const [px, pz] = at(0.9, -0.5);
    S.addStatic(box(0.6, 0.6, 0.6, { x: px, z: pz, ry: FACE }), snow);
    const shards = [];
    for (let i = 0; i < 3; i++) shards.push(boxC(0.8, 0.1, 0.1, { x: px, y: 1.05, z: pz, rz: i * Math.PI / 3, ry: FACE }));
    shards.push(ball(0.14, { x: px, y: 1.05, z: pz }, 8, 6));
    S.addStatic(merge(shards), ice);
    block(0.9, -0.5, 0.45);
    const [cx, cz] = at(0.3, 1.1);
    S.addStatic(merge([cyl(0.18, 1.3, { x: cx, z: cz }, 6), cone(0.18, 0.4, { x: cx, y: 1.3, z: cz }, 6), cyl(0.1, 0.8, { x: cx + 0.2, z: cz + 0.1, rz: -0.25 }, 6), cone(0.1, 0.25, { x: cx + 0.4, y: 0.78, z: cz + 0.1, rz: -0.25 }, 6)]), deepIce);
    block(0.3, 1.1, 0.35);
    glow(ctx, [cx, cz], 0.8, 1.0);
    for (const [u, v] of [[-1.9, -1.1], [1.9, 1.2]]) { const [x, z] = at(u, v); boulder(S, x, z, 0.3, rng); }
  },
  pines({ S, Tr, at, block, rng }) {
    drifts(S, at, [[0, 0, 2.5], [-1.2, 1.2, 1.3]]);
    for (const [u, v, s] of [[-0.9, -0.8, 0.7], [0.7, -0.4, 0.55], [-0.2, 0.6, 0.45], [1.4, 0.9, 0.38], [-1.5, 0.4, 0.4]]) { const [x, z] = at(u, v); tree(Tr, "snowpine", x, z, s, rng); block(u, v, 0.8 * s); }
    // somebody's mittens on a stump, and a row of little footprints out of the trees
    const [sx, sz] = at(1.3, -1.3);
    S.addStatic(cyl(0.25, 0.35, { x: sx, z: sz }, 10, 0.22), "bark"); S.addStatic(cyl(0.22, 0.1, { x: sx, y: 0.35, z: sz }, 10), snow);
    S.addStatic(merge([-1, 1].map(d => ball(0.08, { x: sx + d * 0.07, y: 0.5, z: sz - d * 0.07, sx: 0.7, sy: 0.5 }, 7, 5))), "red");
    block(1.3, -1.3, 0.3);
    const prints = [];
    for (let i = 0; i < 8; i++) { const [x, z] = at(0.2 + (i % 2) * 0.12 + i * 0.12, 1.1 + i * 0.22); prints.push(cyl(0.05, 0.02, { x, y: 0.02, z, sx: 1.6 }, 6)); }
    S.addStatic(merge(prints), deepIce);
  },
  skiHut(ctx) {
    const { S, Tr, at, block, rng } = ctx;
    drifts(S, at, [[0, 0, 2.5], [-1.4, -1.2, 1.2]]);
    // a little hut with a ski rack along its side, pairs of skis and poles stood in it
    cabin(ctx, -0.5, -0.8, 0.85); block(-0.5, -0.8, 1.0);
    const [rx, rz] = at(1.3, -0.2);
    S.addStatic(merge([...[-0.8, 0.8].map(d => { const [x, z] = at(1.3 + d, -0.2); return cyl(0.05, 1.2, { x, z }, 5); }), boxC(1.8, 0.07, 0.07, { x: rx, y: 1.15, z: rz, ry: FACE })]), "wood");
    ["red", "bay", "mustard", "jade"].forEach((c, i) => { const [x, z] = at(0.75 + i * 0.38, -0.05); skiPair(S, x, z, c, 0.85); });
    const poles = [];
    for (let i = 0; i < 4; i++) { const [x, z] = at(0.6 + i * 0.4, 0.15); poles.push(cyl(0.02, 1.2, { x, z, rz: 0.12 }, 4)); }
    S.addStatic(merge(poles), "graphite");
    block(1.3, -0.1, 0.6);
    for (const [u, v] of [[1.9, -1.6], [-1.9, 1.0]]) { const [x, z] = at(u, v); tree(Tr, "snowpine", x, z, 0.4, rng); block(u, v, 0.35); }
  },
  reindeerSleigh({ S, at, block, rng }) {
    drifts(S, at, [[0, 0, 2.5]]);
    // a red sleigh full of parcels, two reindeer harnessed in front of it
    const [sx, sz] = at(-0.9, 0.3); sleigh(S, sx, sz, 1, "red"); block(-0.9, 0.3, 0.8);
    const gifts = [];
    for (const [u, v, c, w] of [[-1.0, 0.25, "jade", 0.3], [-0.75, 0.4, "mustard", 0.25], [-0.85, 0.1, "bay", 0.22]]) { const [x, z] = at(u, v); gifts.push([box(w, w, w, { x, y: 0.65, z, ry: FACE + u }), c]); }
    for (const [g, c] of gifts) S.addStatic(g, c);
    for (const [u, v] of [[0.7, 0.05], [0.7, 0.6]]) { const [x, z] = at(u, v); reindeer(S, x, z, 0.9, 0); block(u, v, 0.45); }
    for (const v of [0.05, 0.6]) { const [ax, az] = at(-0.3, 0.3), [bx, bz] = at(0.55, v); pencil(S, [ax, 0.6, az, bx, 0.8, bz], "bark", 0.025, v * 10); }
    for (const [u, v] of [[-1.9, -1.2], [1.8, -1.4]]) { const [x, z] = at(u, v); boulder(S, x, z, 0.3, rng); block(u, v, 0.3); }
  },
  frozenFall(ctx) {
    const { S, at, block, rng } = ctx;
    // a rock face at the back, its waterfall frozen into a curtain of ice over a frozen pool, icicles all along
    S.addStatic(slabShape(disc((u, v) => at(u, 0.5 + v), 1.8, 1.2, 20), 0.005, 0.04), ice, { order: [0.1, 0.4] });
    const rocks = [];
    for (const [u, v, r, h] of [[-1.5, -1.3, 0.8, 1.6], [-0.4, -1.6, 0.9, 2.2], [0.8, -1.5, 0.8, 1.9], [1.8, -1.0, 0.6, 1.2]]) { const [x, z] = at(u, v); rocks.push(ball(r, { x, y: h * 0.45, z, sy: h / r * 0.6, ry: u }, 9, 6)); block(u, v, r); }
    S.addStatic(merge(rocks), "stone");
    drifts(S, at, [[-1.2, -1.6, 0.9], [1.2, -1.4, 0.8]]);
    const [fx, fz] = at(0.2, -0.8);
    S.addStatic(ball(0.6, { x: fx, y: 1.0, z: fz, sy: 1.8, sz: 0.5, ry: FACE }, 10, 8), deepIce);
    S.addStatic(ball(0.4, { x: fx, y: 0.9, z: fz, sx: 0.8, sy: 2.0, sz: 0.55, ry: FACE }, 8, 6), ice);
    const icicles = [];
    for (let i = 0; i < 12; i++) { const [x, z] = at(-1.6 + i * 0.3, -1.1 - Math.abs(i - 6) * 0.04); icicles.push(cone(0.05, 0.3 + rng.f() * 0.35, { x, y: 1.5 + rng.f() * 0.3, z, rx: Math.PI }, 5)); }
    S.addStatic(merge(icicles), ice);
    glow(ctx, [fx, fz], 0.6, 1.0);
    block(0.2, -0.8, 0.6);
  },
  snowFort({ S, at, block, rng }) {
    drifts(S, at, [[0, 0, 2.4]]);
    // a crescent wall of snow blocks with a flag, and pyramids of snowballs ready behind it
    const blocks = [];
    for (let row = 0; row < 3; row++) for (let i = 0; i < 9 - row; i++) {
      const a = -1.2 + (i + row * 0.5) / 8 * 2.4, [x, z] = at(Math.sin(a) * 1.5, -0.2 + Math.cos(a) * 1.0);
      blocks.push(boxC(0.42, 0.26, 0.3, { x, y: 0.13 + row * 0.26, z, ry: FACE - a * 0.6 }));
      if (row === 0) block(Math.sin(a) * 1.5, -0.2 + Math.cos(a) * 1.0, 0.3);
    }
    S.addStatic(merge(blocks), snow);
    const [px, pz] = at(0, 0.85);
    S.addStatic(cyl(0.025, 1.5, { x: px, y: 0.6, z: pz }, 5), "wood");
    S.addStatic(boxC(0.45, 0.28, 0.03, { x: px + 0.16, y: 1.9, z: pz - 0.16, ry: FACE }), "red");
    const balls = [];
    for (const [u0, v0] of [[-0.6, -0.4], [0.6, -0.5]]) for (let i = 0; i < 6; i++) { const lvl = i < 3 ? 0 : i < 5 ? 1 : 2, k = i < 3 ? i : i < 5 ? i - 3 : 0, [x, z] = at(u0 + (k - (lvl ? 0.5 : 1) + (lvl === 2 ? 0.5 : 0)) * 0.22, v0); balls.push(ball(0.12, { x, y: 0.12 + lvl * 0.2, z }, 8, 6)); }
    S.addStatic(merge(balls), snow);
    block(0, -0.45, 0.8);
    const [sx, sz] = at(-1.5, -1.3); S.addStatic(merge([cyl(0.025, 0.9, { x: sx, z: sz, rz: 0.3 }, 4), boxC(0.25, 0.3, 0.03, { x: sx + 0.1, y: 0.15, z: sz, ry: FACE })]), "graphite");
    for (const [u, v] of [[1.9, -1.3], [-1.9, 1.2]]) { const [x, z] = at(u, v); boulder(S, x, z, 0.28, rng); }
  },
  hotSpring(ctx) {
    const { S, Tr, at, block, rng } = ctx;
    drifts(S, at, [[0, 0, 2.5]]);
    // a steaming pool ringed with dark rocks, a snow monkey soaking in it and a wooden bucket on the side
    const warm = colored("#9fd8d2", "bay", { plain: true });
    S.addStatic(slabShape(disc((u, v) => at(u - 0.2, v), 1.4, 1.1, 20), 0.02, 0.06), warm, { order: [0.1, 0.4] });
    const ring = [];
    for (let i = 0; i < 16; i++) { const t = i / 16 * Math.PI * 2, [x, z] = at(-0.2 + Math.cos(t) * 1.6, Math.sin(t) * 1.3); ring.push(ball(0.22 + rng.f() * 0.1, { x, y: 0.08, z, sy: 0.65, ry: i }, 8, 5)); }
    S.addStatic(merge(ring), "stone");
    const caps = [];
    for (let i = 0; i < 16; i += 2) { const t = i / 16 * Math.PI * 2, [x, z] = at(-0.2 + Math.cos(t) * 1.6, Math.sin(t) * 1.3); caps.push(ball(0.18, { x, y: 0.22, z, sy: 0.35 }, 8, 5)); }
    S.addStatic(merge(caps), snow);
    const [mx, mz] = at(-0.4, -0.2);
    S.addStatic(ball(0.2, { x: mx, y: 0.12, z: mz, sy: 0.8 }, 8, 6), fur);
    S.addStatic(ball(0.14, { x: mx, y: 0.38, z: mz }, 8, 6), fur);
    S.addStatic(ball(0.09, { x: mx + 0.07, y: 0.37, z: mz + 0.07, sz: 0.6, ry: FACE }, 7, 5), "blush");
    S.addStatic(merge([0, 1, 2, 3].map(i => ball(0.25 + i * 0.06, { x: mx + 0.5 - i * 0.2, y: 0.5 + i * 0.35, z: mz + 0.2 * Math.sin(i), sy: 0.6 }, 8, 5))), "mist");
    block(-0.2, 0, 1.5);
    const [bx, bz] = at(1.7, 0.6); S.addStatic(cyl(0.2, 0.3, { x: bx, z: bz }, 10, 0.24), "wood"); block(1.7, 0.6, 0.25);
    const [lx, lz] = at(1.6, -1.0);
    S.addStatic(merge([cyl(0.05, 1.0, { x: lx, z: lz }, 5), cone(0.2, 0.15, { x: lx, y: 1.25, z: lz }, 4)]), "graphite");
    S.addStatic(boxC(0.18, 0.22, 0.18, { x: lx, y: 1.12, z: lz, ry: FACE }), "butter"); glow(ctx, [lx, lz], 1.1, 0.9); block(1.6, -1.0, 0.15);
    { const [x, z] = at(-1.9, -1.4); tree(Tr, "snowpine", x, z, 0.4, rng); block(-1.9, -1.4, 0.35); }
  },
};

// ------------------------------------------------------------------------------ props for the cells' free corners
const props = [
  ({ S, at, block }) => {
    const balls = [];
    for (let i = 0; i < 6; i++) { const lvl = i < 3 ? 0 : i < 5 ? 1 : 2, k = i < 3 ? i - 1 : i < 5 ? i - 3.5 : 0, [x, z] = at(k * 0.24, 0); balls.push(ball(0.13, { x, y: 0.12 + lvl * 0.21, z }, 8, 6)); }
    S.addStatic(merge(balls), snow); drifts(S, at, [[0, 0, 0.7]]); block(0, 0, 0.4);
  },
  ({ S, Tr, x, z, at, block, rng }) => { drifts(S, at, [[0, 0, 0.6]]); tree(Tr, "snowpine", x, z, 0.3, rng); block(0, 0, 0.3); },
  ({ S, at, block }) => {
    const [x, z] = at(0, 0);
    S.addStatic(boxC(1.0, 0.07, 0.45, { x, y: 0.26, z, ry: FACE + 0.3 }), "red");
    S.addStatic(merge([-0.18, 0.18].map(d => boxC(1.1, 0.04, 0.04, { x: x + d * Math.sin(FACE + 0.3), y: 0.08, z: z + d * Math.cos(FACE + 0.3), ry: FACE + 0.3 }))), "graphite");
    block(0, 0, 0.55);
  },
  (ctx) => {
    const { S, x, z, block } = ctx;
    S.addStatic(cyl(0.04, 1.3, { x, z }, 5), "graphite");
    S.addStatic(boxC(0.2, 0.24, 0.2, { x, y: 1.42, z, ry: FACE }), "butter");
    S.addStatic(merge([cone(0.2, 0.14, { x, y: 1.54, z }, 4), cyl(0.13, 0.06, { x, y: 1.66, z }, 8)]), snow);
    glow(ctx, [x, z], 1.4, 0.8); block(0, 0, 0.12);
  },
  ({ S, x, z, block }) => {
    S.addStatic(box(0.6, 0.45, 0.5, { x, z, ry: FACE + 0.2 }), "wood");
    S.addStatic(ball(0.42, { x, y: 0.42, z, sy: 0.3 }, 10, 5), snow);
    S.addStatic(ball(0.5, { x: x + 0.2, y: 0, z: z + 0.2, sy: 0.4 }, 10, 5), drift);
    block(0, 0, 0.4);
  },
  ({ S, x, z, block, rng }) => {
    const shards = [];
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + rng.f(), d = 0.1 + rng.f() * 0.25; shards.push(cone(0.07 + rng.f() * 0.06, 0.4 + rng.f() * 0.5, { x: x + Math.cos(a) * d, z: z + Math.sin(a) * d, rx: Math.sin(a) * 0.35, rz: -Math.cos(a) * 0.35 }, 5)); }
    S.addStatic(merge(shards.slice(0, 3)), ice); S.addStatic(merge(shards.slice(3)), deepIce);
    block(0, 0, 0.35);
  },
  ({ S, x, z, block }) => { snowman(S, x, z, 0.45, "red"); block(0, 0, 0.25); },
  ({ S, at, block }) => {
    const [x, z] = at(-0.15, 0), [px, pz] = at(0.3, 0.1);
    skiPair(S, x, z, "bay", 0.8);
    S.addStatic(merge([cyl(0.02, 1.0, { x: px, z: pz, rz: 0.1 }, 4), cyl(0.02, 1.0, { x: px + 0.1, z: pz, rz: -0.1 }, 4)]), "graphite");
    drifts(S, at, [[0, 0, 0.6]]); block(0, 0, 0.35);
  },
];

// ------------------------------------------------------------------------------ whole countryside lots
const features = {
  frozenLake({ S, Tr, at, block, rng, room }) {
    const k = ((room ?? 5) - 0.3) / 4.6;
    // a frozen lake with skaters on it, snow banks round it, a bench and pines on the far shore
    S.addStatic(slabShape(disc((u, v) => at(u * k, v * k), 3.4, 2.6, 28), 0.005, 0.04), ice, { order: [0.1, 0.4] });
    for (let i = 0; i < 7; i++) { const a = rng.f() * 6.28, [x0, z0] = at(Math.cos(a) * 0.6 * k, Math.sin(a) * 0.5 * k), [x1, z1] = at(Math.cos(a + 0.3) * 2.6 * k, Math.sin(a + 0.3) * 2.0 * k); pencil(S, [x0, 0.05, z0, x1, 0.05, z1], "#7397c0", 0.02, i); }
    const banks = [];
    for (let i = 0; i < 12; i++) { const t = i / 12 * Math.PI * 2, [x, z] = at(Math.cos(t) * 3.8 * k, Math.sin(t) * 3.0 * k); banks.push(ball(0.7, { x, y: 0, z, sy: 0.35, ry: t }, 10, 5)); }
    S.addStatic(merge(banks), drift);
    for (const [u, v, coat, hat, lean] of [[-1.0, 0.4, "fig", "mustard", 0.15], [0.6, -0.5, "bay", "red", -0.1], [1.3, 0.9, "red", "card", 0.05]]) { const [x, z] = at(u * k, v * k); skater(S, x, z, coat, hat, lean); block(u * k, v * k, 0.3); }
    const [bx, bz] = at(0, 3.4 * k); S.addStatic(merge([box(1.4, 0.08, 0.4, { x: bx, y: 0.42, z: bz, ry: FACE }), ...[-0.6, 0.6].map(d => { const [x, z] = at(d, 3.4 * k); return box(0.08, 0.42, 0.35, { x, z, ry: FACE }); })]), "wood"); block(0, 3.4 * k, 0.75);
    for (const [u, v, s] of [[-2.6, -3.0, 0.55], [-0.8, -3.9, 0.5], [1.4, -3.6, 0.6], [3.4, -1.8, 0.45]]) { const [x, z] = at(u * k, v * k); tree(Tr, "snowpine", x, z, s, rng); block(u * k, v * k, 0.8 * s); }
  },
  skiSlope(ctx) {
    const { S, Tr, at, block, rng } = ctx, k = ((ctx.room ?? 5) - 0.3) / 4.6;
    // a long snowy slope at the back, a lift pylon with its cable and a chair, slalom flags down to the front
    const [mx, mz] = at(0, -1.2 * k);
    S.addStatic(ball(3.2 * k, { x: mx, y: 0, z: mz, sx: 1.1, sy: 0.5, ry: FACE }, 16, 8), snow);
    block(0, -1.2 * k, 3.0 * k);
    const [px, pz] = at(-1.6 * k, -1.8 * k), base = 1.2;
    S.addStatic(merge([cyl(0.12, 2.6, { x: px, y: base, z: pz }, 6), boxC(1.0, 0.1, 0.1, { x: px, y: base + 2.6, z: pz, ry: -FACE })]), "graphite");
    const [ex, ez] = at(-1.6 * k, 3.8 * k), [tx, tz] = at(-1.6 * k, -4.0 * k);
    pencil(S, [ex, 1.4, ez, px, base + 2.55, pz, tx, base + 2.0, tz], "graphite", 0.025, 3);
    const [cx, cz] = at(-1.6 * k, 0.9 * k), cy = base + 1.6;
    pencil(S, [cx, cy + 0.6, cz, cx, cy, cz], "graphite", 0.025, 5);
    S.addStatic(merge([boxC(0.5, 0.06, 0.35, { x: cx, y: cy, z: cz, ry: FACE }), boxC(0.5, 0.35, 0.05, { x: cx - 0.12, y: cy + 0.17, z: cz - 0.12, ry: FACE })]), "red");
    const flags = [];
    for (let i = 0; i < 5; i++) {
      const v = (1.8 - i * 0.9) * k, u = (0.6 + (i % 2 ? 0.8 : 0)) * k, [x, z] = at(u, v), y = 1.6 * Math.max(0, 1 - ((v + 1.2 * k) / (3.2 * k)) ** 2) ** 0.5 * 0.85;
      flags.push([cyl(0.02, 0.8, { x, y, z }, 4), boxC(0.25, 0.18, 0.02, { x: x + 0.08, y: y + 0.7, z: z - 0.08, ry: FACE }), i % 2 ? "bay" : "red"]);
    }
    for (const [pole, flag, c] of flags) { S.addStatic(pole, "graphite"); S.addStatic(flag, c); }
    const [sx, sz] = at(1.2 * k, 2.6 * k); skater(S, sx, sz, "jade", "red", 0.25); skiPair(S, sx + 0.4, sz + 0.1, "mustard", 0.7);
    for (const [u, v, s] of [[3.0, -2.0, 0.5], [3.3, 1.0, 0.45], [-3.4, 1.8, 0.45]]) { const [x, z] = at(u * k, v * k); tree(Tr, "snowpine", x, z, s, rng); block(u * k, v * k, 0.8 * s); }
  },
  pineCabin(ctx) {
    const { S, Tr, at, block, rng } = ctx, k = ((ctx.room ?? 5) - 0.3) / 4.6;
    // a log cabin in a clearing of snowy pines, a woodpile by the door, a path trodden to it
    drifts(S, at, [[0, 0, 3.8 * k], [-2.4 * k, 2.2 * k, 1.4]]);
    cabin(ctx, 0, -0.6 * k, 1.3); block(0, -0.6 * k, 1.4);
    const [wx, wz] = at(1.5, 0.1 * k);
    const logs = [];
    for (let i = 0; i < 6; i++) { const lvl = i < 3 ? 0 : i < 5 ? 1 : 2; logs.push(cyl(0.11, 0.9, { x: wx + (i % 3 - 1) * 0.16 * Math.SQRT1_2 * (lvl ? 1 : 1.2), y: 0.11 + lvl * 0.2, z: wz + (i % 3 - 1) * 0.16 * Math.SQRT1_2, rx: Math.PI / 2, ry: FACE }, 8)); }
    S.addStatic(merge(logs), "wood"); block(1.5, 0.1 * k, 0.5);
    const prints = [];
    for (let i = 0; i < 10; i++) { const [x, z] = at(0.4 + (i % 2) * 0.15, 0.4 * k + i * 0.38 * k); prints.push(cyl(0.05, 0.02, { x, y: 0.03, z, sx: 1.6 }, 6)); }
    S.addStatic(merge(prints), deepIce);
    for (const [u, v, s] of [[-2.6, -2.6, 0.7], [-3.2, -0.2, 0.55], [2.6, -2.8, 0.65], [3.2, -0.6, 0.5], [-2.2, 2.4, 0.5], [2.8, 2.2, 0.55], [0.2, -3.8, 0.5]]) { const [x, z] = at(u * k, v * k); tree(Tr, "snowpine", x, z, s, rng); block(u * k, v * k, 0.8 * s); }
  },
  iceCave(ctx) {
    const { S, at, block, rng } = ctx, k = ((ctx.room ?? 5) - 0.3) / 4.6;
    // a great mound of snow and blue ice with a cave mouth toward us, icicles over it, a glow inside, crystals round
    const [mx, mz] = at(0, -0.8 * k);
    S.addStatic(ball(2.8 * k, { x: mx, y: 0, z: mz, sy: 0.7, ry: FACE }, 16, 9), snow);
    S.addStatic(ball(1.6 * k, { x: mx - 0.6, y: 0.4, z: mz - 0.2, sy: 0.9 }, 12, 8), deepIce);
    const [dx, dz] = at(0, 1.95 * k);
    S.addStatic(ball(0.9, { x: dx, y: 0, z: dz, sy: 1.25, sz: 0.25, ry: FACE }, 12, 8), "shadow");
    const icicles = [];
    for (let i = 0; i < 9; i++) { const a = -1.2 + i * 0.3, [x, z] = at(Math.sin(a) * 1.0, 2.0 * k + (1 - Math.cos(a)) * -0.3); icicles.push(cone(0.06, 0.25 + rng.f() * 0.3, { x, y: Math.cos(a) * 1.05 + 0.05, z, rx: Math.PI }, 5)); }
    S.addStatic(merge(icicles), ice);
    glow(ctx, [dx, dz], 0.6, 1.4);
    block(0, -0.8 * k, 2.8 * k);
    const shards = [];
    for (const [u, v] of [[-3.0, 1.8], [2.8, 2.0], [3.4, -1.0], [-3.3, -1.4], [1.6, 3.4]]) for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + u, [x, z] = at(u * k + Math.cos(a) * 0.2, v * k + Math.sin(a) * 0.2);
      shards.push(cone(0.1 + rng.f() * 0.08, 0.6 + rng.f() * 0.6, { x, z, rx: Math.sin(a) * 0.3, rz: -Math.cos(a) * 0.3 }, 5));
      if (!i) block(u * k, v * k, 0.4);
    }
    S.addStatic(merge(shards), ice);
  },
};

// A giant ice crystal: a spire of hexagonal ice shards on a snow mound, a star at the top, and a ring of lights in
// the team's colour round its foot, more as the thanks come in.
function centre(T, { colour, thanks, g, rng }) {
  const glows = T.glows;
  T.addStatic(ball(2.3, { y: 0, sy: 0.25 }, 18, 8), drift);
  const shard = (x, z, r, h, lean, turn) => [cyl(r, h, { x, z, rz: lean, ry: turn }, 6), cone(r, r * 2.2, { x: x - Math.sin(lean) * h * Math.cos(turn), y: Math.cos(lean) * h, z: z + Math.sin(lean) * h * Math.sin(turn), rz: lean, ry: turn }, 6)];
  T.addStatic(merge(shard(0, 0, 0.6 * g, 6.0 * g, 0, 0)), ice);
  const small = [];
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + rng.f() * 0.3, h = (2.0 + rng.f() * 2.0) * g; small.push(...shard(Math.cos(a) * 0.7, Math.sin(a) * 0.7, (0.28 + rng.f() * 0.12) * g, h, -0.35 - rng.f() * 0.2, -a)); }
  T.addStatic(merge(small), deepIce);
  // a six-pointed snowflake star on top, flat to the camera
  const top = 6.0 * g + 1.6 * g, star = [];
  for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; star.push(boxC(1.6 * g, 0.12, 0.12, { y: top, rz: a, ry: FACE })); }
  star.push(ball(0.22 * g, { y: top }, 8, 6));
  T.addStatic(merge(star), "card");
  glows.push([0, top, 0, 2.2], [0, 2.5 * g, 0, 2.6]);
  // lights in the team's colour on little ice posts round the mound
  const lamp = { solid: { color: colour, shade: 0, fill: 0.96, lit: 0.95, deep: 0.1, flat: 0 }, fill: null, line: { color: "graphite", width: 0.05, pressure: 0.9, over: 0, overSd: 0.01, again: 0 } };
  const n = Math.min(24, 6 + Math.floor(thanks / 3)), posts = [], bulbs = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, x = Math.cos(a) * 2.6, z = Math.sin(a) * 2.6;
    posts.push(cyl(0.08, 0.55, { x, z }, 6));
    bulbs.push(ball(0.14, { x, y: 0.65, z }, 8, 6));
    glows.push([x, 0.65, z, 0.8]);
  }
  T.addStatic(merge(posts), ice);
  T.addStatic(merge(bulbs), lamp);
  // and the team's colour on a ribbon wound up the big crystal
  const pts = [];
  for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * Math.PI * 6; pts.push(Math.cos(a) * 0.68 * g * (1 - t * 0.2), 0.4 + t * 5.0 * g, Math.sin(a) * 0.68 * g * (1 - t * 0.2)); }
  T.stroke("crayon", pts, { width: 0.12, color: rgb(colour), pressure: 1, seed: 7, taper: 0.2, order0: 0.6, order1: 0.95 });
}

export const SNOW_KIT: Kit = { scenes, centre, dressing: false, props, features };
