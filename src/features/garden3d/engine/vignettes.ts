/* eslint-disable */
// @ts-nocheck
// The little scenes on bare lawn cells and beside the smaller countryside props (which gets which: ../vignettes).
// Drawn into the island's own sheets, so they add no draw calls. Each is made within VIGNETTE_BASE_R, then grown
// about its middle.
import { rgb } from "./palette";
import { RNG } from "./rng";
import { ball, box, cone, cyl, merge, slabShape } from "./kit";
import { VIGNETTE_SCALE } from "../vignettes";
import { WILD_HEX, bench, boulder, fern, grassClump, mushroom, picnic, tree, wildflower } from "./scenery";
import { buildBirdbath, buildGnome, buildTool } from "./props";
import { emptyLights } from "./light-layout";

const H = Math.SQRT1_2;
const FACE = Math.PI / 4;                 // turns a thing's +x to picture right and its +z to the camera

// each gets: the island's solid, plant and tree sheets, a seeded rng, `at(u, v)` (u metres to picture right, v
// toward the camera, from the cell's middle) and `block(u, v, r)` for what the animals walk round
const patch = (S, at, style, r, rng) => {
  const pts = [];
  for (let i = 0; i < 20; i++) { const t = i / 20 * Math.PI * 2, k = r * (0.9 + rng.f() * 0.1); const [x, z] = at(Math.cos(t) * k, Math.sin(t) * k); pts.push([x, z]); }
  S.addStatic(slabShape(pts, 0.005, 0.02), style, { order: [0.1, 0.4] });
};
// a clump of one colour of wildflower every so often between two radii
const flowers = (P, at, n, from, to, cols, rng, hMax = 0.6) => {
  for (let k = 0; k < n; k++) {
    const t = rng.f() * Math.PI * 2, d = from + rng.f() * (to - from), hex = rng.pick(cols);
    for (let j = 0; j < 4; j++) { const [x, z] = at(Math.cos(t) * d + (rng.f() - 0.5) * 0.5, Math.sin(t) * d + (rng.f() - 0.5) * 0.5); wildflower(P, x, z, 0.3 + rng.f() * (hMax - 0.3), hex, rng); }
  }
};
// a log or roll lying down, its axis along world x so one cut end faces us
const log = (S, x, y, z, r, len, style = 'wood') => {
  S.addStatic(cyl(r, len, { x: x + len / 2, y, z, rz: Math.PI / 2 }, 10), style);
  S.addStatic(cyl(r * 0.72, 0.03, { x: x + len / 2 + 0.03, y, z, rz: Math.PI / 2 }, 10), 'oat');
};

const BUILD = {
  // the two accents for calm cells
  rocks({ S, P, at, block, rng }) {
    for (const [u, v, r] of [[-0.3, -0.2, 0.75], [0.8, 0.3, 0.5], [-1.2, 0.6, 0.38], [0.3, 1.0, 0.26], [0.6, -0.9, 0.34]]) { const [x, z] = at(u, v); boulder(S, x, z, r, rng); block(u, v, r); }
    for (const [u, v] of [[-1.3, -0.5], [1.4, -0.3], [-0.4, 1.2]]) { const [x, z] = at(u, v); fern(P, x, z, rng); }
    for (let i = 0; i < 9; i++) { const t = i / 9 * Math.PI * 2, [x, z] = at(Math.cos(t) * 1.9, Math.sin(t) * 1.7); grassClump(P, x, z, 0.35 + rng.f() * 0.25, rng); }
  },
  flowerPatch({ P, at, rng }) {
    flowers(P, at, 22, 0, 1.9, [rng.pick(WILD_HEX), rng.pick(WILD_HEX)], rng, 0.7);
  },
  wildflowers({ S, P, at, block, rng }) {
    flowers(P, at, 34, 0, 2.4, WILD_HEX, rng, 0.85);
    for (let i = 0; i < 4; i++) { const [x, z] = at((i % 2 ? 1 : -1) * (0.6 + rng.f() * 1.4), (i < 2 ? -1 : 1) * (0.5 + rng.f())); fern(P, x, z, rng); }
    for (const [u, v, r] of [[-1.3, 0.9, 0.34], [-0.8, 1.25, 0.2]]) { const [x, z] = at(u, v); boulder(S, x, z, r, rng); block(u, v, r); }
  },
  picnic({ S, P, x, z, at, block, rng }) {
    picnic(S, x, z, rng);
    block(0.5, 0, 0.6);
    flowers(P, at, 9, 1.9, 2.6, ['#ffffff', '#ffd640', '#f79cb3'], rng);
  },
  bench({ S, P, Tr, at, block, rng }) {
    const [tx, tz] = at(-0.4, -1.1), [bx, bz] = at(0.5, 0.9);
    tree(Tr, rng.pick(['blossom', 'round']), tx, tz, 0.62, rng); block(-0.4, -1.1, 0.5);
    bench(S, bx, bz, 0); block(0.5, 0.9, 1.0);
    flowers(P, at, 8, 1.7, 2.6, WILD_HEX, rng);
  },
  birdbath({ S, P, x, z, at, block, rng }) {
    patch(S, at, 'cobble', 1.5, rng);
    buildBirdbath(S, x, z, 1.7); block(0, 0, 0.75);
    // somebody come for a drink, on the rim
    const [bx, bz] = at(0.6, 0.1);
    S.addStatic(merge([ball(0.17, { x: bx, y: 1.38, z: bz, sy: 0.85 }, 10, 7), ball(0.11, { x: bx - 0.11, y: 1.55, z: bz + 0.11 }, 8, 6)]), 'bay');
    S.addStatic(cone(0.035, 0.12, { x: bx - 0.19, y: 1.54, z: bz + 0.19, rx: Math.PI / 2, ry: -FACE }, 6), 'mustard');
    flowers(P, at, 22, 1.7, 2.4, ['#b590ec', '#ffffff', '#4b80e6', '#f79cb3'], rng);
  },
  pumpkins({ S, P, x, z, at, block, rng }) {
    const [sx, sz] = at(0, -0.3);
    S.addStatic(box(4.2, 0.06, 2.8, { x: sx, z: sz, ry: FACE }), 'bedsoil', { order: [0.1, 0.4] });
    const orange = [], gold = [], stems = [], leaves = [];
    for (let row = 0; row < 3; row++) for (let i = 0; i < 4; i++) {
      const u = -1.55 + i * 1.03 + (rng.f() - 0.5) * 0.25, v = -1.25 + row * 0.95 + (rng.f() - 0.5) * 0.15;
      const [px, pz] = at(u, v), s = 0.22 + rng.f() * 0.14;
      (rng.chance(0.7) ? orange : gold).push(ball(s, { x: px, y: 0.06 + s * 0.6, z: pz, sy: 0.72 }, 10, 7));
      stems.push(cyl(0.035, 0.16, { x: px, y: 0.06 + s * 1.25, z: pz, rz: 0.3 }, 6));
      for (let k = 0; k < 2; k++) { const [lx, lz] = at(u + (k ? 0.36 : -0.34), v - 0.2 + rng.f() * 0.3); leaves.push(ball(0.17, { x: lx, y: 0.1, z: lz, sy: 0.45, ry: rng.f() * 3 }, 7, 5)); }
    }
    for (const [geos, style] of [[orange, 'clay'], [gold, 'mustard'], [stems, 'moss'], [leaves, 'foliage']]) if (geos.length) S.addStatic(merge(geos), style);
    block(-1, -0.3, 1.2); block(1, -0.3, 1.2);
    const [wx, wz] = at(0.2, 2.0);
    buildTool(S, { kind: 'wheelbarrow', x: wx, z: wz }); block(0.2, 2.0, 0.6);
    flowers(P, at, 6, 2.2, 2.6, ['#ffd640', '#ff9e1c'], rng);
  },
  hayBales({ S, at, block, rng }) {
    patch(S, at, 'track', 2.6, rng);
    const bale = (u, v, y, turn = 0) => {
      const [x, z] = at(u, v), ry = FACE + turn;
      S.addStatic(box(1.3, 0.62, 0.8, { x, y, z, ry }), 'butter');
      for (const d of [-0.32, 0.32]) S.addStatic(box(0.07, 0.65, 0.83, { x: x + Math.cos(ry) * d, y, z: z - Math.sin(ry) * d, ry }), 'kraft');
    };
    bale(-1.0, -0.5, 0); bale(0.4, -0.7, 0, 0.12); bale(-0.3, -0.6, 0.62, -0.08); bale(1.0, 0.9, 0, -0.7);
    block(-0.3, -0.6, 1.3); block(1.0, 0.9, 0.7);
    // a fork stood in the ground, and straw everywhere
    const [fx, fz] = at(-1.7, 0.8);
    S.addStatic(cyl(0.035, 1.25, { x: fx, y: 0.35, z: fz }, 6), 'wood');
    const tines = [box(0.34, 0.04, 0.04, { x: fx, y: 0.35, z: fz, ry: FACE })];
    for (const d of [-0.15, 0, 0.15]) tines.push(cyl(0.015, 0.36, { x: fx + d * H, z: fz - d * H }, 5));
    S.addStatic(merge(tines), 'graphite');
    for (let i = 0; i < 40; i++) {
      const t = rng.f() * Math.PI * 2, d = 0.6 + rng.f() * 1.9, a = rng.f() * Math.PI, [x, z] = at(Math.cos(t) * d, Math.sin(t) * d);
      S.stroke('crayon', [x, 0.04, z, x + Math.cos(a) * 0.3, 0.05, z + Math.sin(a) * 0.3], { width: 0.045, color: rgb('#d9a63a'), pressure: 1, seed: i, taper: 0.8, order0: 0.6, order1: 0.9 });
    }
  },
  logPile({ S, P, at, block, rng }) {
    patch(S, at, 'track', 2.5, rng);
    const [x, z] = at(-0.6, -0.6), len = 1.7;
    for (const [k, y] of [[4, 0.25], [3, 0.66], [2, 1.07]]) for (let i = 0; i < k; i++) log(S, x, y, z + (i - (k - 1) / 2) * 0.47, 0.23, len);
    block(-0.6, -0.6, 1.2);
    // the chopping block, with the axe left in it
    const [cx, cz] = at(1.2, 0.8);
    S.addStatic(cyl(0.38, 0.55, { x: cx, z: cz }, 12, 0.34), 'bark');
    S.addStatic(cyl(0.3, 0.03, { x: cx, y: 0.55, z: cz }, 12), 'oat');
    S.addStatic(cyl(0.045, 0.95, { x: cx, y: 0.66, z: cz, rz: -0.85 }, 6), 'wood');
    S.addStatic(box(0.14, 0.34, 0.09, { x: cx, y: 0.52, z: cz, rz: -0.85 }), 'graphite');
    block(1.2, 0.8, 0.5);
    const chips = [];
    for (let i = 0; i < 9; i++) { const [px, pz] = at(0.4 + rng.f() * 1.7, 0.4 + rng.f() * 1.3); chips.push(box(0.14, 0.04, 0.07, { x: px, y: 0.02, z: pz, ry: rng.f() * 3 })); }
    S.addStatic(merge(chips), 'oat');
    flowers(P, at, 6, 2.2, 2.6, ['#ffffff', '#ffd640'], rng);
  },
  firePit({ S, x, z, at, block, rng, lights, scale }) {
    patch(S, at, 'track', 2.6, rng);
    S.addStatic(cyl(0.72, 0.04, { x, y: 0.02, z }, 16), 'graphite');
    const stones = [];
    for (let i = 0; i < 11; i++) { const t = i / 11 * Math.PI * 2; stones.push(ball(0.2 + rng.f() * 0.05, { x: x + Math.cos(t) * 0.82, y: 0.12, z: z + Math.sin(t) * 0.82, sy: 0.7 }, 8, 6)); }
    S.addStatic(merge(stones), 'stone');
    S.addStatic(merge([0, 1, 2].map(i => cyl(0.09, 1.0, { x, y: 0.05, z, rz: 0.75, ry: i * 2.1 }, 7))), 'bark');
    lights.fires.push([x, 0.08 * scale, z, scale]);
    block(0, 0, 1.0);
    for (const [u, v] of [[-1.7, -0.2], [0.5, -1.8]]) { const [px, pz] = at(u, v); log(S, px, 0.26, pz, 0.26, 1.3); block(u, v, 0.6); }
    const [px, pz] = at(1.7, 0.7);
    S.addStatic(cyl(0.3, 0.42, { x: px, z: pz }, 12, 0.27), 'bark'); S.addStatic(cyl(0.23, 0.03, { x: px, y: 0.42, z: pz }, 12), 'oat'); block(1.7, 0.7, 0.35);
  },
  gnomes({ S, P, at, block, rng }) {
    // a ring of mushrooms, and the gnomes meeting inside it
    for (let i = 0; i < 11; i++) { const t = i / 11 * Math.PI * 2, [x, z] = at(Math.cos(t) * 2.2, Math.sin(t) * 2.2); mushroom(S, x, z, 1.5 + rng.f() * 0.8, i % 4 === 3 ? 'butter' : 'red'); block(Math.cos(t) * 2.2, Math.sin(t) * 2.2, 0.25); }
    for (const [u, v, s, coat, hat] of [[-0.9, 0.1, 1.9, 'bay', 'red'], [0.1, -0.7, 2.2, 'sage', 'mustard'], [0.95, 0.2, 1.7, 'mustard', 'red'], [0, 0.85, 1.4, 'heather', 'bay']]) {
      const [x, z] = at(u, v);
      buildGnome(S, x, z, s, coat, hat); block(u, v, 0.35);
    }
    flowers(P, at, 6, 1.2, 1.7, ['#ffffff', '#f79cb3'], rng, 0.45);
  },
  orchard({ S, P, Tr, at, block, rng }) {
    for (const [u, v] of [[-1.1, -0.5], [1.1, -0.5], [0, 0.9]]) { const [x, z] = at(u, v); tree(Tr, 'fruit', x, z, 0.55, rng); block(u, v, 0.3); }
    const [cx, cz] = at(1.7, 1.3);
    S.addStatic(box(0.7, 0.36, 0.5, { x: cx, z: cz, ry: FACE }), 'wood');
    const apples = [];
    for (let k = 0; k < 5; k++) { const [x, z] = at(1.5 + (k % 3) * 0.2, 1.24 + (k > 2 ? 0.14 : 0)); apples.push(ball(0.11, { x, y: 0.42, z }, 8, 6)); }
    S.addStatic(merge(apples), 'red');
    block(1.7, 1.3, 0.45);
    flowers(P, at, 6, 1.9, 2.6, ['#ffffff', '#f79cb3'], rng, 0.45);
  },
};

// everything a builder draws into a sheet, k times as big about (x, z)
const grown = (S, x, z, k) => {
  const points = pts => pts.map((v, i) => (i % 3 === 0 ? x + (v - x) * k : i % 3 === 2 ? z + (v - z) * k : v * k));
  return {
    addStatic: (geo, style, opts) => S.addStatic(geo.translate(-x, 0, -z).scale(k, k, k).translate(x, 0, z), style, opts),
    stroke: (tool, pts, o) => S.stroke(tool, points(pts), { ...o, width: o.width * k }),
    addWire: (pts, style, opts) => S.addWire(pts.map(points), style, opts),
    tris: (pts, colour, surf) => S.tris(points(pts), colour, surf),
  };
};

/** Draws one vignette with its middle at (x, z), `k` times the size its builder was written for. */
function buildVignette(kind, sheets, x, z, k = VIGNETTE_SCALE, kit = null) {
  drawScene(kit?.scenes[kind] ?? BUILD[kind], sheets, x, z, k);
}

/** Runs any scene, prop or feature builder at (x, z), grown k times; `more` joins its context (a feature's room). */
function drawScene(build, { S, P, Tr, block, lights = emptyLights() }, x, z, k = 1, more = {}) {
  const at = (u, v) => [x + (u + v) * H, z + (v - u) * H];
  build({
    S: grown(S, x, z, k), P: grown(P, x, z, k), Tr: grown(Tr, x, z, k), x, z, at, lights, scale: k,
    block: (u, v, r) => block(...at(u * k, v * k), r * k),
    rng: new RNG(`vignette-art:${x},${z}`),
    ...more,
  });
}

/**
 * Dresses the corners of a cell round what stands in its middle: stepping stones in from the front, a run of
 * fence along one back edge, and a bush among flowers in each of the other corners. `take` keeps the scatter off.
 */
function buildDressing({ S, P, take, lights }, x, z, rng) {
  const E = 4.6;
  const stones = [];
  for (let i = 0; i < 4; i++) {
    const d = 5.3 - i * 0.55, side = i % 2 ? 0.16 : -0.16;
    stones.push(cyl(0.34, 0.05, { x: x + d + side, z: z + d - side, sx: 1.15, ry: rng.f() * 3 }, 9));
  }
  S.addStatic(merge(stones), 'stone');
  take(x + E, z + E, 0.9, 0);
  const alongX = rng.chance(0.5);
  for (const t of [-2.1, -0.7, 0.7, 2.1]) {
    const u = alongX ? x + t : x - 5.4, v = alongX ? z - 5.4 : z + t;
    buildTool(S, { kind: 'fence', x: u, z: v, turn: !alongX }, lights.bulbs);
    take(u, v, 0.45);
  }
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1]]) {
    const u = x + sx * E, v = z + sz * E, r = 0.45 + rng.f() * 0.12;
    S.addStatic(ball(r, { x: u, y: r * 0.7, z: v, sy: 0.8 }, 10, 6), 'foliage');
    const hex = rng.pick(WILD_HEX);
    for (let i = 0; i < 9; i++) wildflower(P, u - sx * rng.f() * 1.5 + (rng.f() - 0.5) * 0.5, v + sz * (rng.f() - 0.5) * 0.9, 0.45 + rng.f() * 0.4, hex, rng);
    take(u, v, r + 0.3);
  }
}

export { BUILD, buildDressing, buildVignette, drawScene, flowers, log, patch };
