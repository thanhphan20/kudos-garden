/* eslint-disable */
// @ts-nocheck
// The snow island's kit: snowmen, an igloo, sleds and skis, an ice-fishing pond, ice sculptures and snowy pines on
// its bare cells, and a giant ice crystal ringed with the team's lights in the middle of its square. See ./kits.
import { rgb } from "../palette";
import { ball, box, boxC, cone, cyl, merge, slabShape } from "../kit";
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
const glow = ({ x, z, scale, lights }, [px, pz], y, d = 1.1) => lights.glows.push([x + (px - x) * scale, y * scale, z + (pz - z) * scale, d * scale, 1]);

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

export const SNOW_KIT: Kit = { scenes, centre, dressing: false };
