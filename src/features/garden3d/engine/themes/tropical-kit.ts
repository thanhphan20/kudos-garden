/* eslint-disable */
// @ts-nocheck
// The tropical island's kit: a tiki bar with torches, surfboards under a beach umbrella, a sandcastle, a fruit stall
// and a palm cove on its bare cells, and a little volcano fountain garlanded in the team's colour in the middle of
// its square. See ./kits.
import { rgb } from "../palette";
import { ball, box, boxC, cone, cyl, merge, slabShape } from "../kit";
import { colored, STYLES } from "../styles";
import { boulder, fern, mixHex, tree, wildflower } from "../scenery";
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
  const { S, at, x, z, scale = 1, lights } = ctx, [px, pz] = at(u, v);
  S.addStatic(cyl(0.05, h, { x: px, z: pz }, 6), "kraft");
  S.addStatic(cyl(0.1, 0.18, { x: px, y: h, z: pz }, 8, 0.13), "bark");
  S.addStatic(cone(0.09, 0.28, { x: px, y: h + 0.18, z: pz }, 7), lava);
  lights.glows.push([x + (px - x) * scale, (h + 0.3) * scale, z + (pz - z) * scale, 1.1 * scale, 1]);
};

const glow = ({ x, z, scale = 1, lights }, [px, pz], y, d = 1.1) => lights.glows.push([x + (px - x) * scale, y * scale, z + (pz - z) * scale, d * scale, 1]);
const dab = (S, x, y, z, hex, w = 0.1, seed = 1) => S.stroke("crayon", [x - 0.03, y, z + 0.03, x + 0.03, y + 0.01, z - 0.03], { width: w, color: rgb(hex), pressure: 1, seed, taper: 0.3, order0: 0.6, order1: 0.95 });
// a red crab: a flat body, two claws and pencil legs
const crab = (S, x, z, turn = 0) => {
  S.addStatic(merge([ball(0.12, { x, y: 0.07, z, sx: 1.4, sy: 0.5, ry: FACE + turn }, 8, 5), ...[-1, 1].map(d => ball(0.05, { x: x + Math.cos(FACE + turn) * 0.14 + d * Math.sin(FACE + turn) * 0.1, y: 0.09, z: z - Math.sin(FACE + turn) * 0.14 + d * Math.cos(FACE + turn) * 0.1 }, 6, 4))]), "red");
  for (const d of [-1, 1]) for (let i = 0; i < 3; i++) { const sx = d * Math.sin(FACE + turn), sz = d * Math.cos(FACE + turn), o = (i - 1) * 0.06; S.stroke("pencil", [x + sx * 0.08 + o, 0.06, z + sz * 0.08 - o, x + sx * 0.2 + o, 0.01, z + sz * 0.2 - o], { width: 0.015, color: rgb("rust"), pressure: 0.8, seed: i + d, taper: 0.3, order0: 0.5, order1: 0.7 }); }
};
// a five-armed starfish lying flat
const starfish = (S, x, z, hex, seed = 1) => { for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + seed; S.stroke("crayon", [x, 0.03, z, x + Math.cos(a) * 0.13, 0.03, z + Math.sin(a) * 0.13], { width: 0.06, color: rgb(hex), pressure: 1, seed: seed + i, taper: 0.8, order0: 0.6, order1: 0.9 }); } };
// a long hull, pointed at both ends, along `turn`
const hull = (S, x, z, len, turn, style) => S.addStatic(ball(0.3, { x, y: 0.16, z, sx: len / 0.6, sy: 0.55, sz: 0.85, ry: FACE + turn }, 12, 6), style);
// a banana plant: a soft trunk, big drooping leaves and a hanging bunch
const banana = (Tr, x, z, s, rng) => {
  Tr.addStatic(cyl(0.12 * s, 1.6 * s, { x, z }, 7, 0.09 * s), "olive");
  const leaves = [];
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + rng.f(); leaves.push(ball(0.55 * s, { x: x + Math.cos(a) * 0.45 * s, y: 1.7 * s, z: z + Math.sin(a) * 0.45 * s, sx: 1.4, sy: 0.08, sz: 0.4, ry: -a, rz: -0.45 }, 8, 4)); }
  Tr.addStatic(merge(leaves), "leaf");
  Tr.addStatic(merge([0, 1, 2].map(i => cyl(0.1 * s, 0.14 * s, { x: x + 0.15 * s, y: (1.0 + i * 0.12) * s, z: z + 0.15 * s }, 6, 0.13 * s))), rng.chance(0.5) ? "butter" : "moss");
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
  hammock({ S, P, Tr, at, block, rng }) {
    beach(S, at, 2.4, 2.0);
    // a striped hammock slung between two palms, a pillow in it, sandals and coconuts beneath
    for (const u of [-1.5, 1.5]) { const [x, z] = at(u, -0.4); tree(Tr, "palm", x, z, 0.55, rng); block(u, -0.4, 0.3); }
    const n = 10, mid = [], top = [];
    for (let i = 0; i <= n; i++) { const t = i / n, [x, z] = at(-1.4 + t * 2.8, -0.4), y = 1.25 - Math.sin(t * Math.PI) * 0.6; mid.push(x, y, z); top.push(x, y + 0.05, z); }
    S.stroke("crayon", mid, { width: 0.4, color: rgb("#4fb3bf"), pressure: 1, seed: 1, taper: 0.1, order0: 0.6, order1: 0.9 });
    S.stroke("crayon", top, { width: 0.12, color: rgb("#ff9e1c"), pressure: 1, seed: 2, taper: 0.1, order0: 0.7, order1: 0.95 });
    { const [x, z] = at(-0.9, -0.4); S.addStatic(ball(0.18, { x, y: 0.88, z, sy: 0.5, sx: 1.4, ry: FACE }, 8, 5), "card"); }
    const nuts = [];
    for (const [u, v] of [[0.4, 0.4], [0.6, 0.55], [-1.9, 0.6]]) { const [x, z] = at(u, v); nuts.push(ball(0.13, { x, y: 0.12, z }, 8, 6)); }
    S.addStatic(merge(nuts), "bark");
    for (const d of [0, 0.18]) { const [x, z] = at(-0.2 + d, 0.6); S.addStatic(boxC(0.12, 0.03, 0.28, { x, y: 0.02, z, ry: FACE + d * 2 }), "red"); }
    block(0, -0.4, 0.4);
    hibiscus(P, at, 4, 1.9, 2.5, rng);
  },
  canoe({ S, P, at, block, rng }) {
    beach(S, at, 2.5, 2.1);
    // an outrigger canoe drawn up on the sand, its float out on poles, a paddle and a fishing net drying
    S.addStatic(slabShape(disc((u, v) => at(u, 1.6 + v), 2.2, 0.6), 0.01, 0.03), water, { order: [0.1, 0.4] });
    const [cx, cz] = at(-0.2, -0.2);
    hull(S, cx, cz, 2.8, 0, "wood");
    S.addStatic(boxC(2.3, 0.04, 0.22, { x: cx, y: 0.33, z: cz, ry: FACE }), "bark");
    const [fx, fz] = at(-0.2, 0.75); hull(S, fx, fz, 1.8, 0, "kraft");
    const booms = [];
    for (const u of [-0.7, 0.3]) { const [x, z] = at(u - 0.2, 0.27); booms.push(boxC(0.06, 0.06, 1.05, { x, y: 0.36, z, ry: FACE })); }
    S.addStatic(merge(booms), "kraft");
    block(-0.2, -0.2, 1.4); block(-0.2, 0.75, 0.9);
    const [px, pz] = at(1.6, -0.9);
    S.addStatic(merge([cyl(0.025, 1.2, { x: px, z: pz, rz: 0.3 }, 5), ball(0.12, { x: px - 0.05, y: 0.15, z: pz, sy: 1.8, sz: 0.3, ry: FACE }, 7, 5)]), "wood");
    const net = [];
    for (let i = 0; i < 5; i++) { const [a, b] = at(-1.6 + i * 0.2, -1.4), [c, d] = at(-1.6 + i * 0.2, -0.9); net.push(a, 0.03, b, c, 0.03, d); }
    for (let i = 0; i < 5; i += 2) S.stroke("pencil", net.slice(i * 6, i * 6 + 6), { width: 0.015, color: rgb("graphite"), pressure: 0.6, seed: i, taper: 0.2, order0: 0.4, order1: 0.6 });
    S.addStatic(merge([0, 1, 2].map(i => { const [x, z] = at(-1.6 + i * 0.4, -1.15); return ball(0.05, { x, y: 0.05, z }, 6, 4); })), "mustard");
    hibiscus(P, at, 3, 2.0, 2.5, rng);
  },
  fruitParrot({ S, P, at, block, rng }) {
    beach(S, at, 2.3, 2.0);
    // a T-perch with a scarlet macaw, a heap of tropical fruit and a crate spilling mangoes
    const [px, pz] = at(-0.9, -0.5);
    S.addStatic(merge([cyl(0.04, 1.5, { x: px, z: pz }, 6), boxC(0.7, 0.05, 0.05, { x: px, y: 1.5, z: pz, ry: FACE }), cyl(0.3, 0.06, { x: px, z: pz }, 10)]), "wood");
    S.addStatic(merge([ball(0.13, { x: px, y: 1.72, z: pz, sy: 1.5 }, 8, 6), ball(0.1, { x: px + 0.03, y: 1.95, z: pz + 0.03 }, 8, 6), cone(0.05, 0.4, { x: px - 0.05, y: 1.55, z: pz - 0.05, rx: Math.PI, rz: -0.3 }, 5)]), "red");
    S.addStatic(ball(0.1, { x: px - 0.06, y: 1.72, z: pz + 0.06, sy: 1.4, sx: 0.5, ry: FACE }, 7, 5), "bay");
    S.addStatic(cone(0.04, 0.09, { x: px + 0.1, y: 1.93, z: pz + 0.1, rz: -1.6, ry: FACE }, 5), "mustard");
    block(-0.9, -0.5, 0.35);
    const pile = [["mustard", 0.13, 5], ["red", 0.11, 5], ["butter", 0.1, 4], ["moss", 0.16, 3]];
    pile.forEach(([c, r, n], j) => { const fruit = []; for (let i = 0; i < n; i++) { const a = rng.f() * 6.28, d = rng.f() * 0.45, [x, z] = at(0.5 + Math.cos(a) * d, 0.1 + Math.sin(a) * d); fruit.push(ball(r, { x, y: r + (d < 0.2 ? 0.15 : 0) * j / 3, z, sy: c === "mustard" ? 1.4 : 1 }, 8, 6)); } S.addStatic(merge(fruit), c); });
    block(0.5, 0.1, 0.6);
    const [cx, cz] = at(1.4, -0.9); S.addStatic(box(0.7, 0.4, 0.5, { x: cx, z: cz, ry: FACE }), "wood");
    S.addStatic(merge([0, 1, 2, 3].map(i => ball(0.1, { x: cx - 0.15 + (i % 2) * 0.3 * Math.SQRT1_2, y: 0.45, z: cz + (i > 1 ? 0.12 : -0.05) }, 7, 5))), "mustard"); block(1.4, -0.9, 0.45);
    hibiscus(P, at, 4, 1.8, 2.4, rng);
  },
  tidePool({ S, P, at, block, rng }) {
    beach(S, at, 2.5, 2.1);
    // dark rocks round three little pools, crabs scuttling, starfish and anemones
    for (const [u, v, r] of [[-0.8, -0.4, 0.8], [0.8, 0.2, 0.6], [-0.2, 1.1, 0.45]]) {
      S.addStatic(slabShape(disc((a, b) => at(u + a, v + b), r, r * 0.8, 14), 0.01, 0.03), water, { order: [0.1, 0.4] });
      const ring = [];
      for (let i = 0; i < 9; i++) { const t = i / 9 * Math.PI * 2, [x, z] = at(u + Math.cos(t) * (r + 0.15), v + Math.sin(t) * (r * 0.8 + 0.15)); ring.push(ball(0.16 + rng.f() * 0.12, { x, y: 0.06, z, sy: 0.6, ry: i }, 8, 5)); }
      S.addStatic(merge(ring), rock);
      block(u, v, r + 0.2);
    }
    for (const [u, v, t] of [[1.6, -0.9, 0.3], [-1.8, 0.8, -0.5], [0.9, 1.3, 1.0]]) { const [x, z] = at(u, v); crab(S, x, z, t); }
    starfish(S, ...[at(-0.8, -0.4)].map(([x, z]) => [x, z]).flat(), "#ff9e1c", 1);
    { const [x, z] = at(0.8, 0.2); starfish(S, x, z, "#ee3a2b", 2); }
    const anem = [];
    for (const [u, v] of [[-1.1, -0.6], [0.6, 0.0], [-0.1, 1.2]]) { const [x, z] = at(u, v); anem.push(ball(0.08, { x, y: 0.05, z, sy: 0.7 }, 7, 5)); }
    S.addStatic(merge(anem), "fig");
    for (const [u, v, r] of [[1.9, 0.6, 0.38], [-1.9, -1.0, 0.32]]) { const [x, z] = at(u, v); boulder(S, x, z, r, rng); block(u, v, r); }
  },
  fireRing(ctx) {
    const { S, P, at, block, rng } = ctx;
    beach(S, at, 2.5, 2.1);
    // a fire in a ring of stones, log seats round it, torches at the edge and a drum for the fire dancers
    const [fx, fz] = at(0, 0);
    S.addStatic(merge(Array.from({ length: 10 }, (_, i) => { const t = i / 10 * Math.PI * 2, [x, z] = at(Math.cos(t) * 0.55, Math.sin(t) * 0.55); return ball(0.14, { x, y: 0.06, z, sy: 0.7 }, 7, 5); })), "stone");
    S.addStatic(merge([0, 1, 2].map(i => cyl(0.06, 0.7, { x: fx, y: 0.1, z: fz, rz: Math.PI / 2, ry: i * 2.1 }, 6))), "bark");
    S.addStatic(merge([cone(0.3, 0.7, { x: fx, y: 0.1, z: fz }, 7), cone(0.16, 0.45, { x: fx + 0.1, y: 0.1, z: fz - 0.08 }, 6)]), lava);
    glow(ctx, [fx, fz], 0.6, 1.8);
    block(0, 0, 0.75);
    const seats = [];
    for (const a of [0.6, 2.2, 3.8]) { const [x, z] = at(Math.cos(a) * 1.4, Math.sin(a) * 1.4); seats.push(cyl(0.18, 1.0, { x, y: 0.18, z, rx: Math.PI / 2, ry: -a }, 8)); block(Math.cos(a) * 1.4, Math.sin(a) * 1.4, 0.5); }
    S.addStatic(merge(seats), "wood");
    for (const [u, v] of [[-1.7, -1.2], [1.8, -1.1], [-1.4, 1.6], [1.6, 1.5]]) { torch(ctx, u, v, 1.4); block(u, v, 0.15); }
    const [dx, dz] = at(-1.5, 0.1);
    S.addStatic(cyl(0.2, 0.55, { x: dx, z: dz }, 10, 0.24), "wood"); S.addStatic(cyl(0.25, 0.04, { x: dx, y: 0.55, z: dz }, 10), "oat"); block(-1.5, 0.1, 0.25);
    hibiscus(P, at, 3, 2.1, 2.5, rng);
  },
};

// ------------------------------------------------------------------------------ props for the cells' free corners
const props = [
  ({ S, at, block }) => {
    const nuts = [];
    for (let i = 0; i < 6; i++) { const lvl = i < 4 ? 0 : 1, [x, z] = at((i % 2) * 0.3 - 0.15 + (lvl ? 0.15 : 0) - (i > 4 ? 0.3 : 0), (i < 2 || i > 3 ? -0.15 : 0.15)); nuts.push(ball(0.15, { x, y: 0.14 + lvl * 0.22, z }, 8, 6)); }
    S.addStatic(merge(nuts), "bark"); block(0, 0, 0.4);
  },
  (ctx) => { torch(ctx, 0, 0, 1.2); ctx.block(0, 0, 0.15); },
  ({ S, at, rng }) => {
    beach(S, at, 0.8, 0.7);
    starfish(S, ...at(-0.3, 0.1), "#ff9e1c", 3); starfish(S, ...at(0.35, -0.25), "#ee3a2b", 4);
    const shells = [];
    for (let i = 0; i < 6; i++) { const [x, z] = at((rng.f() - 0.5) * 1.1, (rng.f() - 0.5) * 0.9); shells.push(ball(0.06, { x, y: 0.03, z, sy: 0.5, ry: i }, 6, 4)); }
    S.addStatic(merge(shells), "blush");
  },
  ({ Tr, x, z, block, rng }) => { tree(Tr, "palm", x, z, 0.28, rng); block(0, 0, 0.2); },
  ({ S, at, block, rng }) => {
    const [x, z] = at(0, 0);
    S.addStatic(merge([ball(0.45, { x, y: 0.32, z, sy: 0.75 }, 9, 6), ball(0.3, { x: x + 0.3, y: 0.25, z: z + 0.15, sy: 0.75 }, 8, 5)]), "leaf");
    for (let i = 0; i < 10; i++) { const a = rng.f() * 6.28, d = rng.f() * 0.42; dab(S, x + Math.cos(a) * d, 0.5 + rng.f() * 0.15, z + Math.sin(a) * d, rng.pick(HIBISCUS), 0.13, i); }
    block(0, 0, 0.5);
  },
  ({ S, x, z, block }) => {
    S.addStatic(ball(0.25, { x, y: 0.8, z, sy: 3.2, sz: 0.12, rz: 0.15, ry: FACE }, 12, 8), "mustard");
    S.addStatic(boxC(0.06, 1.4, 0.07, { x, y: 0.8, z, rz: 0.15, ry: FACE }), "red");
    block(0, 0, 0.25);
  },
  ({ S, x, z, block }) => {
    S.addStatic(box(0.6, 0.35, 0.45, { x, z, ry: FACE + 0.3 }), "wood");
    const fruit = [];
    for (let i = 0; i < 6; i++) fruit.push(ball(0.09, { x: x - 0.15 + (i % 3) * 0.15, y: 0.4, z: z + (i > 2 ? 0.1 : -0.08) }, 7, 5));
    S.addStatic(merge(fruit.slice(0, 3)), "mustard"); S.addStatic(merge(fruit.slice(3)), "red");
    S.addStatic(merge([ball(0.13, { x: x + 0.35, y: 0.18, z: z + 0.35, sy: 1.4 }, 8, 6)]), "mustard"); S.addStatic(cone(0.1, 0.22, { x: x + 0.35, y: 0.33, z: z + 0.35 }, 5), "jade");
    block(0, 0, 0.45);
  },
  ({ S, at, block }) => {
    beach(S, at, 0.6, 0.5);
    const [x, z] = at(0, 0);
    S.addStatic(merge([ball(0.16, { x, y: 0.12, z, sx: 1.5, sy: 0.8, ry: FACE }, 9, 6), cone(0.1, 0.25, { x: x - 0.2, y: 0.1, z: z + 0.2, rz: 1.3, ry: FACE }, 7)]), "blush");
    S.addStatic(ball(0.08, { x: x + 0.12, y: 0.14, z: z - 0.12, sy: 0.6 }, 6, 4), "fig"); block(0, 0, 0.3);
  },
];

// ------------------------------------------------------------------------------ whole countryside lots
const features = {
  jungle({ S, P, Tr, at, block, rng, room }) {
    const k = ((room ?? 5) - 0.3) / 4.6;
    // a thick palm jungle: palms and broad trees, banana plants and ferns under them, a mossy rock or two
    for (const [u, v, kind, s] of [[-2.5, -2.2, "palm", 0.7], [0.2, -3.0, "palm", 0.65], [2.6, -1.8, "round", 0.65], [-3.0, 0.6, "round", 0.6], [3.0, 0.9, "palm", 0.55], [-1.0, 2.6, "palm", 0.5], [1.6, 2.7, "palm", 0.48], [0, 0, "round", 0.75]]) {
      const [x, z] = at(u * k, v * k); tree(Tr, kind, x, z, s, rng); block(u * k, v * k, 0.5);
    }
    for (const [u, v] of [[-1.4, -1.0], [1.5, -0.6], [-1.7, 1.4]]) { const [x, z] = at(u * k, v * k); banana(Tr, x, z, 0.75, rng); block(u * k, v * k, 0.35); }
    for (let i = 0; i < 12; i++) { const a = rng.f() * 6.28, d = 1.2 + rng.f() * 2.8; fern(P, ...at(Math.cos(a) * d * k, Math.sin(a) * d * k), rng); }
    for (const [u, v, r] of [[2.4, -0.6, 0.45], [-0.2, 1.6, 0.35]]) { const [x, z] = at(u * k, v * k); boulder(S, x, z, r, rng); S.addStatic(ball(r * 0.8, { x, y: r * 0.55, z, sy: 0.35 }, 8, 5), "moss"); block(u * k, v * k, r); }
    hibiscus(P, at, 6, 3.0 * k, 4.0 * k, rng);
  },
  cove({ S, P, Tr, at, block, rng, room }) {
    const k = ((room ?? 5) - 0.3) / 4.6;
    // a sandy cove round a little lagoon, a rowing boat pulled up, palms leaning over the water
    beach(S, (u, v) => at(u * k, v * k), 4.3, 4.0);
    S.addStatic(slabShape(disc((u, v) => at((1.0 + u) * k, (1.3 + v) * k), 2.4, 1.9, 24), 0.01, 0.03), water, { order: [0.1, 0.4] });
    block(1.0 * k, 1.3 * k, 2.1 * k);
    const [bx, bz] = at(-1.6 * k, 0.4 * k);
    hull(S, bx, bz, 2.0, 0.6, "bay");
    S.addStatic(merge([-0.4, 0.3].map(d => boxC(0.08, 0.05, 0.6, { x: bx + d * Math.cos(FACE + 0.6), y: 0.3, z: bz - d * Math.sin(FACE + 0.6), ry: FACE + 0.6 }))), "wood");
    block(-1.6 * k, 0.4 * k, 1.0);
    for (const [u, v, s] of [[-2.6, -2.4, 0.7], [-0.6, -3.2, 0.6], [2.6, -2.2, 0.55], [-3.4, 1.8, 0.5]]) { const [x, z] = at(u * k, v * k); tree(Tr, "palm", x, z, s, rng); block(u * k, v * k, 0.35); }
    for (const [u, v, r] of [[3.4, -0.2, 0.5], [3.0, 3.2, 0.4]]) { const [x, z] = at(u * k, v * k); boulder(S, x, z, r, rng); block(u * k, v * k, r); }
    const shells = [];
    for (let i = 0; i < 10; i++) { const [x, z] = at((-2.5 + rng.f() * 2.5) * k, (-1.5 + rng.f() * 3.5) * k); shells.push(ball(0.07, { x, y: 0.03, z, sy: 0.5, ry: i }, 6, 4)); }
    S.addStatic(merge(shells), "blush");
    { const [x, z] = at(-0.6 * k, 2.4 * k); crab(S, x, z, 0.4); }
    hibiscus(P, at, 4, 3.6 * k, 4.2 * k, rng);
  },
  lavaField(ctx) {
    const { S, P, at, block, rng } = ctx, k = ((ctx.room ?? 5) - 0.3) / 4.6;
    // a field of dark volcanic rock split by glowing cracks, a small smoking cone, ferns pushing up
    const [vx, vz] = at(-0.8 * k, -1.4 * k);
    S.addStatic(cyl(1.6, 1.5, { x: vx, z: vz }, 10, 0.45), rock);
    S.addStatic(cyl(0.42, 0.05, { x: vx, y: 1.5, z: vz }, 10), lava);
    S.addStatic(merge([0, 1, 2].map(i => ball(0.3 + i * 0.1, { x: vx + i * 0.15, y: 1.9 + i * 0.4, z: vz - i * 0.1, sy: 0.7 }, 8, 5))), "mist");
    ctx.lights.glows.push([vx, 1.6, vz, 1.6, 1]);
    block(-0.8 * k, -1.4 * k, 1.6);
    const rocks = [];
    for (let i = 0; i < 16; i++) {
      const a = rng.f() * 6.28, d = 1.2 + rng.f() * 2.9, u = Math.cos(a) * d * k, v = Math.sin(a) * d * k, r = 0.25 + rng.f() * 0.35;
      if (Math.hypot(u + 0.8 * k, v + 1.4 * k) < 2.0) continue;
      const [x, z] = at(u, v); rocks.push(ball(r, { x, y: r * 0.3, z, sy: 0.6, ry: a }, 8, 5)); block(u, v, r);
    }
    S.addStatic(merge(rocks), rock);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2 + 0.3, pts = [];
      for (let j = 0; j <= 5; j++) { const d = (1.8 + j * 0.45) * k, [x, z] = at(-0.8 * k + Math.cos(a + Math.sin(j) * 0.15) * d, -1.4 * k + Math.sin(a + Math.sin(j) * 0.15) * d); if (Math.max(Math.abs(x - ctx.x), Math.abs(z - ctx.z)) < 4.6) pts.push(x, 0.04, z); }
      S.stroke("crayon", pts, { width: 0.1, color: rgb("#ff8a3d"), pressure: 1, seed: i, taper: 0.6, order0: 0.6, order1: 0.95 });
    }
    for (let i = 0; i < 6; i++) { const a = rng.f() * 6.28, d = 2.0 + rng.f() * 2.0; fern(P, ...at(Math.cos(a) * d * k, Math.sin(a) * d * k), rng); }
  },
  bananaGrove({ S, P, Tr, at, block, rng, room }) {
    const k = ((room ?? 5) - 0.3) / 4.6;
    // rows of banana plants, a cart of picked bunches and a little thatched shelter
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      const u = (-2.6 + i * 2.2) * k, v = (-2.8 + j * 2.0) * k;
      if (i === 2 && j === 2) continue;
      const [x, z] = at(u, v); banana(Tr, x, z, 0.85 + rng.f() * 0.2, rng); block(u, v, 0.4);
    }
    const [cx, cz] = at(2.0 * k, 1.6 * k);
    S.addStatic(box(1.1, 0.4, 0.7, { x: cx, y: 0.3, z: cz, ry: FACE }), "wood");
    S.addStatic(merge([-1, 1].map(d => cyl(0.28, 0.06, { x: cx + d * 0.45 * Math.SQRT1_2, y: 0.28, z: cz - d * 0.45 * Math.SQRT1_2 + 0.38, rx: Math.PI / 2, ry: FACE }, 10))), "bark");
    S.addStatic(merge([0, 1, 2, 3].map(i => cyl(0.14, 0.25, { x: cx - 0.3 + i * 0.2 * Math.SQRT1_2, y: 0.7, z: cz + 0.3 - i * 0.2 * Math.SQRT1_2 }, 6, 0.17))), "butter");
    block(2.0 * k, 1.6 * k, 0.75);
    const [hx, hz] = at(-0.4 * k, 3.4 * k);
    S.addStatic(merge([[-0.6, -0.5], [0.6, -0.5], [-0.6, 0.5], [0.6, 0.5]].map(([u, v]) => { const [x, z] = at(-0.4 * k + u, 3.4 * k + v); return cyl(0.05, 1.5, { x, z }, 5); })), "kraft");
    S.addStatic(cone(1.1, 0.6, { x: hx, y: 1.5, z: hz, ry: 0 }, 4), thatch); block(-0.4 * k, 3.4 * k, 0.8);
    hibiscus(P, at, 5, 3.5 * k, 4.2 * k, rng);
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

export const TROPICAL_KIT: Kit = { scenes, props, features, centre, dressing: false };
