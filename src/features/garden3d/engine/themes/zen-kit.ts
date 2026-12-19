/* eslint-disable */
// @ts-nocheck
// The zen island's kit: koi ponds, stone lanterns, bamboo, raked gravel, a tea house and a cherry tree on its
// bare cells, and a five-storey pagoda hung with the team's lanterns in the middle of its square. See ./kits.
import * as THREE from "three";
import { rgb } from "../palette";
import { ball, box, boxC, cone, cyl, gable, merge, slabShape, tf } from "../kit";
import { colored, STYLES } from "../styles";
import { bench, boulder, fern, grassClump, mixHex, tree, wildflower } from "../scenery";
import type { Kit } from "./kits";

const FACE = Math.PI / 4;
const water = colored("aqua", "bay", { plain: true });
const gravel = { ...STYLES.sand, line: null };
const disc = (at, r, n = 20) => Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2; return at(Math.cos(t) * r, Math.sin(t) * r); });
// lines raked across the gravel, u from -w to w, every `gap` in v
const rake = (S, at, w, d, gap, seed) => {
  for (let v = -d; v <= d; v += gap) {
    const pts = [];
    for (let i = 0; i <= 8; i++) { const [x, z] = at(-w + 2 * w * i / 8, v + Math.sin(i * 0.9 + v) * 0.03); pts.push(x, 0.075, z); }
    S.stroke("pencil", pts, { width: 0.02, color: rgb("soft"), pressure: 0.4, seed: seed + v * 7, taper: 0.5, order0: 0.2, order1: 0.5 });
  }
};
// a stone lantern, its window at y 1.0 * s
const toro = (S, x, z, s = 1) => {
  S.addStatic(merge([cyl(0.3 * s, 0.2 * s, { x, z }, 8), cyl(0.12 * s, 0.55 * s, { x, y: 0.2 * s, z }, 8)]), "stone");
  S.addStatic(boxC(0.38 * s, 0.4 * s, 0.38 * s, { x, y: 0.95 * s, z, ry: FACE }), "oat");
  S.addStatic(merge([cone(0.48 * s, 0.35 * s, { x, y: 1.15 * s, z, ry: 0 }, 4), ball(0.07 * s, { x, y: 1.55 * s, z }, 8, 6)]), "stone");
};
const glow = ({ x, z, scale = 1, lights }, [px, pz], y, d = 1.2) => lights.glows.push([x + (px - x) * scale, y * scale, z + (pz - z) * scale, d * scale, 1]);
const pebbleBed = colored("#c3ccd0", "#7d8a90", { plain: true });
const earth = colored("#a08560", "#5e4a35");
// a small red torii facing the camera at (u, v), standing on ground at height y
const torii = (S, at, u, v, s = 1, y = 0) => {
  const [x, z] = at(u, v);
  S.addStatic(merge([...[-0.45, 0.45].map(d => { const [px, pz] = at(u + d * s, v); return cyl(0.06 * s, 1.1 * s, { x: px, y, z: pz }, 6); }), boxC(1.0 * s, 0.07 * s, 0.08 * s, { x, y: y + 0.88 * s, z, ry: FACE })]), "red");
  S.addStatic(boxC(1.35 * s, 0.09 * s, 0.12 * s, { x, y: y + 1.12 * s, z, ry: FACE }), "ink");
};
// a clump of n bamboo stalks within r of (u, v)
const grove = (Tr, at, u0, v0, r, n, rng, hMin = 1.8) => {
  const stalks = [], nodes = [], leaves = [];
  for (let i = 0; i < n; i++) {
    const t = rng.f() * Math.PI * 2, d = Math.sqrt(rng.f()) * r, [x, z] = at(u0 + Math.cos(t) * d, v0 + Math.sin(t) * d), h = hMin + rng.f() * hMin * 0.45;
    stalks.push(cyl(0.06, h, { x, z }, 6, 0.05));
    for (let y = 0.45; y < h; y += 0.45) nodes.push(cyl(0.07, 0.04, { x, y, z }, 6));
    for (let k = 0; k < 3; k++) { const a = rng.f() * 6.28; leaves.push(ball(0.28, { x: x + Math.cos(a) * 0.2, y: h - 0.2 - k * 0.3, z: z + Math.sin(a) * 0.2, sx: 1.4, sy: 0.12, sz: 0.4, ry: -a, rz: -0.4 }, 6, 4)); }
  }
  Tr.addStatic(merge(stalks), "jade"); Tr.addStatic(merge(nodes), "moss"); Tr.addStatic(merge(leaves), "leaf");
};
// a bonsai in a dark pot, standing at height y
const bonsai = (S, x, z, y, s, rng) => {
  S.addStatic(boxC(0.5 * s, 0.14 * s, 0.35 * s, { x, y: y + 0.07 * s, z, ry: FACE }), "ink");
  const a = rng.f() * 6.28;
  S.addStatic(merge([cyl(0.05 * s, 0.4 * s, { x, y: y + 0.12 * s, z, rz: 0.4, ry: a }, 6, 0.035 * s), cyl(0.035 * s, 0.3 * s, { x: x - Math.cos(a) * 0.15 * s, y: y + 0.45 * s, z: z + Math.sin(a) * 0.15 * s, rz: -0.6, ry: a }, 5, 0.02 * s)]), "bark");
  S.addStatic(merge([ball(0.22 * s, { x: x + 0.12 * s, y: y + 0.48 * s, z, sy: 0.45 }, 8, 5), ball(0.17 * s, { x: x - 0.15 * s, y: y + 0.66 * s, z: z + 0.05 * s, sy: 0.45 }, 8, 5), ball(0.13 * s, { x, y: y + 0.82 * s, z, sy: 0.5 }, 8, 5)]), "leaf");
};
// a low stone basin (tsukubai) with a bamboo spout trickling into it
const tsukubai = (ctx, u, v, s = 1) => {
  const { S, at, block } = ctx, [x, z] = at(u, v);
  S.addStatic(ball(0.4 * s, { x, y: 0.12 * s, z, sy: 0.55 }, 10, 6), "stone");
  S.addStatic(cyl(0.22 * s, 0.02, { x, y: 0.33 * s, z }, 10), water);
  const [px, pz] = at(u - 0.6 * s, v), [ex, ez] = at(u - 0.12 * s, v);
  S.addStatic(merge([cyl(0.045 * s, 0.62 * s, { x: px, z: pz }, 6), cyl(0.035 * s, 0.5 * s, { x: ex, y: 0.56 * s, z: ez, rz: Math.PI / 2, ry: FACE }, 6)]), "jade");
  S.stroke("pencil", [ex, 0.55 * s, ez, ex, 0.36 * s, ez], { width: 0.02, color: rgb("#7fb6dc"), pressure: 0.8, seed: u * 7, taper: 0.3, order0: 0.5, order1: 0.8 });
  block(u - 0.1 * s, v, 0.55 * s);
};

const scenes = {
  koiPond({ S, P, at, block, rng }) {
    S.addStatic(slabShape(disc((u, v) => at(u * 1.25, v), 1.6, 24), 0.01, 0.04), water, { order: [0.1, 0.4] });
    const edge = [];
    for (let i = 0; i < 16; i++) { const t = i / 16 * Math.PI * 2, [x, z] = at(Math.cos(t) * 2.1, Math.sin(t) * 1.7); edge.push(ball(0.16 + rng.f() * 0.08, { x, y: 0.05, z, sy: 0.6, ry: i }, 8, 5)); }
    S.addStatic(merge(edge), "stone");
    // a little red bridge arched across the narrow way
    const [bx, bz] = at(0, 0);
    S.addStatic(tf(new THREE.TorusGeometry(1.6, 0.09, 5, 16, Math.PI), { x: bx, y: -0.9, z: bz, ry: -FACE }), "red");
    const deck = [];
    for (let i = 1; i < 10; i++) { const a = i / 10 * Math.PI, [dx, dz] = at(0, Math.cos(a) * 1.6); deck.push(boxC(0.3, 0.06, 0.7, { x: dx, y: Math.sin(a) * 1.6 - 0.85, z: dz, ry: -FACE, rz: a - Math.PI / 2 })); }
    S.addStatic(merge(deck), "plank");
    // koi and lily pads
    for (const [u, v, c] of [[-0.8, 0.6, "clay"], [0.7, -0.6, "card"], [0.9, 0.7, "mustard"]]) { const [x, z] = at(u, v); S.addStatic(ball(0.09, { x, y: 0.06, z, sx: 2.4, sy: 0.5, ry: rng.f() * 3 }, 8, 5), c); }
    const pads = [];
    for (const [u, v] of [[-1.3, -0.4], [-1.0, -0.8], [1.4, 0.2]]) { const [x, z] = at(u, v); pads.push(cyl(0.2, 0.02, { x, y: 0.05, z }, 9)); }
    S.addStatic(merge(pads), "leaf");
    for (const [u, v] of [[-2.3, -1.2], [2.2, 1.3]]) { const [x, z] = at(u, v); fern(P, x, z, rng); }
    block(0, 0, 2.1);
  },
  lantern(ctx) {
    const { S, P, at, block, rng } = ctx;
    S.addStatic(slabShape(disc(at, 1.7), 0.005, 0.03), gravel, { order: [0.1, 0.4] });
    const [lx, lz] = at(0, -0.3);
    toro(S, lx, lz, 1.3); block(0, -0.3, 0.45); glow(ctx, [lx, lz], 1.25);
    for (const [u, v, r] of [[0.9, 0.6, 0.38], [-1.0, 0.5, 0.26], [0.3, 1.2, 0.18]]) { const [x, z] = at(u, v); boulder(S, x, z, r, rng); block(u, v, r); }
    const moss = [];
    for (const [u, v] of [[0.6, 0.9], [-0.7, 0.7], [1.1, 0.2]]) { const [x, z] = at(u, v); moss.push(ball(0.22, { x, y: 0.05, z, sy: 0.4 }, 8, 5)); }
    S.addStatic(merge(moss), "moss");
    for (const [u, v] of [[-1.9, -0.9], [1.8, -1.2], [-1.6, 1.4]]) { const [x, z] = at(u, v); fern(P, x, z, rng); }
  },
  bamboo({ S, Tr, at, block, rng }) {
    const stalks = [], nodes = [], leaves = [];
    for (let i = 0; i < 16; i++) {
      const t = rng.f() * Math.PI * 2, d = Math.sqrt(rng.f()) * 1.6, [x, z] = at(Math.cos(t) * d, Math.sin(t) * d), h = 1.8 + rng.f() * 0.8;
      stalks.push(cyl(0.06, h, { x, z }, 6, 0.05));
      for (let y = 0.45; y < h; y += 0.45) nodes.push(cyl(0.07, 0.04, { x, y, z }, 6));
      for (let k = 0; k < 3; k++) { const a = rng.f() * 6.28; leaves.push(ball(0.28, { x: x + Math.cos(a) * 0.2, y: h - 0.2 - k * 0.3, z: z + Math.sin(a) * 0.2, sx: 1.4, sy: 0.12, sz: 0.4, ry: -a, rz: -0.4 }, 6, 4)); }
    }
    Tr.addStatic(merge(stalks), "jade"); Tr.addStatic(merge(nodes), "moss"); Tr.addStatic(merge(leaves), "leaf");
    block(0, 0, 1.8);
    // a bamboo water spout (shishi-odoshi) dripping into a stone basin at the front
    const [sx, sz] = at(0.9, 2.0);
    S.addStatic(cyl(0.32, 0.3, { x: sx, z: sz }, 10, 0.36), "stone");
    S.addStatic(cyl(0.26, 0.02, { x: sx, y: 0.3, z: sz }, 10), water);
    S.addStatic(cyl(0.05, 0.75, { x: sx - 0.45, y: 0.55, z: sz - 0.1, rz: 1.25 }, 6), "jade");
    block(0.9, 2.0, 0.4);
  },
  rockGarden({ S, P, at, block, rng }) {
    const rect = [[-2.2, -1.5], [2.2, -1.5], [2.2, 1.5], [-2.2, 1.5]].map(([u, v]) => at(u, v));
    S.addStatic(slabShape(rect, 0.005, 0.06), gravel, { order: [0.1, 0.4] });
    const kerb = [];
    for (const [u, v, w, d] of [[0, -1.55, 4.5, 0.1], [0, 1.55, 4.5, 0.1], [-2.25, 0, 0.1, 3.1], [2.25, 0, 0.1, 3.1]]) { const [x, z] = at(u, v); kerb.push(boxC(w, 0.14, d, { x, y: 0.07, z, ry: FACE })); }
    S.addStatic(merge(kerb), "wood");
    rake(S, at, 2.1, 1.4, 0.22, 2);
    for (const [u, v, r] of [[-1.0, -0.4, 0.5], [-0.55, -0.1, 0.28], [0.9, 0.5, 0.4], [1.4, -0.7, 0.22]]) {
      const [x, z] = at(u, v); boulder(S, x, z, r, rng); block(u, v, r);
      const ring = [];
      for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2, [px, pz] = at(u + Math.cos(a) * (r + 0.3), v + Math.sin(a) * (r + 0.3)); ring.push(px, 0.075, pz); }
      S.stroke("pencil", ring, { width: 0.02, color: rgb("soft"), pressure: 0.45, seed: u * 9, taper: 0.5, order0: 0.2, order1: 0.5 });
    }
    const moss = [];
    for (const [u, v] of [[-1.2, -0.1], [0.6, 0.8]]) { const [x, z] = at(u, v); moss.push(ball(0.2, { x, y: 0.05, z, sy: 0.35 }, 8, 5)); }
    S.addStatic(merge(moss), "moss");
    for (const [u, v] of [[-2.5, 1.8], [2.6, -1.7]]) { const [x, z] = at(u, v); fern(P, x, z, rng); }
  },
  teaHouse(ctx) {
    const { S, P, at, block, rng } = ctx;
    const [hx, hz] = at(-0.2, -0.4), fl = 0.35;
    S.addStatic(merge([[-0.8, -0.7], [0.8, -0.7], [-0.8, 0.7], [0.8, 0.7]].map(([u, v]) => { const [x, z] = at(u - 0.2, v - 0.4); return cyl(0.07, fl, { x, z }, 6); })), "wood");
    S.addStatic(boxC(2.0, 0.1, 1.8, { x: hx, y: fl, z: hz, ry: FACE }), "plank");
    S.addStatic(boxC(1.6, 1.0, 1.4, { x: hx, y: fl + 0.55, z: hz, ry: FACE }), "card");
    // dark wooden frames over the paper walls, and a dark roof with its eaves turned out
    const frames = [];
    for (const d of [-0.4, 0, 0.4]) { const [x, z] = at(-0.2 + d, -0.4 + 0.71); frames.push(boxC(0.05, 1.0, 0.03, { x, y: fl + 0.55, z, ry: FACE })); }
    { const [x, z] = at(-0.2, 0.31); frames.push(boxC(1.6, 0.05, 0.03, { x, y: fl + 0.75, z, ry: FACE })); }
    S.addStatic(merge(frames), "bark");
    S.addStatic(cone(1.6, 0.8, { x: hx, y: fl + 1.05, z: hz, sz: 0.85, ry: FACE + FACE }, 4), "ink");
    S.addStatic(ball(0.08, { x: hx, y: fl + 1.9, z: hz }, 6, 4), "graphite");
    block(-0.2, -0.4, 1.3);
    // stepping stones in, a lantern and a little maple
    const steps = [];
    for (let i = 0; i < 4; i++) { const [x, z] = at(-0.1 + (i % 2) * 0.25, 0.9 + i * 0.45); steps.push(cyl(0.2, 0.04, { x, z, ry: i }, 8)); }
    S.addStatic(merge(steps), "stone");
    const [lx, lz] = at(1.4, 0.6); toro(S, lx, lz, 0.8); block(1.4, 0.6, 0.3); glow(ctx, [lx, lz], 0.8, 0.9);
    const [mx, mz] = at(-1.9, 1.0); S.addStatic(cyl(0.06, 0.6, { x: mx, z: mz }, 6), "bark");
    S.addStatic(merge([ball(0.5, { x: mx, y: 0.9, z: mz, sy: 0.7 }, 9, 6), ball(0.35, { x: mx + 0.25, y: 1.2, z: mz, sy: 0.7 }, 8, 5)]), "red"); block(-1.9, 1.0, 0.3);
    fern(P, ...at(1.9, -1.4), rng);
  },
  cherryBench({ S, P, Tr, at, block, rng }) {
    const [tx, tz] = at(-0.3, -0.8);
    tree(Tr, "blossom", tx, tz, 0.62, rng); block(-0.3, -0.8, 0.5);
    const [bx, bz] = at(0.6, 0.9); bench(S, bx, bz, 0); block(0.6, 0.9, 1.0);
    // fallen petals on the grass under it
    for (let i = 0; i < 40; i++) {
      const t = rng.f() * Math.PI * 2, d = rng.f() * 2.2, [x, z] = at(-0.3 + Math.cos(t) * d, -0.5 + Math.sin(t) * d * 0.8);
      S.stroke("crayon", [x - 0.03, 0.03, z + 0.03, x + 0.03, 0.03, z - 0.03], { width: 0.08, color: rgb(rng.chance(0.5) ? "#f7c4d2" : "#ffffff"), pressure: 1, seed: i, taper: 0.3, order0: 0.6, order1: 0.9 });
    }
    for (const [u, v, r] of [[1.6, -0.6, 0.3], [-1.6, 1.0, 0.22]]) { const [x, z] = at(u, v); boulder(S, x, z, r, rng); block(u, v, r); }
  },
  mossGarden(ctx) {
    const { S, P, at, block, rng } = ctx;
    // soft moss mounds all over, a stepping-stone path through them to a stone basin with its bamboo spout
    const moss = [];
    for (let i = 0; i < 18; i++) {
      const t = rng.f() * Math.PI * 2, d = 0.7 + rng.f() * 1.9, u = Math.cos(t) * d, v = Math.sin(t) * d;
      if (Math.abs(u) < 0.6 && v > -0.6) continue;
      const [x, z] = at(u, v); moss.push(ball(0.3 + rng.f() * 0.3, { x, y: 0, z, sy: 0.3, ry: t }, 9, 5));
    }
    S.addStatic(merge(moss), "moss");
    const steps = [];
    for (let i = 0; i < 5; i++) { const [x, z] = at(i % 2 ? 0.15 : -0.15, 2.3 - i * 0.48); steps.push(cyl(0.22, 0.05, { x, z, sx: 1.2, ry: i }, 8)); }
    S.addStatic(merge(steps), "stone");
    tsukubai(ctx, 0.1, -0.7);
    const [lx, lz] = at(-1.3, -1.1); toro(S, lx, lz, 0.7); block(-1.3, -1.1, 0.3); glow(ctx, [lx, lz], 0.7, 0.8);
    for (const [u, v, r] of [[1.4, -1.0, 0.32], [1.7, 0.6, 0.2]]) { const [x, z] = at(u, v); boulder(S, x, z, r, rng); block(u, v, r); }
    for (const [u, v] of [[-2.2, 0.6], [2.3, -0.3], [-0.6, -2.2]]) fern(P, ...at(u, v), rng);
  },
  inariShrine(ctx) {
    const { S, P, at, block, rng } = ctx;
    S.addStatic(slabShape(disc(at, 1.9), 0.005, 0.03), gravel, { order: [0.1, 0.4] });
    // a little red shrine on a stone plinth at the back, reached through a tunnel of small torii
    const [hx, hz] = at(0, -1.3);
    S.addStatic(box(1.2, 0.3, 1.0, { x: hx, z: hz, ry: FACE }), "stone");
    S.addStatic(box(0.8, 0.7, 0.6, { x: hx, y: 0.3, z: hz, ry: FACE }), "red");
    S.addStatic(gable(0, 0, 0.9, 0.7, 1.0, 0.45, "x", 0.18).rotateY(FACE).translate(hx, 0, hz), "ink");
    { const [x, z] = at(0, -0.99); S.addStatic(boxC(0.4, 0.45, 0.03, { x, y: 0.55, z, ry: FACE }), "card"); glow(ctx, [x, z], 0.6, 0.8); }
    block(0, -1.3, 0.65);
    [[1.7, 1.0], [1.0, 0.95], [0.3, 0.9], [-0.4, 0.85]].forEach(([v, s]) => { torii(S, at, 0, v, s); block(-0.45 * s, v, 0.1); block(0.45 * s, v, 0.1); });
    // two white foxes with red bibs guard the shrine
    for (const d of [-1, 1]) {
      const [x, z] = at(d * 0.9, -0.8);
      S.addStatic(box(0.3, 0.25, 0.3, { x, z, ry: FACE }), "stone");
      S.addStatic(merge([ball(0.14, { x, y: 0.42, z, sy: 1.4 }, 8, 6), ball(0.1, { x, y: 0.66, z }, 8, 6), cone(0.04, 0.12, { x: x - 0.05, y: 0.72, z: z + 0.05 }, 5), cone(0.04, 0.12, { x: x + 0.05, y: 0.72, z: z - 0.05 }, 5)]), "card");
      S.addStatic(cone(0.11, 0.1, { x, y: 0.5, z, rx: Math.PI }, 6), "red");
      block(d * 0.9, -0.8, 0.25);
    }
    for (const [u, v] of [[-2.0, -0.6], [2.0, -0.9], [-1.7, 1.6], [1.8, 1.5]]) fern(P, ...at(u, v), rng);
  },
  wisteria(ctx) {
    const { S, P, at, block, rng } = ctx;
    // a wooden trellis hung with long purple wisteria over a bench
    const posts = [], beams = [];
    for (const [u, v] of [[-1.3, -0.9], [1.3, -0.9], [-1.3, 0.9], [1.3, 0.9]]) { const [x, z] = at(u, v); posts.push(cyl(0.08, 2.1, { x, z }, 6)); block(u, v, 0.15); }
    for (const v of [-0.9, 0.9]) { const [x, z] = at(0, v); beams.push(boxC(3.0, 0.1, 0.1, { x, y: 2.1, z, ry: FACE })); }
    for (let i = 0; i < 6; i++) { const [x, z] = at(-1.25 + i * 0.5, 0); beams.push(boxC(0.07, 0.07, 2.2, { x, y: 2.18, z, ry: FACE })); }
    S.addStatic(merge([...posts, ...beams]), "wood");
    const leaves = [], dark = [], pale = [];
    for (let i = 0; i < 22; i++) {
      const [x, z] = at(-1.4 + rng.f() * 2.8, -1.0 + rng.f() * 2.0);
      if (i < 9) leaves.push(ball(0.35, { x, y: 2.25, z, sy: 0.3, ry: i }, 8, 5));
      (i % 2 ? dark : pale).push(cone(0.1, 0.5 + rng.f() * 0.35, { x, y: 2.1, z, rx: Math.PI }, 6));
    }
    S.addStatic(merge(leaves), "leaf"); S.addStatic(merge(dark), "heather"); S.addStatic(merge(pale), colored("#c9b2f0", "heather"));
    const [bx, bz] = at(0, -0.2); bench(S, bx, bz, 0); block(0, -0.2, 0.9);
    for (let i = 0; i < 30; i++) {
      const [x, z] = at(-1.8 + rng.f() * 3.6, -1.3 + rng.f() * 2.8);
      S.stroke("crayon", [x - 0.03, 0.03, z + 0.03, x + 0.03, 0.03, z - 0.03], { width: 0.07, color: rgb(rng.chance(0.5) ? "#b590ec" : "#e3d6fa"), pressure: 1, seed: i, taper: 0.3, order0: 0.6, order1: 0.9 });
    }
    for (const [u, v] of [[-2.1, 1.3], [2.1, -1.4]]) fern(P, ...at(u, v), rng);
  },
  redBridge({ S, P, at, block, rng }) {
    // a dry stream of grey pebbles running across the cell, a red footbridge arched over it, irises on the banks
    const bed = [];
    for (let i = 0; i <= 12; i++) { const u = -2.7 + i * 0.45; bed.push(at(u, 0.5 + Math.sin(i * 0.8) * 0.15)); }
    for (let i = 12; i >= 0; i--) { const u = -2.7 + i * 0.45; bed.push(at(u, -0.5 + Math.sin(i * 0.8) * 0.15)); }
    S.addStatic(slabShape(bed, 0.005, 0.04), pebbleBed, { order: [0.1, 0.4] });
    const pebbles = [];
    for (let i = 0; i < 26; i++) { const [x, z] = at(-2.5 + rng.f() * 5, (rng.f() - 0.5) * 0.9); pebbles.push(ball(0.06 + rng.f() * 0.06, { x, y: 0.05, z, sy: 0.5, ry: i }, 6, 4)); }
    S.addStatic(merge(pebbles), "stone");
    const [bx, bz] = at(0.3, 0);
    S.addStatic(tf(new THREE.TorusGeometry(1.2, 0.07, 5, 14, Math.PI), { x: bx, y: -0.7, z: bz, ry: -FACE }), "red");
    const deck = [];
    for (let i = 1; i < 9; i++) { const a = i / 9 * Math.PI, [dx, dz] = at(0.3, Math.cos(a) * 1.2); deck.push(boxC(0.25, 0.05, 0.6, { x: dx, y: Math.sin(a) * 1.2 - 0.66, z: dz, ry: -FACE, rz: a - Math.PI / 2 })); }
    S.addStatic(merge(deck), "plank");
    block(0.3, 0, 1.0);
    for (const [u, v, r] of [[-1.6, -0.9, 0.35], [1.8, 0.9, 0.3], [-2.2, 0.9, 0.22]]) { const [x, z] = at(u, v); boulder(S, x, z, r, rng); block(u, v, r); }
    for (let k = 0; k < 7; k++) { const [x, z] = at(-2.3 + k * 0.75, k % 2 ? 0.75 : -0.75); wildflower(P, x, z, 0.45 + rng.f() * 0.2, k % 3 ? "#7b55dc" : "#b590ec", rng); }
  },
  bonsaiStands({ S, P, at, block, rng }) {
    S.addStatic(slabShape(disc(at, 1.9), 0.005, 0.03), gravel, { order: [0.1, 0.4] });
    rake(S, at, 1.5, 1.3, 0.3, 11);
    // a bamboo screen behind three bonsai on wooden stands of different heights
    const slats = [];
    for (let i = 0; i < 14; i++) { const [x, z] = at(-1.6 + i * 0.25, -1.5); slats.push(cyl(0.05, 1.4, { x, z }, 5)); }
    { const [x, z] = at(0, -1.5); slats.push(boxC(3.6, 0.06, 0.06, { x, y: 1.1, z, ry: FACE })); }
    S.addStatic(merge(slats), "kraft"); block(0, -1.5, 0.3);
    for (const [u, v, h, s] of [[-1.0, -0.4, 0.7, 1.2], [0.1, -0.6, 0.45, 1.0], [1.1, -0.3, 0.9, 0.9]]) {
      const [x, z] = at(u, v);
      S.addStatic(merge([box(0.55, 0.06, 0.45, { x, y: h - 0.06, z, ry: FACE }), ...[-1, 1].map(d => box(0.05, h - 0.06, 0.4, { x: x + d * 0.2, z: z - d * 0.2, ry: FACE }))]), "wood");
      bonsai(S, x, z, h, s, rng); block(u, v, 0.35);
    }
    for (const [u, v] of [[-2.0, 1.0], [2.0, 1.1]]) fern(P, ...at(u, v), rng);
  },
};

// ------------------------------------------------------------------------------ props for the cells' free corners
const props = [
  (ctx) => { const { S, x, z, block } = ctx; toro(S, x, z, 0.55); block(0, 0, 0.25); glow(ctx, [x, z], 0.55, 0.6); },
  ({ S, P, at, block, rng }) => {
    const [x, z] = at(0, 0); boulder(S, x, z, 0.4, rng); block(0, 0, 0.4);
    S.addStatic(ball(0.28, { x, y: 0.28, z, sy: 0.35 }, 8, 5), "moss");
    fern(P, ...at(0.5, 0.4), rng);
  },
  ({ Tr, at, block, rng }) => { grove(Tr, at, 0, 0, 0.35, 5, rng, 1.0); block(0, 0, 0.4); },
  ({ S, at, rng }) => {
    const grey = [], white = [];
    for (let i = 0; i < 9; i++) { const [x, z] = at((rng.f() - 0.5) * 1.3, (rng.f() - 0.5) * 1.1); (i % 3 ? grey : white).push(ball(0.08 + rng.f() * 0.07, { x, y: 0.04, z, sy: 0.45, ry: i }, 7, 4)); }
    S.addStatic(merge(grey), "stone"); S.addStatic(merge(white), "card");
  },
  ({ S, x, z, block, rng }) => { bonsai(S, x, z, 0, 1.1, rng); block(0, 0, 0.3); },
  (ctx) => {
    const { S, at, block } = ctx, [x, z] = at(0, 0);
    S.addStatic(cyl(0.025, 0.9, { x, z }, 5), "bark");
    S.addStatic(merge([ball(0.15, { x, y: 1.0, z, sy: 1.3 }, 8, 6)]), "card");
    S.addStatic(merge([cyl(0.08, 0.04, { x, y: 1.17, z }, 8), cyl(0.08, 0.04, { x, y: 0.81, z }, 8)]), "ink");
    glow(ctx, [x, z], 1.0, 0.6); block(0, 0, 0.12);
  },
  ({ S, at, block, rng }) => {
    S.addStatic(slabShape(disc(at, 0.85), 0.005, 0.03), gravel, { order: [0.1, 0.4] });
    const [x, z] = at(0.1, -0.1); boulder(S, x, z, 0.25, rng); block(0.1, -0.1, 0.25);
    for (const r of [0.45, 0.65]) {
      const ring = [];
      for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI * 2, [px, pz] = at(0.1 + Math.cos(a) * r, -0.1 + Math.sin(a) * r); ring.push(px, 0.04, pz); }
      S.stroke("pencil", ring, { width: 0.02, color: rgb("soft"), pressure: 0.45, seed: r * 10, taper: 0.5, order0: 0.2, order1: 0.5 });
    }
  },
  ({ S, at, block, rng }) => {
    const [x, z] = at(0, 0);
    S.addStatic(merge([ball(0.45, { x, y: 0.3, z, sy: 0.7 }, 9, 6), ball(0.3, { x: x + 0.35, y: 0.22, z: z + 0.1, sy: 0.7 }, 8, 5)]), "foliage");
    for (let i = 0; i < 16; i++) {
      const a = rng.f() * Math.PI * 2, d = rng.f() * 0.45, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, py = 0.45 + rng.f() * 0.15;
      S.stroke("crayon", [px - 0.03, py, pz + 0.03, px + 0.03, py + 0.01, pz - 0.03], { width: 0.09, color: rgb(i % 3 ? "#f26a9b" : "#ffffff"), pressure: 1, seed: i, taper: 0.3, order0: 0.6, order1: 0.95 });
    }
    block(0, 0, 0.5);
  },
  (ctx) => { tsukubai(ctx, 0.2, 0, 0.75); },
];

// ------------------------------------------------------------------------------ whole countryside lots
const features = {
  bambooForest(ctx) {
    const { S, Tr, P, at, block, rng } = ctx, k = ((ctx.room ?? 5) - 0.3) / 4.6;
    // groves of bamboo either side of a stepping-stone path winding through
    for (const [u, v, r] of [[-2.4, -1.8, 1.4], [2.2, -2.2, 1.3], [-2.1, 2.0, 1.2], [2.5, 1.5, 1.2], [-0.2, -3.4, 0.9]]) {
      grove(Tr, at, u * k, v * k, r * k, 11, rng); block(u * k, v * k, r * k);
    }
    const steps = [];
    for (let i = 0; i < 10; i++) { const v = (4.2 - i * 0.85) * k, [x, z] = at(Math.sin(i * 0.9) * 0.5 * k, v); steps.push(cyl(0.24, 0.05, { x, z, sx: 1.2, ry: i }, 8)); }
    S.addStatic(merge(steps), "stone");
    const [lx, lz] = at(0.9 * k, 0.2); toro(S, lx, lz, 0.8); block(0.9 * k, 0.2, 0.3); glow(ctx, [lx, lz], 0.8, 0.9);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, [x, z] = at(Math.cos(a) * 3.9 * k, Math.sin(a) * 3.9 * k); fern(P, x, z, rng); }
  },
  riceTerrace(ctx) {
    const { S, P, at, block, rng } = ctx, k = ((ctx.room ?? 5) - 0.3) / 4.6;
    // three paddies stepping up a low hill, each a sheet of water planted in rows, a straw hut on the top
    const levels = [[4.3, 3.8, 0, 0.25], [3.2, 2.8, -0.4, 0.5], [2.1, 1.8, -0.8, 0.75]];
    for (const [ru, rv, dv, h] of levels) {
      const ring = (f) => Array.from({ length: 22 }, (_, i) => { const t = i / 22 * Math.PI * 2; return at(Math.cos(t) * ru * k * f, dv * k + Math.sin(t) * rv * k * f); });
      S.addStatic(slabShape(ring(1), 0, h), earth, { order: [0.1, 0.4] });
      S.addStatic(slabShape(ring(0.93), h, 0.02), water, { order: [0.2, 0.5] });
      const n = Math.round(ru * 9);
      for (let i = 0; i < n; i++) {
        const t = i / n * Math.PI * 2, f = 0.8 + (i % 3) * 0.04, [x, z] = at(Math.cos(t) * ru * k * f, dv * k + Math.sin(t) * rv * k * f);
        grassClump(P, x, z, 0.3, rng, h);
      }
    }
    const [hx, hz] = at(0, -0.8 * k), top = 0.77;
    S.addStatic(box(0.8, 0.6, 0.7, { x: hx, y: top, z: hz, ry: FACE }), "kraft");
    S.addStatic(cone(0.75, 0.6, { x: hx, y: top + 0.6, z: hz, ry: 0 }, 4), "butter");
    block(0, -0.4 * k, 3.4 * k);
    // a scarecrow at the foot
    const [sx, sz] = at(2.8 * k, 2.4 * k);
    S.addStatic(merge([cyl(0.03, 1.3, { x: sx, z: sz }, 5), boxC(0.8, 0.04, 0.04, { x: sx, y: 1.0, z: sz, ry: FACE })]), "wood");
    S.addStatic(cone(0.3, 0.2, { x: sx, y: 1.3, z: sz }, 8), "butter");
  },
  karesansui({ S, P, at, block, rng, room }) {
    const k = ((room ?? 5) - 0.3) / 4.6, W = 3.2 * k, D = 2.6 * k;
    // a great raked-gravel garden in a wooden kerb, rock islands in moss rings, and a veranda to sit and look
    S.addStatic(slabShape([[-W, -D], [W, -D], [W, D], [-W, D]].map(([u, v]) => at(u, v)), 0.005, 0.06), gravel, { order: [0.1, 0.4] });
    const kerb = [];
    for (const [u, v, w, d] of [[0, -D, 2 * W, 0.1], [0, D, 2 * W, 0.1], [-W, 0, 0.1, 2 * D], [W, 0, 0.1, 2 * D]]) { const [x, z] = at(u, v); kerb.push(boxC(w, 0.14, d, { x, y: 0.07, z, ry: FACE })); }
    S.addStatic(merge(kerb), "wood");
    rake(S, at, W - 0.1, D - 0.1, 0.24, 5);
    const moss = [];
    for (const [u, v, r] of [[-1.8, -1.2, 0.6], [-1.2, -0.9, 0.35], [0.6, 0.4, 0.5], [1.9, -1.3, 0.4], [-0.6, 1.4, 0.3], [2.2, 1.2, 0.3]]) {
      const [x, z] = at(u * k, v * k); boulder(S, x, z, r, rng); block(u * k, v * k, r);
      moss.push(ball(r + 0.15, { x, y: 0.05, z, sy: 0.25 }, 10, 5));
      const ring = [];
      for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2, [px, pz] = at(u * k + Math.cos(a) * (r + 0.45), v * k + Math.sin(a) * (r + 0.45)); ring.push(px, 0.075, pz); }
      S.stroke("pencil", ring, { width: 0.02, color: rgb("soft"), pressure: 0.45, seed: u * 9 + v, taper: 0.5, order0: 0.2, order1: 0.5 });
    }
    S.addStatic(merge(moss), "moss");
    const [vx, vz] = at(0, D + 0.7);
    S.addStatic(box(3.0 * k, 0.35, 0.8, { x: vx, z: vz, ry: FACE }), "plank"); block(0, D + 0.7, 0.6);
    for (const [u, v] of [[-W - 0.6, -D], [W + 0.5, -D + 0.4], [-W - 0.5, D]]) fern(P, ...at(u, v), rng);
  },
  shrineHill(ctx) {
    const { S, Tr, at, block, rng } = ctx, k = ((ctx.room ?? 5) - 0.3) / 4.6, R = 3.0 * k, H0 = 1.05, cv = -0.6 * k;
    // a grassy hill climbed by stone steps through red torii to a shrine on the top, pines round the back
    const [mx, mz] = at(0, cv);
    S.addStatic(ball(R, { x: mx, y: 0, z: mz, sy: H0 / R }, 18, 8), "grass");
    const hy = (v) => H0 * Math.sqrt(Math.max(0, 1 - ((v - cv) / R) ** 2));
    const steps = [];
    for (let v = R + cv + 0.2; v > cv + 0.6; v -= 0.4) { const [x, z] = at(0, v); steps.push(box(0.8, 0.08, 0.35, { x, y: hy(v) - 0.02, z, ry: FACE })); }
    S.addStatic(merge(steps), "stone");
    for (const v of [R + cv - 0.2, R + cv - 1.1, R + cv - 2.0]) torii(S, at, 0, v, 1.0, hy(v));
    const [hx, hz] = at(0, cv - 0.1), top = H0;
    S.addStatic(box(0.9, 0.6, 0.7, { x: hx, y: top - 0.1, z: hz, ry: FACE }), "red");
    S.addStatic(gable(0, 0, 1.0, 0.8, top + 0.5, 0.45, "x", 0.2).rotateY(FACE).translate(hx, 0, hz), "ink");
    glow(ctx, at(0, cv + 0.3), top + 0.3, 1.0);
    block(0, cv, R);
    for (const d of [-1, 1]) { const [x, z] = at(d * 0.9, R + cv + 0.6); toro(S, x, z, 0.8); block(d * 0.9, R + cv + 0.6, 0.3); glow(ctx, [x, z], 0.8, 0.8); }
    for (const [u, v, kind] of [[-2.6, -2.6, "pine"], [2.4, -2.9, "pine"], [-3.4, 0.2, "blossom"], [3.3, -0.4, "blossom"]]) { const [x, z] = at(u * k, v * k); tree(Tr, kind, x, z, 0.55, rng); block(u * k, v * k, 0.6); }
  },
};

// A five-storey pagoda, red posts under dark swept eaves, with a lantern in the team's colour hanging from the
// eaves for every few thanks.
function centre(T, { colour, thanks, g, rng }) {
  const glows = T.glows;
  T.addStatic(box(3.0, 0.35, 3.0, { ry: FACE }), "stone");
  const walls = [], roofs = [], rails = [];
  let y = 0.35;
  const eaves = [];
  for (let i = 0; i < 5; i++) {
    const w = (2.0 - i * 0.28) * g, h = (1.15 - i * 0.08) * g, r = (2.0 - i * 0.26) * g;
    walls.push(box(w, h, w, { y, ry: FACE }));
    rails.push(box(w + 0.16, 0.12, w + 0.16, { y: y + h * 0.28, ry: FACE }));
    y += h;
    roofs.push(cone(r, 0.55 * g, { y: y - 0.05, ry: 0 }, 4), cyl(r * 0.72, 0.08, { y: y - 0.05 }, 4));
    eaves.push([r * 0.92, y]);
    y += 0.2 * g;
  }
  T.addStatic(merge(walls), "red");
  T.addStatic(merge(rails), "bark");
  T.addStatic(merge(roofs), "ink");
  // the spire: rings on a pole, a jewel at the top
  const spire = [cyl(0.06, 1.5 * g, { y }, 6)];
  for (let k = 0; k < 5; k++) spire.push(cyl(0.18 - k * 0.02, 0.06, { y: y + 0.25 + k * 0.2 * g }, 8));
  T.addStatic(merge(spire), "mustard");
  T.addStatic(ball(0.16, { y: y + 1.55 * g }, 8, 6), "mustard");
  // lanterns in the team's colour from each eave's corners, more as the thanks come in
  const lantern = { solid: { color: colour, shade: 0, fill: 0.96, lit: 0.95, deep: 0.1, flat: 0 }, fill: null, line: { color: "graphite", width: 0.05, pressure: 0.9, over: 0, overSd: 0.01, again: 0 } };
  const n = Math.min(20, 4 + Math.floor(thanks / 4)), lamps = [];
  for (let i = 0; i < n; i++) {
    const [r, ey] = eaves[i % 5], a = ((Math.floor(i / 5) + i % 5) % 4) * Math.PI / 2;
    const px = Math.cos(a) * r, pz = Math.sin(a) * r, ly = ey - 0.45;
    T.stroke("pencil", [px, ey - 0.05, pz, px, ly + 0.15, pz], { width: 0.02, color: rgb("graphite"), pressure: 0.9, seed: i, taper: 0.2, order0: 0.5, order1: 0.7 });
    lamps.push(ball(0.15, { x: px, y: ly, z: pz, sy: 1.3 }, 8, 6));
    glows.push([px, ly, pz, 1.0]);
  }
  T.addStatic(merge(lamps), lantern);
  // a ring of moss and team-coloured azaleas round the plinth
  const bushes = [], blooms = [], light = rgb(mixHex(colour, "#ffffff", 0.4));
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.2; bushes.push(ball(0.38, { x: Math.cos(a) * 2.5, y: 0.2, z: Math.sin(a) * 2.5, sy: 0.6 }, 9, 6)); }
  T.addStatic(merge(bushes), "foliage");
  for (let i = 0; i < 24 + Math.min(40, thanks); i++) {
    const a = rng.f() * Math.PI * 2, d = 2.5 + (rng.f() - 0.5) * 0.6, px = Math.cos(a) * d, pz = Math.sin(a) * d;
    T.stroke("crayon", [px - 0.04, 0.4, pz + 0.04, px + 0.04, 0.42, pz - 0.04], { width: 0.12, color: i % 3 ? rgb(colour) : light, pressure: 1, seed: i, taper: 0.3, order0: 0.6, order1: 0.95 });
  }
}

export const ZEN_KIT: Kit = { scenes, centre, dressing: false, props, features };
