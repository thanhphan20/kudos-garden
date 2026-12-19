/* eslint-disable */
// @ts-nocheck
// Ported from docs/reference/kudos-garden.html, lines 4566-4926.
import * as THREE from "three";
import { rgb } from "./palette";
import { registerStyles } from "./styles";
import { ball, box, clamp, cone, cyl, gable, merge, state } from "./kit";
import { Sheet, toPic } from "./sheet";
import { drawFlower, stageOf } from "./flowers";
import { bench } from "./scenery";
import { hashStr } from "./rng";
import { BED_N, BED_SPOTS, BED_W, LOT, MAX_PLOTS, PATH_W, TILE, lotCells, lotCentre, ringFor } from "../layout";
import { bedRects, lotLayout, ROOM, toolSpots } from "../placement";
import { emptyLights, stringLights } from "./light-layout";
import { PLOT_MILESTONES } from "../unlocks";
import { addSignText, buildSignPost } from "./signs";
import { buildBirdbath, buildGnome, buildPorchLight, buildScarecrow, buildTool } from "./props";

// From 62-ui.js: each giver's dot colour on the stepping stones.
const AV_COLOURS = ['#d9623b', '#4d9a7c', '#6f9fd0', '#c9668a', '#e0aa3c', '#7c9150', '#b9b4d6', '#c2664f'];
const avColour = pid => AV_COLOURS[hashStr(pid || '') % AV_COLOURS.length];

// ---- 30-plot.js
// =====================================================================================================
// A person's patch: one lot with up to four plots on it. Each plot is a raised wooden bed of tilled earth and the
// flowers growing in it. The first plot sits in the middle of the lot; when it fills, a second is dug beside it
// and the first slides over to make room. A bed is drawn once; its flowers are redrawn when one is planted or
// grows a stage, and a new or growing flower (or a new plot) draws itself in where everyone can see.
// =====================================================================================================
const BED_Y = 0.45;                 // the height of the soil in a bed

const lookKey = s => `${s.kind}|${s.petal}|${s.accent}|${s.center}|${s.height}|${s.leaves}|${s.variant}|${s.golden ? 1 : 0}`;

class Bed {
  constructor(plot, index, at, animate) {
    this.plot = plot; this.index = index;
    this.group = new THREE.Group();
    this.group.matrixAutoUpdate = true;
    this.pos = at.slice(); this.goal = at.slice();
    this.group.position.set(at[0], 0, at[1]);
    plot.group.add(this.group);
    this.flowers = null;                // the settled flowers
    this.fresh = [];                    // flowers drawing themselves in: { sheet, t, centre }
    this.drawn = new Map();             // flower id -> what was drawn
    this.heads = [];                    // for pointing, in this bed's own space
    const S = new Sheet('bed:' + plot.pid + ':' + index, { sweep: true });
    const w = BED_W, t = 0.15;
    S.addStatic(merge([
      box(w, BED_Y, t, { z: -w / 2 + t / 2 }), box(w, BED_Y, t, { z: w / 2 - t / 2 }),
      box(t, BED_Y, w - 2 * t, { x: -w / 2 + t / 2 }), box(t, BED_Y, w - 2 * t, { x: w / 2 - t / 2 }),
    ]), 'plank', { order: [0, 0.3] });
    const posts = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) posts.push(box(0.2, BED_Y + 0.12, 0.2, { x: sx * (w / 2 - 0.05), z: sz * (w / 2 - 0.05) }));
    S.addStatic(merge(posts), 'wood', { order: [0.05, 0.3] });
    S.addStatic(box(w - 2 * t, 0.02, w - 2 * t, { y: BED_Y - 0.04 }), 'bedsoil', { order: [0.1, 0.4] });
    S.finish();
    S.setReveal(1);
    this.group.add(S.group);
    this.sheet = S;
    // a new plot dug while the garden is open draws itself in
    this.dig = animate ? { t: -0.1 } : null;
    if (this.dig) S.setReveal(0, this.sweepCentre());
  }
  sweepCentre() {
    const p = this.plot.group.localToWorld(new THREE.Vector3(this.pos[0], 0.3, this.pos[1]));
    const [px, py] = toPic(p.x, p.y, p.z);
    return [px, py, BED_W * 1.1];
  }

  // flowers: [{ id, qx, qy, spec, at }]
  setFlowers(flowers, now, animate) {
    const want = new Map();
    for (const f of flowers) want.set(f.id, { f, look: lookKey(f.spec), stage: stageOf(now - f.at) });
    let changed = want.size !== this.drawn.size;
    const fresh = [];
    for (const [id, w] of want) {
      const d = this.drawn.get(id);
      if (!d || d.look !== w.look || d.stage !== w.stage || d.qx !== w.f.qx || d.qy !== w.f.qy) {
        changed = true;
        if (animate && (!d || (d.look === w.look && w.stage > d.stage))) fresh.push(id);
      }
    }
    if (!changed) return 0;
    const settled = [], drawing = [];
    for (const [id, w] of want) (fresh.includes(id) ? drawing : settled).push(w);
    if (this.flowers) this.flowers.dispose();
    for (const fr of this.fresh) fr.sheet.dispose();
    this.fresh = [];
    this.heads = [];
    this.flowers = this.draw(settled, 'settled', true);
    if (this.flowers) { this.flowers.setReveal(1); this.group.add(this.flowers.group); }
    if (drawing.length) {
      const S = this.draw(drawing, 'fresh:' + now, true);
      if (S) {
        this.group.add(S.group);
        const g = this.plot.group.position;
        const c = new THREE.Vector3();
        let n = 0;
        for (const w of drawing) { const h = this.heads.find(x => x.id === w.f.id); if (h) { c.add(new THREE.Vector3(...h.p)); n++; } }
        if (n) c.divideScalar(n);
        const [px, py] = toPic(c.x + g.x + this.pos[0], c.y, c.z + g.z + this.pos[1]);
        const centre = [px, py + 0.4, 1.6];
        S.setReveal(0, centre);
        this.fresh.push({ sheet: S, t: -0.15 - Math.random() * 0.2, centre });
      }
    }
    this.drawn = new Map([...want].map(([id, w]) => [id, { look: w.look, stage: w.stage, qx: w.f.qx, qy: w.f.qy }]));
    return drawing.length;
  }

  draw(list, tag, sweep) {
    if (!list.length) return null;
    const S = new Sheet('flowers:' + this.plot.pid + ':' + this.index + ':' + tag, { sweep, capacity: 2048 + list.length * 160, sway: { base: BED_Y - 0.03, amp: 1 } });
    // back to front, so heads overlap the way they would
    list.sort((p, q) => (p.f.qx + p.f.qy) - (q.f.qx + q.f.qy));
    for (const w of list) {
      const r = drawFlower(S, w.f.spec, [w.f.qx * TILE / 4, BED_Y - 0.02, w.f.qy * TILE / 4], w.stage, w.f.id);
      this.heads.push({ id: w.f.id, p: r.head, r: r.r, stage: w.stage });
    }
    return S.finish();
  }

  update(dt) {
    let busy = false;
    const dx = this.goal[0] - this.pos[0], dz = this.goal[1] - this.pos[1];
    if (Math.abs(dx) > 1e-3 || Math.abs(dz) > 1e-3) {
      const k = state.calm ? 1 : 1 - Math.exp(-dt * 5);
      this.pos[0] += dx * k; this.pos[1] += dz * k;
      if (Math.abs(this.goal[0] - this.pos[0]) < 0.005 && Math.abs(this.goal[1] - this.pos[1]) < 0.005) this.pos = this.goal.slice();
      this.group.position.set(this.pos[0], 0, this.pos[1]);
      this.group.updateMatrixWorld(true);
      busy = true;
    }
    if (this.dig) {
      this.dig.t += dt;
      const r = clamp(this.dig.t / 1.1, 0, 1);
      this.sheet.setReveal(r, this.sweepCentre());
      if (r >= 1) this.dig = null;
      busy = true;
    }
    for (const fr of this.fresh) {
      if (fr.t >= 1.6) continue;
      fr.t += dt;
      const r = clamp(fr.t / 1.4, 0, 1);
      fr.sheet.setReveal(r, fr.centre);
      busy = true;
    }
    return busy;
  }

  sheets() { return [this.sheet, this.flowers].filter(Boolean); }
  dispose() {
    this.sheet.dispose();
    if (this.flowers) this.flowers.dispose();
    for (const fr of this.fresh) fr.sheet.dispose();
    this.group.removeFromParent();
  }
}

class Plot {
  constructor(world, pid) {
    this.world = world;
    this.pid = pid;
    this.group = new THREE.Group();
    this.group.name = 'plot:' + pid;
    this.beds = [];
    this.a = null; this.b = null; this.oy = 0;
  }

  // a lot on the island of the person's team (ox, oz: where that island is; oy: its height, which the island's
  // lift group gives the plot, so it is only added to the world points worked out here)
  setLot(a, b, ox = 0, oz = 0, oy = 0) {
    this.a = a; this.b = b; this.oy = oy;
    const [x, z] = lotCentre(a, b);
    this.group.position.set(ox + x, 0, oz + z);
    this.group.updateMatrixWorld(true);
  }

  // how many plots this person has: new ones are dug, the others slide over to make room
  setBeds(count, animate) {
    count = clamp(count, 1, MAX_PLOTS);
    while (this.beds.length > count) this.beds.pop().dispose();
    const spots = BED_SPOTS[count];
    for (let i = 0; i < count; i++) {
      if (!this.beds[i]) this.beds[i] = new Bed(this, i, spots[i], animate);
      const bed = this.beds[i];
      bed.goal = spots[i].slice();
      if (!animate) { bed.pos = bed.goal.slice(); bed.group.position.set(bed.pos[0], 0, bed.pos[1]); }
    }
    this.group.updateMatrixWorld(true);
  }

  setFlowers(flowers, now, animate) {
    const byBed = this.beds.map(() => []);
    for (const f of flowers) (byBed[f.bed] || byBed[0]).push(f);
    let n = 0;
    this.beds.forEach((bed, i) => { n += bed.setFlowers(byBed[i], now, animate); });
    return n;
  }
  drawnStage(id) { for (const b of this.beds) { const d = b.drawn.get(id); if (d) return d.stage; } return undefined; }

  // every flower head in world space, for pointing at them and for the butterflies
  get heads() {
    const out = [];
    for (const b of this.beds) for (const h of b.heads) {
      const p = this.group.localToWorld(new THREE.Vector3(h.p[0] + b.pos[0], h.p[1], h.p[2] + b.pos[1]));
      out.push({ id: h.id, p: [p.x, p.y, p.z], r: h.r, stage: h.stage });
    }
    return out;
  }
  // where the name sign stands, at the front of the patch
  front() {
    const { sign } = lotLayout(this.beds.length);
    const p = this.group.localToWorld(new THREE.Vector3(sign.x, 0, sign.z));
    return [p.x, p.z];
  }

  update(dt) {
    let busy = false;
    for (const b of this.beds) if (b.update(dt)) busy = true;
    if (this.keepT !== null && this.keepT !== undefined && this.keep) {
      this.keepT += dt;
      const r = clamp(this.keepT / 1.1, 0, 1);
      this.keep.setReveal(r, this.sweepCentre());
      if (r >= 1) this.keepT = null;
      busy = true;
    }
    return busy;
  }
  sheets() { return this.beds.flatMap(b => b.sheets()).concat(this.keep ? [this.keep] : []); }
  detailMeshes() { return this.beds.flatMap(b => b.sheet.meshes).concat(this.keep?.meshes ?? []); }
  detailsSettled() {
    return this.keepT == null && this.beds.every(b =>
      !b.dig && Math.abs(b.goal[0] - b.pos[0]) <= 1e-3 && Math.abs(b.goal[1] - b.pos[1]) <= 1e-3);
  }
  // the name sign, the garden tools and what the thanks have built round the plots (see below); rebuilt only
  // when something changes
  setKeepsakes(p, animate) {
    this.tid = p.tid;
    const k = keepsakesFor(p);
    const riverRow = this.b === -1 || this.b === 0 ? this.b : undefined;
    const key = `${k.key}:${riverRow ?? ""}`;
    if (key === this.keepKey) return;
    this.keepKey = key;
    if (this.keep) this.keep.dispose();
    this.keep = buildKeepsakes(k, this.pid, riverRow);
    this.group.add(this.keep.group);
    if (animate && this.keepKey0 !== undefined) { this.keep.setReveal(0, this.sweepCentre()); this.keepT = -0.2; }
    else { this.keep.setReveal(1); this.keepT = null; }
    this.keepKey0 = key;
  }
  sweepCentre() { const p = this.group.localToWorld(new THREE.Vector3(0, 0.3, 0)); const [px, py] = toPic(p.x, p.y, p.z); return [px, py, 10]; }
  dispose() { for (const b of this.beds) b.dispose(); this.beds = []; if (this.keep) this.keep.dispose(); this.group.removeFromParent(); }
}

// ------------------------------------------------------------------------------------------ keepsakes
// Thanks build more than flowers. Round each person's plots, things appear as their thanks add up: a stepping
// stone for every person who has thanked them (with a dot of that person's colour), then a birdhouse, a bench, a
// picket fence and string lights, and the milestones: a scarecrow, a rose arch and a little greenhouse. Each golden
// flower brings a garden gnome. Where each stands is in ../placement. The name sign and the garden tools are always
// there.
const KEEPSAKES = [[3, 'birdhouse'], [6, 'bench'], [10, 'fence'], [20, 'lights']];
function keepsakesFor(p) {
  const givers = [];
  for (const s of p.seeds.slice().sort((a, b) => a.at - b.at)) if (s.from && !givers.includes(s.from)) givers.push(s.from);
  const n = p.count ?? p.seeds.length, golden = Math.min(3, p.seeds.filter(s => s.golden).length);
  const have = [
    ...KEEPSAKES.filter(([at]) => n >= at).map(([, what]) => what),
    ...PLOT_MILESTONES,
  ];
  const beds = clamp(p.beds || 1, 1, MAX_PLOTS), name = p.name || '';
  return { beds, name, givers: givers.slice(0, 10), have, golden, key: beds + '|' + givers.slice(0, 10).join(',') + '|' + have.join(',') + '|' + golden + '|' + name };
}
const _keepStyles = new Map();
const paintStyle = hex => {
  if (!_keepStyles.has(hex)) _keepStyles.set(hex, { solid: { color: hex, shade: 0, fill: 0.96, lit: 0.92, deep: 0.12, flat: 0 }, fill: null, line: { color: 'graphite', width: 0.05, pressure: 0.9, over: 0, overSd: 0.01, again: 0 } });
  return _keepStyles.get(hex);
};
function buildKeepsakes(k, pid, row) {
  const S = new Sheet('keep:' + pid + ':' + k.key, { sweep: true, capacity: 4096 });
  const rng = S.rng, has = w => k.have.includes(w);
  const lights = S.lights = emptyLights();
  const four = k.beds >= 4, L = lotLayout(k.beds);
  // the path of stepping stones, from the front corner of the lot in toward the plots
  const { from, to } = L.stones;
  const n = k.givers.length;
  k.givers.forEach((g, i) => {
    const t = n > 1 ? i / (n - 1) : 0.5, l = Math.min(1, n * 0.45 / Math.hypot(to[0] - from[0], to[1] - from[1]));
    const x = from[0] + (to[0] - from[0]) * t * l + (i % 2 ? 0.12 : -0.12), z = from[1] + (to[1] - from[1]) * t * l + (i % 2 ? -0.12 : 0.12);
    S.addStatic(cyl(0.2, 0.05, { x, z, sx: 1.15, ry: rng.f() * 3 }, 9), 'stone');
    S.addStatic(cyl(0.065, 0.015, { x, y: 0.05, z }, 8), paintStyle(avColour(g)));
  });
  const tools = toolSpots(pid, k.beds, row);
  for (const tool of tools) buildTool(S, tool, lights.bulbs);
  const occupied = [...bedRects(k.beds), L.sign, L.scarecrow, ...L.arch, L.greenhouse, ...Object.values(L.keepsakes), ...tools];
  const rim = ROOM - 0.43, size = 0.29;
  for (const [x, z] of [[-rim, 0.85], [0.85, -rim], [-rim, -rim], [rim, -rim]]) {
    if (occupied.some(p => Math.abs(p.x - x) <= p.hw + 0.3 && Math.abs(p.z - z) <= p.hd + 0.3)) continue;
    lights.posts.push([x, z, size]);
    lights.bulbs.push([x, 2.2 * size, z, 1.08, 0.72]);
    lights.pools.push([x, 0.04, z, 2.3, 2.3, 0.27]);
    if (lights.posts.length === 2) break;
  }
  buildSignPost(S, L.sign.x, L.sign.z);
  if (has('scarecrow')) buildScarecrow(S, L.scarecrow.x, L.scarecrow.z);
  if (has('roseArch')) {
    // along the first plot's path side: two posts and a curve, climbing roses
    const [p1, p2] = L.arch.map(q => [q.x, q.z]);
    const H = 2.1, R = 1.15;
    S.addStatic(merge([cyl(0.08, H, { x: p1[0], z: p1[1] }, 7), cyl(0.08, H, { x: p2[0], z: p2[1] }, 7)]), 'card');
    const at = t => [p1[0] + (p2[0] - p1[0]) * t, H + Math.sin(Math.PI * t) * R, p1[1] + (p2[1] - p1[1]) * t];
    // roses and leaves, thick over the top and climbing each post
    const red = [], pink = [], leaves = [];
    const rose = ([x, y, z], i) => {
      const j = () => (rng.f() - 0.5) * 0.14;
      (i % 4 === 1 ? leaves : i % 4 === 3 ? red : pink).push(ball(i % 4 === 1 ? 0.13 : 0.15, { x: x + j(), y: y + j(), z: z + j(), sy: 0.85 }, 8, 6));
    };
    for (let i = 0; i <= 22; i++) rose(at(i / 22), i);
    for (const q of [p1, p2]) for (let i = 0; i < 6; i++) rose([q[0], 0.45 + i * 0.3, q[1]], i + 1);
    S.addStatic(merge(red), 'red');
    S.addStatic(merge(pink), 'fig');
    S.addStatic(merge(leaves), 'foliage');
  }
  if (has('greenhouse')) {
    const { x, z } = L.greenhouse;
    S.addStatic(box(1.5, 0.3, 1.2, { x, z }), 'brick');
    S.addStatic(box(1.5, 0.9, 1.2, { x, y: 0.3, z }), 'glass');
    S.addStatic(gable(x, z, 1.5, 1.2, 1.2, 0.5, 'x', 0.05), 'glass');
    lights.panes.push([x, 0.76, z + 0.626, 1.34, 0.83]);
    buildPorchLight(S, lights, x + 0.59, 1.19, z + 0.62);
    for (let i = 0; i < 3; i++) S.addStatic(ball(0.18, { x: x - 0.4 + i * 0.4, y: 0.5, z: z, sy: 0.8 }, 8, 6), 'foliage');
  }
  if (four) {
    // only the middle is free: a bird bath where the four plots meet
    if (has('birdhouse')) buildBirdbath(S, 0, 0);
    return finishKeepsakes(S, k, L);
  }
  const K = L.keepsakes;
  if (has('birdhouse')) {
    const { x, z } = K.birdhouse;
    S.addStatic(cyl(0.05, 1.35, { x, z }, 6), 'wood');
    S.addStatic(box(0.4, 0.42, 0.36, { x, y: 1.3, z }), paintStyle(rng.pick(['#6f9fd0', '#e9a9b4', '#efd58a', '#a9c0a0'])));
    S.addStatic(gable(x, z, 0.4, 0.36, 1.72, 0.24, 'x', 0.08), 'brick');
    S.addStatic(ball(0.065, { x: x + 0.15, y: 1.53, z: z + 0.15, sx: 0.6, sz: 0.6 }, 8, 6), 'graphite');
    // and somebody living in it
    S.addStatic(ball(0.075, { x: x - 0.05, y: 2.0, z, sx: 1.3 }, 8, 6), 'bay');
    S.addStatic(ball(0.05, { x: x + 0.06, y: 2.06, z: z + 0.02 }, 8, 6), 'bay');
    S.addStatic(cone(0.018, 0.05, { x: x + 0.11, y: 2.05, z: z + 0.03, rz: -Math.PI / 2 }, 5), 'mustard');
  }
  if (has('bench')) bench(S, K.bench.x, K.bench.z, 0);
  if (has('fence')) {
    const rail = (x0, z0, x1, z1) => {
      const L = Math.hypot(x1 - x0, z1 - z0), m = Math.floor(L / 0.5), parts = [];
      for (let i = 0; i <= m; i++) { const t = i / m; parts.push(box(0.11, 0.52, 0.05, { x: x0 + (x1 - x0) * t, z: z0 + (z1 - z0) * t, ry: Math.atan2(-(z1 - z0), x1 - x0) })); }
      const ang = Math.atan2(-(z1 - z0), x1 - x0);
      for (const y of [0.18, 0.4]) parts.push(box(L, 0.05, 0.03, { x: (x0 + x1) / 2, y, z: (z0 + z1) / 2, ry: ang }));
      S.addStatic(merge(parts), 'card');
      const dx = z0 === z1 ? 0 : 0.06, dz = z0 === z1 ? 0.06 : 0;
      const anchor = i => [x0 + (x1 - x0) * i / m + dx, 0.51, z0 + (z1 - z0) * i / m + dz];
      for (let i = 0; i < m; i += 4) {
        stringLights(lights.bulbs, pts => S.addWire(pts, 'crayon_graphite_thin'), anchor(i), anchor(Math.min(i + 4, m)));
      }
    };
    const e = K.fenceZ.z;
    rail(e, -1.6, e, e - 1.15); rail(-1.6, e, e - 1.15, e);
  }
  if (has('lights')) {
    // a string of lights across the front corner, between two little posts
    const p = K.lightPost1, q = K.lightPost2;
    S.addStatic(merge([cyl(0.05, 1.25, { x: p.x, z: p.z }, 6), cyl(0.05, 1.25, { x: q.x, z: q.z }, 6)]), 'wood');
    stringLights(lights.bulbs, pts => S.addWire(pts, 'crayon_graphite_thin'),
      [p.x, 1.25, p.z], [q.x, 1.25, q.z], 0.35);
  }
  // a gnome for each golden flower
  const gnomes = [K.gnome1, K.gnome2, K.gnome3];
  for (let i = 0; i < k.golden; i++) buildGnome(S, gnomes[i].x, gnomes[i].z);
  return finishKeepsakes(S, k, L);
}
function finishKeepsakes(S, k, L) {
  S.finish();
  addSignText(S, k.name, L.sign.x, L.sign.z);
  return S;
}
registerStyles({
  glass: { solid: { color: '#dcebf0', shade: 0, fill: 0.9, lit: 0.98, deep: 0.05, flat: 0 }, fill: null, line: { color: '#7d97a3', width: 0.04, pressure: 0.9, over: 0.01, overSd: 0.01, again: 0, weights: { outline: 1, border: 1, crease: 1, seam: 1 } } },
});


export { BED_N, BED_SPOTS, BED_W, BED_Y, Bed, KEEPSAKES, LOT, MAX_PLOTS, PATH_W, Plot, TILE, _keepStyles, buildKeepsakes, keepsakesFor, lookKey, lotCells, lotCentre, paintStyle, ringFor };
