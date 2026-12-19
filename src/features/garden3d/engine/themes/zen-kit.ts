/* eslint-disable */
// @ts-nocheck
// The zen island's kit: koi ponds, stone lanterns, bamboo, raked gravel, a tea house and a cherry tree on its
// bare cells, and a five-storey pagoda hung with the team's lanterns in the middle of its square. See ./kits.
import * as THREE from "three";
import { rgb } from "../palette";
import { ball, box, boxC, cone, cyl, merge, slabShape, tf } from "../kit";
import { colored, STYLES } from "../styles";
import { bench, boulder, fern, mixHex, tree } from "../scenery";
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
const glow = ({ x, z, scale, lights }, [px, pz], y, d = 1.2) => lights.glows.push([x + (px - x) * scale, y * scale, z + (pz - z) * scale, d * scale, 1]);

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

export const ZEN_KIT: Kit = { scenes, centre, dressing: false };
