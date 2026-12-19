/* eslint-disable */
// @ts-nocheck
// The tropical island's kit: a tiki bar with torches, surfboards under a beach umbrella, a sandcastle, a fruit stall
// and a palm cove on its bare cells, and a little volcano fountain garlanded in the team's colour in the middle of
// its square. See ./kits.
import { rgb } from "../palette";
import { ball, box, boxC, cone, cyl, merge, slabShape } from "../kit";
import { colored, STYLES } from "../styles";
import { boulder, mixHex, tree, wildflower } from "../scenery";
import type { Kit } from "./kits";

const FACE = Math.PI / 4;
const sand = { ...STYLES.sand, solid: { ...STYLES.sand.solid, color: "#ebd18a", fill: 1 }, line: null };
const water = colored("aqua", "bay", { plain: true });
const lava = colored("#ff8a3d", "rust", { plain: true, solid: { fill: 1, lit: 1, deep: 0.05 } });
const rock = colored("#8a6f62", "#4a3a33");
const thatch = "butter";
const cloth = colored("#4fb3bf", "ink");
const HIBISCUS = ["#ee3a2b", "#ff9e1c", "#f79cb3", "#ffd640"];
const disc = (at, ru, rv, n = 20) => Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2; return at(Math.cos(t) * ru, Math.sin(t) * rv); });
const beach = (S, at, ru, rv) => S.addStatic(slabShape(disc(at, ru, rv), 0.005, 0.03), sand, { order: [0.1, 0.4] });
const hibiscus = (P, at, n, from, to, rng) => {
  for (let k = 0; k < n; k++) { const t = rng.f() * Math.PI * 2, d = from + rng.f() * (to - from), hex = rng.pick(HIBISCUS); for (let j = 0; j < 3; j++) { const [x, z] = at(Math.cos(t) * d + (rng.f() - 0.5) * 0.4, Math.sin(t) * d + (rng.f() - 0.5) * 0.4); wildflower(P, x, z, 0.35 + rng.f() * 0.3, hex, rng); } }
};
// a bamboo torch with its flame, lit after dark
const torch = (ctx, u, v, h = 1.5) => {
  const { S, at, x, z, scale, lights } = ctx, [px, pz] = at(u, v);
  S.addStatic(cyl(0.05, h, { x: px, z: pz }, 6), "kraft");
  S.addStatic(cyl(0.1, 0.18, { x: px, y: h, z: pz }, 8, 0.13), "bark");
  S.addStatic(cone(0.09, 0.28, { x: px, y: h + 0.18, z: pz }, 7), lava);
  lights.glows.push([x + (px - x) * scale, (h + 0.3) * scale, z + (pz - z) * scale, 1.1 * scale, 1]);
};

const scenes = {
  tikiBar(ctx) {
    const { S, P, at, block, rng } = ctx;
    beach(S, at, 2.5, 2.1);
    // a bamboo counter under a thatched roof on four poles
    const [bx, bz] = at(-0.3, -0.5);
    S.addStatic(merge([[-1, -0.8], [1, -0.8], [-1, 0.8], [1, 0.8]].map(([u, v]) => { const [x, z] = at(-0.3 + u, -0.5 + v); return cyl(0.07, 1.9, { x, z }, 6); })), "kraft");
    S.addStatic(cone(1.9, 0.9, { x: bx, y: 1.85, z: bz, ry: 0 }, 4), thatch);
    const [cx, cz] = at(-0.3, 0.15);
    S.addStatic(boxC(1.9, 0.9, 0.35, { x: cx, y: 0.45, z: cz, ry: FACE }), "kraft");
    S.addStatic(boxC(2.1, 0.08, 0.55, { x: cx, y: 0.94, z: cz, ry: FACE }), "wood");
    // coconut cups on the counter, a stool or two
    const cups = [];
    for (const d of [-0.5, 0.1, 0.6]) { const [x, z] = at(-0.3 + d, 0.15); cups.push(ball(0.1, { x, y: 1.04, z }, 7, 5)); }
    S.addStatic(merge(cups), "bark");
    const stools = [];
    for (const d of [-0.6, 0.4]) { const [x, z] = at(-0.3 + d, 0.8); stools.push(cyl(0.05, 0.55, { x, z }, 5), cyl(0.2, 0.06, { x, y: 0.55, z }, 9)); }
    S.addStatic(merge(stools), "wood");
    block(-0.3, -0.4, 1.3); block(-0.3, 0.8, 0.6);
    torch(ctx, 1.4, -1.0); torch(ctx, 1.5, 0.9); block(1.45, 0, 0.3);
    hibiscus(P, at, 4, 2.0, 2.5, rng);
  },
  surfboards({ S, P, at, block, rng }) {
    beach(S, at, 2.4, 2.0);
    // three boards stuck upright in the sand, each its own colour with a stripe
    const boards = [["bay", "card"], ["clay", "butter"], ["jade", "card"]];
    boards.forEach(([body, stripe], i) => {
      const [x, z] = at(-1.0 + i * 0.55, -0.6 - Math.abs(i - 1) * 0.1);
      S.addStatic(ball(0.3, { x, y: 0.95, z, sy: 3.4, sz: 0.12, rz: (i - 1) * 0.1, ry: FACE }, 12, 8), body);
      S.addStatic(boxC(0.06, 1.8, 0.07, { x, y: 0.95, z, rz: (i - 1) * 0.1, ry: FACE }), stripe);
    });
    block(-0.45, -0.6, 1.0);
    // a striped umbrella and a towel
    const [ux, uz] = at(0.9, 0.4);
    S.addStatic(cyl(0.04, 2.0, { x: ux, z: uz, rz: 0.1 }, 6), "card");
    S.addStatic(cone(1.1, 0.45, { x: ux + 0.2, y: 1.8, z: uz }, 8), "red");
    S.addStatic(ball(0.07, { x: ux + 0.2, y: 2.27, z: uz }, 6, 4), "card");
    block(0.9, 0.4, 0.3);
    const [tx, tz] = at(0.5, 1.2);
    S.addStatic(boxC(1.3, 0.03, 0.7, { x: tx, y: 0.04, z: tz, ry: FACE + 0.2 }), cloth);
    // shells in the sand
    const shells = [];
    for (let i = 0; i < 6; i++) { const [x, z] = at(-1.8 + rng.f() * 3.4, 0.9 + rng.f() * 0.9); shells.push(ball(0.07, { x, y: 0.03, z, sy: 0.5, ry: i }, 6, 4)); }
    S.addStatic(merge(shells), "blush");
    hibiscus(P, at, 3, 2.1, 2.6, rng);
  },
  sandcastle({ S, P, at, block, rng }) {
    beach(S, at, 2.5, 2.2);
    const [cx, cz] = at(-0.2, -0.3);
    S.addStatic(box(1.4, 0.45, 1.4, { x: cx, z: cz, ry: FACE }), sand);
    const towers = [], tops = [];
    for (const [u, v, h] of [[-0.75, -0.75, 0.9], [0.55, -0.75, 0.8], [-0.75, 0.55, 0.8], [0.55, 0.55, 0.7], [-0.1, -0.1, 1.3]]) {
      const [x, z] = at(-0.2 + u * 0.75, -0.3 + v * 0.75);
      towers.push(cyl(0.24, h, { x, z }, 10, 0.2));
      tops.push(cone(0.26, 0.35, { x, y: h, z }, 10));
    }
    S.addStatic(merge(towers), sand); S.addStatic(merge(tops), "kraft");
    const [fx, fz] = at(-0.3, -0.4);
    S.addStatic(cyl(0.015, 0.5, { x: fx, y: 1.6, z: fz }, 4), "graphite");
    S.addStatic(boxC(0.25, 0.15, 0.02, { x: fx + 0.09, y: 2.0, z: fz - 0.09, ry: FACE }), "red");
    // a moat ring and a bucket and spade
    const moat = [];
    for (let i = 0; i <= 28; i++) { const a = i / 28 * Math.PI * 2, [x, z] = at(-0.2 + Math.cos(a) * 1.35, -0.3 + Math.sin(a) * 1.35); moat.push(x, 0.04, z); }
    S.stroke("crayon", moat, { width: 0.18, color: rgb("#7fb6dc"), pressure: 1, seed: 5, taper: 0.1, order0: 0.3, order1: 0.6 });
    block(-0.2, -0.3, 1.3);
    const [bx, bz] = at(1.4, 0.9);
    S.addStatic(cyl(0.2, 0.32, { x: bx, z: bz }, 10, 0.25), "red");
    S.addStatic(merge([cyl(0.02, 0.6, { x: bx + 0.35, y: 0.1, z: bz, rz: 0.5 }, 5), boxC(0.14, 0.2, 0.03, { x: bx + 0.25, y: 0.1, z: bz, rz: 0.5, ry: FACE })]), "mustard");
    block(1.4, 0.9, 0.35);
    hibiscus(P, at, 3, 2.1, 2.6, rng);
  },
  fruitStall({ S, P, at, block, rng }) {
    beach(S, at, 2.4, 2.1);
    // a striped awning on poles over a table of fruit
    const [sx, sz] = at(0, -0.4);
    S.addStatic(merge([[-1.1, -0.5], [1.1, -0.5], [-1.1, 0.5], [1.1, 0.5]].map(([u, v]) => { const [x, z] = at(u, -0.4 + v); return cyl(0.05, 1.9, { x, z }, 6); })), "wood");
    for (let i = 0; i < 4; i++) { const [x, z] = at(-0.85 + i * 0.57, -0.4); S.addStatic(boxC(0.57, 0.06, 1.3, { x, y: 1.92, z, ry: FACE, rx: 0.1 }), i % 2 ? "card" : "jade"); }
    S.addStatic(boxC(2.2, 0.75, 0.9, { x: sx, y: 0.375, z: sz, ry: FACE }), "wood");
    // pineapples, a bunch of bananas, watermelons and coconuts
    const pines = [], crowns = [], bananas = [], melons = [], nuts = [];
    for (const d of [-0.8, -0.55]) { const [x, z] = at(d, -0.4); pines.push(ball(0.13, { x, y: 0.88, z, sy: 1.4 }, 8, 6)); crowns.push(cone(0.1, 0.25, { x, y: 1.03, z }, 5)); }
    for (let i = 0; i < 4; i++) { const [x, z] = at(-0.1 + i * 0.08, -0.35); bananas.push(cyl(0.04, 0.3, { x, y: 0.78, z, rz: 0.9 + i * 0.1, ry: FACE }, 5)); }
    for (const d of [0.5, 0.8]) { const [x, z] = at(d, -0.4); melons.push(ball(0.2, { x, y: 0.9, z, sx: 1.2 }, 10, 7)); }
    for (let i = 0; i < 3; i++) { const [x, z] = at(-0.6 + i * 0.25, 0.6); nuts.push(ball(0.16, { x, y: 0.16, z }, 8, 6)); }
    S.addStatic(merge(pines), "mustard"); S.addStatic(merge(crowns), "jade"); S.addStatic(merge(bananas), "butter"); S.addStatic(merge(melons), "moss"); S.addStatic(merge(nuts), "bark");
    block(0, -0.4, 1.3); block(-0.35, 0.6, 0.4);
    const [px, pz] = at(1.6, 1.2); boulder(S, px, pz, 0.3, rng);
    hibiscus(P, at, 4, 2.0, 2.6, rng);
  },
  palmCove({ S, P, Tr, at, block, rng }) {
    beach(S, at, 2.4, 2.0);
    for (const [u, v, s] of [[-1.0, -0.8, 0.62], [0.8, -1.0, 0.52], [-0.2, 0.3, 0.45]]) { const [x, z] = at(u, v); tree(Tr, "palm", x, z, s, rng); block(u, v, 0.3); }
    // a deck chair and fallen coconuts, rocks and hibiscus round the edge
    const [cx, cz] = at(0.9, 0.9);
    S.addStatic(boxC(0.6, 0.04, 1.2, { x: cx, y: 0.45, z: cz, rx: -0.45, ry: FACE }), cloth);
    S.addStatic(merge([[-0.25, -0.4], [0.25, -0.4], [-0.25, 0.4], [0.25, 0.4]].map(([u, v]) => { const [x, z] = at(0.9 + u, 0.9 + v); return cyl(0.03, 0.4, { x, z }, 5); })), "wood");
    block(0.9, 0.9, 0.6);
    const nuts = [];
    for (const [u, v] of [[-0.6, -0.2], [-0.4, -0.35], [0.3, -0.6]]) { const [x, z] = at(u, v); nuts.push(ball(0.14, { x, y: 0.12, z }, 8, 6)); }
    S.addStatic(merge(nuts), "bark");
    for (const [u, v, r] of [[1.8, -0.2, 0.4], [-1.9, 0.8, 0.3]]) { const [x, z] = at(u, v); boulder(S, x, z, r, rng); block(u, v, r); }
    hibiscus(P, at, 6, 1.6, 2.5, rng);
  },
};

// A little volcano in a round pool: dark rock streaked with glowing lava, a plume of steam, a fountain splashing
// down its sides into the water, and garlands of flowers in the team's colour round the rim, more as the thanks
// come in.
function centre(T, { colour, thanks, g, rng }) {
  const glows = T.glows;
  T.addStatic(cyl(2.6, 0.35, {}, 24), "stone");
  T.addStatic(cyl(2.4, 0.04, { y: 0.33 }, 24), water);
  // the cone, its crater and the lava running down the front
  T.addStatic(cyl(1.7, 3.4 * g, { y: 0.3 }, 12, 0.45 * g), rock);
  T.addStatic(cyl(0.38 * g, 0.06, { y: 0.3 + 3.4 * g }, 12), lava);
  const flows = [];
  for (const a of [-0.5, 0.15, 0.75]) {
    const pts = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8, r = 0.45 * g + (1.7 - 0.45 * g) * t + 0.05, y = 0.3 + 3.4 * g * (1 - t) + 0.05, b = Math.PI / 4 + a + Math.sin(t * 5 + a) * 0.08; pts.push(Math.cos(b) * r, y, Math.sin(b) * r); }
    T.stroke("crayon", pts, { width: 0.2, color: rgb("#ff8a3d"), pressure: 1, seed: a * 9, taper: 0.6, order0: 0.6, order1: 0.95 });
  }
  // steam and spray: puffs over the crater
  const puffs = [];
  for (let i = 0; i < 5; i++) puffs.push(ball((0.35 + i * 0.08) * g, { x: (rng.f() - 0.5) * 0.4, y: (3.9 + i * 0.45) * g, z: (rng.f() - 0.5) * 0.4, sy: 0.75 }, 10, 7));
  T.addStatic(merge(puffs), "card");
  glows.push([0, 3.8 * g, 0, 2.4], [0, 0.6, 0, 3.0]);
  // palms leaning out from behind the pool
  for (const [a, s] of [[-2.3, 0.75], [-1.6, 0.6], [2.6, 0.62]]) tree(T, "palm", Math.cos(a) * 2.9, Math.sin(a) * 2.9, s, rng);
  // garlands of flowers in the team's colour round the rim, and tiki torches between
  const n = Math.min(160, 30 + thanks * 2), col = rgb(colour), light = rgb(mixHex(colour, "#ffffff", 0.45));
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, r = 2.55 + Math.sin(i * 1.7) * 0.04, px = Math.cos(a) * r, pz = Math.sin(a) * r, py = 0.4 + 0.05 * Math.sin(a * 12);
    T.stroke("crayon", [px - 0.05, py, pz + 0.05, px + 0.05, py + 0.02, pz - 0.05], { width: 0.18, color: i % 3 ? col : light, pressure: 1, seed: i, taper: 0.3, order0: 0.6, order1: 0.95 });
  }
  const sticks = [], flames = [];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2 + 0.26, x = Math.cos(a) * 3.0, z = Math.sin(a) * 3.0;
    sticks.push(cyl(0.06, 1.8, { x, z }, 6), cyl(0.12, 0.2, { x, y: 1.8, z }, 8, 0.15));
    flames.push(cone(0.11, 0.32, { x, y: 2.0, z }, 7));
    glows.push([x, 2.15, z, 1.1]);
  }
  T.addStatic(merge(sticks), "kraft"); T.addStatic(merge(flames), lava);
}

export const TROPICAL_KIT: Kit = { scenes, centre, dressing: false };
