/* eslint-disable */
// @ts-nocheck
// Ported from docs/reference/kudos-garden.html, lines 6656-7005.
import * as THREE from "three";
import { rgb } from "./palette";
import { VIEW_F } from "./shared";
import { RNG } from "./rng";
import { StrokeSet, makeStrokeMaterial } from "./strokes";
import { clamp, state } from "./kit";
import { _pv, toPic } from "./sheet";
import { stageOf } from "./flowers";
import { BED_SPOTS, BED_W, BED_Y, LOT, MAX_PLOTS, PATH_W, Plot, lotCentre } from "./plot";
import { rimOf } from "../layout";
import { PlotDetailBatch } from "./plot-detail";
import { countrysideReserved, FIELD_HALF, isField, lotLayout, toolSpots } from "../placement";
import { GARDEN_DECOR } from "../unlocks";
import { bannerLawn } from "../banner-lawn";
import { buildDecor } from "./decor";
import { SQUARE_R, buildBridges, buildCentre, buildScenery } from "./scenery";
import { Life } from "./life";
import { buildIslets, buildLostIslets } from "./islets";
import { planLostIslets } from "./islets-plan";
import { buildRim } from "./rim";
import { buildAtmosphere } from "./atmosphere";
import { buildHubMotion, buildWorldTree, centrePlan } from "./hub";
import { Critters, NavGrid } from "./critters";
import { emptyLights, moveLights, streetLampPositions } from "./light-layout";
import { islandAngle, liftOffset, localToWorld, worldToLocal } from "./island-transform";

// ---- 48-world.js
// =====================================================================================================
// The garden: a floating island for each team. Each has its square and team tree in the
// middle, a plot for each of the team's people who has been thanked, countryside round the edge and animals
// living on it. It follows the model (see 50-garden.js): new plots appear on the next free lot, beds grow,
// flowers are planted and grow through their stages, and every change draws itself in.
// =====================================================================================================
// Every island but the main one bobs gently up and down, each at its own pace (see Island.float).
const BOB = 0.4;
// where a view ray through the ground point g (y = 0) meets the height y
const atHeight = (g, y) => [g.x + VIEW_F.x / VIEW_F.y * y, g.z + VIEW_F.z / VIEW_F.y * y];

class Island {
  constructor(garden, tid) {
    this.garden = garden; this.tid = tid;
    this.scenery = null; this.key = ''; this.centre = null; this.centreKey = '';
    this.nav = null; this.navKey = '';
    this.decor = null; this.decorKey = '';
    // everything on the island hangs from its lift, which holds it at its height (oy) and bobs it
    this.lift = new THREE.Group();
    this.lift.name = 'island:' + tid;
    garden.root.add(this.lift);
    const rnd = new RNG('bob:' + tid);
    this.bobPeriod = 8 + rnd.f() * 6; this.bobPhase = rnd.f() * Math.PI * 2;
    this.critters = new Critters(this.lift);
    this.ox = 0; this.oz = 0; this.oy = 0; this.angle = islandAngle(tid); this.half = 30; this.ring = 1; this.wild = 2; this.I = null;
    this.islets = null; this.isletKey = null;
    this.rim = null; this.rimKey = '';
    this.atmosphere = null; this.atmosphereKey = '';
    this.hub = null; this.hubKey = '';
    this.live = true;
    this.plots = [];
    this.plotBatch = null;
  }
  resetPlotDetails() {
    this.plotBatch?.dispose();
    this.plotBatch = null;
    this.plots = [];
  }
  batchPlotDetails(useBatch) {
    if (useBatch && !this.plotBatch && this.plots.length && this.plots.every(p => p.detailsSettled())) {
      this.plotBatch = new PlotDetailBatch(this.plots.flatMap(p => p.detailMeshes()), this.ox, this.oz, this.lift);
      this.lift.add(this.plotBatch.group);
    }
    this.plotBatch?.setVisible(useBatch);
  }
  // Only an island in view and in focus is drawn in full: off screen, its motion, decor and animals stop; when
  // it is not the focus, only its main lawn stays (see Garden.cull).
  cull(onScreen, focused) {
    this.live = onScreen && focused;
    const s = this.scenery;
    if (!s) return;
    // the landmark is part of the decor, so every island in view keeps it; only its motion follows the focus
    s.motion.group.visible = this.live;
    if (this.decor) this.decor.group.visible = onScreen;
    s.trees.group.visible = focused;
    s.plants.group.visible = focused;
    // the hub's world tree and beacon mark the centre of the garden from anywhere
    if (this.centre) this.centre.group.visible = focused || (onScreen && this.tid === 'main');
    if (this.hub) this.hub.group.visible = onScreen;
    if (this.islets) this.islets.group.visible = onScreen;
    if (this.rim) this.rim.group.visible = onScreen;
    if (this.atmosphere) this.atmosphere.group.visible = onScreen;
  }
  // how far it has bobbed from its height
  bob(t) { return this.tid === 'main' ? 0 : BOB * Math.sin(t * 2 * Math.PI / this.bobPeriod + this.bobPhase); }
  float(t) { this.lift.position.y = this.oy + this.bob(t); }
  world(x, z) { return localToWorld(x, z, this.ox, this.oz, this.angle); }
  local(x, z) { return worldToLocal(x, z, this.ox, this.oz, this.angle); }
  place(S) { S.group.position.set(this.ox, 0, this.oz); S.group.updateMatrix(); S.group.updateMatrixWorld(true); }
  sync(I, many, all = []) {
    this.I = I; this.ring = I.ring; this.wild = I.wild; this.half = I.half;
    const moved = this.ox !== I.ox || this.oz !== I.oz;
    this.ox = I.ox; this.oz = I.oz; this.oy = I.oy || 0;
    [this.lift.position.x, this.lift.position.z] = liftOffset(this.ox, this.oz, this.angle);
    this.lift.rotation.y = this.angle;
    this.lift.updateMatrixWorld(true);
    this.float(this.garden.bobT);
    const key = I.ring + '|' + I.wild + '|' + (I.ground || '') + '|' + (I.cliff || '') + '|' + (I.river !== false) + '|' + I.theme + '|' + I.lots.map(l => `${l.a},${l.b}:${l.kind}${l.pond ? 'p' : ''}${l.feature || ''}`).join(';');
    let fresh = false;
    if (key !== this.key) {
      if (this.scenery) {
        for (const k of ['main', 'plants', 'trees']) this.scenery[k].dispose();
        this.scenery.motion.dispose();
      }
      this.scenery = buildScenery(I.ring, I.wild, I.lots, I.tid, I.ground, I.cliff, I.river !== false, I.theme);
      for (const k of ['main', 'plants', 'trees']) this.lift.add(this.scenery[k].group);
      this.lift.add(this.scenery.motion.group);
      this.key = key; fresh = true;
    }
    // empty decorative islets, kept clear of the bridge to main and of neighbouring islands
    const blocked = all.filter(o => o.tid !== I.tid && Math.hypot(o.ox - I.ox, o.oz - I.oz) < I.half + o.half + 70)
      .map(o => [Math.atan2(o.oz - I.oz, o.ox - I.ox) + this.angle, (o.tid === 'main' ? 0.6 : 0.35) + Math.atan2(o.half, Math.hypot(o.ox - I.ox, o.oz - I.oz))]);
    const ik = I.tid + '|' + I.half + '|' + I.theme + '|' + blocked.map(b => b[0].toFixed(2)).join(',');
    if (ik !== this.isletKey) {
      this.islets?.dispose();
      this.islets = buildIslets(I.tid, I.half, I.theme, blocked);
      if (this.islets) this.lift.add(this.islets.group);
      this.isletKey = ik;
    }
    if (this.islets) this.place(this.islets);
    const { half: inner, rr, river } = this.scenery;
    // the main island has no rim (see rimOf)
    if (!rimOf(I.tid)) {
      this.rim?.dispose(); this.rim = null; this.rimKey = '';
    } else {
      const entry = river.points[0] ?? river.at(-river.half);
      const exitGaps = [entry, river.exit].map(p => [Math.atan2(p.z, p.x), Math.atan2(p.width + 2, inner)]);
      const gaps = [...blocked, ...exitGaps];
      const rimKey = I.tid + '|' + I.half + '|' + I.theme + '|' + gaps.map(g => g.map(value => value.toFixed(2)).join(',')).join(';');
      if (rimKey !== this.rimKey || (fresh && I.theme === 'farm')) {
        const rim = buildRim(I.tid, inner, rr, I.theme, gaps, river, I.ground, I.cliff, this.scenery.ponds);
        this.rim?.dispose();
        this.rim = rim;
        this.lift.add(rim.group);
        this.rimKey = rimKey;
      }
      this.place(this.rim);
    }
    const atmosphereKey = I.tid + '|' + I.half + '|' + I.theme;
    if (atmosphereKey !== this.atmosphereKey) {
      this.atmosphere?.dispose();
      this.atmosphere = buildAtmosphere(I.tid, I.half, I.theme);
      if (this.atmosphere) this.lift.add(this.atmosphere.group);
      this.atmosphereKey = atmosphereKey;
    }
    if (this.atmosphere) this.place(this.atmosphere);
    // main's square holds the world tree, in every island's colour and always full grown; the others their team tree
    const centre = centrePlan(I, all);
    let grew = false;
    if (centre.key !== this.centreKey) {
      if (this.centre) this.centre.dispose();
      this.centre = centre.colours ? buildWorldTree(centre.colours, I.tid) : buildCentre(I.colour, Math.min(I.thanks, 160), I.tid, I.theme);
      this.centre.setReveal(1);
      this.lift.add(this.centre.group);
      this.centreKey = centre.key; grew = true;
    }
    // the hub's springs, orbiting lanterns and beacon, kept clear of the bridges
    if (centre.colours) {
      const avoid = all.filter(o => o.tid !== I.tid).map(o => Math.atan2(o.oz - I.oz, o.ox - I.ox) + this.angle);
      const hk = this.key + '|' + centre.key + '|' + avoid.map(a => a.toFixed(2)).join(',');
      if (hk !== this.hubKey) {
        this.hub?.dispose();
        this.hub = buildHubMotion(this.scenery.river, centre.colours, avoid);
        this.lift.add(this.hub.group);
        this.hubKey = hk;
      }
      this.place(this.hub);
    } else if (this.hub) { this.hub.dispose(); this.hub = null; this.hubKey = ''; }
    const decor = [...GARDEN_DECOR];
    const decorKey = I.ring + '|' + I.wild + '|' + I.theme + '|' + decor.join(',');
    if (decorKey !== this.decorKey) {
      if (this.decor) this.decor.dispose();
      this.decor = buildDecor(I.tid, I.wild, decor, this.scenery.river, I.theme);
      for (const S of this.decor.sheets) S.setReveal(1);
      this.lift.add(this.decor.group);
      this.decorKey = decorKey;
    }
    this.decor.group.position.set(this.ox, 0, this.oz);
    if (fresh || this.lampKey !== decorKey) {
      const { circles, ponds, inside } = this.scenery;
      const occupied = [...circles, ...this.decor.blocks(), ...ponds.map(p => [p.x, p.z, Math.max(p.a, p.b)])];
      occupied.push(...countrysideReserved(I.tid, I.wild).map(({ x, z, r }) => [x, z, r]));
      this.streetLamps = streetLampPositions(I.ring, inside, occupied);
      this.lampKey = decorKey;
    }
    if (fresh || moved) {
      for (const k of ['main', 'plants', 'trees']) this.place(this.scenery[k]);
      this.place(this.scenery.motion);
    }
    if (grew || moved) this.place(this.centre);
    // where the animals can walk: the island, less everything standing on it and every bed
    const navKey = key + '#' + decorKey + '#' + I.lots.filter(l => l.kind === 'plot').map(l => l.a + ',' + l.b + ':' + l.beds).join(';');
    if (navKey !== this.navKey) {
      this.navKey = navKey;
      this.nav = this.buildNav(I);
      let salt = 0;
      for (const ch of I.tid) salt = (salt * 31 + ch.charCodeAt(0)) | 0;
      if (fresh) this.critters.populate(this.scenery, this.nav, I.wild, many, salt, I.lots);
      else this.critters.setNav(this.nav, I.lots);
    }
    this.critters.group.position.set(this.ox, 0, this.oz);
  }
  buildNav(I) {
    const sc = this.scenery, nav = new NavGrid(sc.half);
    const { river } = sc;
    const lines = [];
    for (let k = -I.ring; k <= I.ring + 1; k++) lines.push((k - 0.5) * LOT);
    const onPath = (x, z) => lines.some(c => Math.abs(x - c) < PATH_W / 2 ||
      (c !== river.corridor && Math.abs(z - c) < PATH_W / 2));
    nav.each((x, z) => (sc.inside(x, z, 0.9) ? (onPath(x, z) ? 2 : 1) : 0));
    const top = Math.min(...river.points.map(p => p.z - p.width - 0.5), ...river.bridges.map(b => b.start));
    const bottom = Math.max(...river.points.map(p => p.z + p.width + 0.5), ...river.bridges.map(b => b.end));
    nav.deckHeight = (x, z) => z >= top && z <= bottom ? river.deckHeight(x, z) : 0;
    nav.area(-sc.half, top, sc.half, bottom, (x, z, kind) =>
      river.onBridge(x, z) && kind ? 2 : river.blocked(x, z) ? 0 : kind);
    for (const [x, z, r] of sc.circles) nav.disc(x, z, r);
    for (const p of sc.ponds) nav.oval(p.x, p.z, p.a * 1.14, p.b * 1.14);
    for (const [x, z, r] of this.decor.blocks()) nav.disc(x, z, r);
    const banner = bannerLawn(sc.half);
    nav.box(banner.left, banner.back, banner.right, banner.front);
    for (const [x, z] of this.streetLamps) nav.disc(x, z, 0.25);
    for (const lot of I.lots) {
      const [x, z] = lotCentre(lot.a, lot.b);
      // the farm's fields are its own: nobody else walks in
      if (isField(lot.feature)) nav.box(x - FIELD_HALF, z - FIELD_HALF, x + FIELD_HALF, z + FIELD_HALF);
      if (lot.kind !== 'plot') continue;
      const m = BED_W / 2 + 0.4;
      for (const [bx, bz] of BED_SPOTS[clamp(lot.beds || 1, 1, MAX_PLOTS)]) nav.box(x + bx - m, z + bz - m, x + bx + m, z + bz + m);
      const L = lotLayout(lot.beds || 1);
      const props = [L.sign, L.scarecrow, ...L.arch, L.greenhouse, ...Object.values(L.keepsakes), ...toolSpots(lot.pid, lot.beds || 1, lot.b)];
      for (const q of props) nav.box(x + q.x - q.hw, z + q.z - q.hd, x + q.x + q.hw, z + q.z + q.hd);
    }
    return nav;
  }
  sheets() { return this.scenery ? [this.scenery.main, this.scenery.trees, this.scenery.plants, this.centre, ...this.decor.sheets].filter(Boolean) : []; }
  sweep() { const [px, py] = toPic(this.ox, this.oy, this.oz); return [px, py, this.half * 1.45]; }
  dispose() {
    this.resetPlotDetails();
    for (const S of this.sheets()) S.dispose();
    if (this.decor) this.decor.dispose();
    this.scenery?.motion.dispose();
    this.islets?.dispose();
    this.rim?.dispose();
    this.atmosphere?.dispose();
    this.hub?.dispose();
    this.critters.dispose();
    this.lift.removeFromParent();
  }
}

class Garden {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    scene.add(this.root);
    this.plots = new Map();
    this.islands = new Map();
    this.focusTid = 'main';
    this.frustum = new THREE.Frustum();
    this.viewProjection = new THREE.Matrix4();
    this.cullSphere = new THREE.Sphere();
    this.bobT = 0;                                    // the islands' bobbing clock: it stops with the motion
    this.life = new Life(this.root);
    this.life.islandAt = (x, z) => this.islandAt(x, z);
    this.life.heightAt = (x, z) => this.islandAt(x, z)?.lift.position.y ?? 0;
    this.life.toLocal = (isl, x, z) => isl.local(x, z);
    this.life.toWorld = (isl, x, z) => isl.world(x, z);
    this.intro = null;
    this.lastStage = 0;
    this.model = null;
    this.lostIslets = null; this.lostIsletsKey = '';
    this.flowersByPlot = new Map();
    // the outline around the plot under the pointer (or with keyboard focus), around the open one, and the
    // ring around a flower picked from the list: a firm line that keeps at least 3 px at every zoom
    this.hl = new StrokeSet('pencil', { capacity: 1024, dynamic: true, material: makeStrokeMaterial('pencil', { uMinPx: 3, uMaxPx: 6, uWob: 0.12, uBoilAmt: 0.08, uCap: 0.9, uGrain: 0.2, uRag: 0.06, uSoft: 0.18, uCrisp: 0.1, highlight: true }) });
    const outline = this.hl.mesh();
    outline.renderOrder = 45;
    this.root.add(outline);
    this.hlKey = '';
    this.hover = null; this.open = null; this.ringed = null;
    this.hoverTeam = null; this.openTeam = null;      // a team's square under the pointer, and the open one
    this.hoverLot = null;                             // an empty lot among the plots, under the pointer
  }

  drawOutlines() {
    const parts = [];
    const add = (pid, hex, w) => { const plot = pid && this.plots.get(pid); if (plot) parts.push([plot, hex, w]); };
    add(this.open, '#2b2a27', 0.16);
    if (this.hover !== this.open) add(this.hover, '#a8411f', 0.14);
    const ring = this.ringed && this.findHead(this.ringed);
    const squares = [];
    const addSq = (tid, hex, w) => { const i = tid && this.islands.get(tid); if (i) squares.push([i, hex, w]); };
    addSq(this.openTeam, '#2b2a27', 0.16);
    if (this.hoverTeam !== this.openTeam) addSq(this.hoverTeam, '#a8411f', 0.14);
    const lot = this.hoverLot;
    // the islands bob: an outline on one is drawn again as it moves
    const liftOf = tid => this.islands.get(tid)?.lift.position.y ?? 0;
    const heights = [...parts.map(([p]) => p.tid), ...squares.map(([i]) => i.tid), lot?.tid, ring?.tid].map(tid => liftOf(tid).toFixed(2)).join();
    const key = heights + '|' + parts.map(([p, h]) => p.pid + h + p.beds.map(b => b.pos[0].toFixed(2) + ',' + b.pos[1].toFixed(2)).join(';')).join('|') + '|' + (ring ? ring.id : '') + '|' + squares.map(([i, h]) => i.tid + h + i.ox + ',' + i.oz).join(';') + '|' + (lot ? lot.x + ',' + lot.z : '');
    if (key === this.hlKey) return;
    this.hlKey = key;
    const set = this.hl;
    set.clear();
    const loop = (pts, w, hex) => {
      pts.push(pts[0], pts[1], pts[2], pts[3], pts[4], pts[5]);       // run past the start so the loop closes cleanly
      set.add(new Float32Array(pts), pts.length / 3, { width: w, color: rgb(hex), pressure: 1.1, seed: 7, taper: 0.1 });
    };
    for (const [plot, hex, w] of parts) {
      const g = plot.group.position, y = liftOf(plot.tid);
      for (const b of plot.beds) {
        const cx = g.x + b.pos[0], cz = g.z + b.pos[1], h = BED_W / 2 + 0.55, rc = 0.6, e = h - rc;
        const pts = [];
        const island = this.islands.get(plot.tid);
        for (const [ox, oz, k] of [[e, e, 0], [-e, e, 0.5], [-e, -e, 1], [e, -e, 1.5]]) for (let i = 0; i <= 5; i++) { const t = (k + i / 10) * Math.PI; const [x, z] = island.world(cx + ox + Math.cos(t) * rc, cz + oz + Math.sin(t) * rc); pts.push(x, y + 0.05, z); }
        loop(pts, w, hex);
      }
    }
    // round an empty lot, inside its paths: room for someone new
    if (lot) {
      const h = LOT / 2 - PATH_W / 2 - 0.35, rc = 0.9, e = h - rc, pts = [];
      const island = this.islands.get(lot.tid);
      for (const [ox, oz, k] of [[e, e, 0], [-e, e, 0.5], [-e, -e, 1], [e, -e, 1.5]]) for (let i = 0; i <= 5; i++) { const t = (k + i / 10) * Math.PI; const [x, z] = island.world(lot.x + ox + Math.cos(t) * rc, lot.z + oz + Math.sin(t) * rc); pts.push(x, liftOf(lot.tid) + 0.06, z); }
      loop(pts, 0.12, '#d9623b');
    }
    // round a team's square, just outside its cobbles
    for (const [i, hex, w] of squares) {
      const pts = [], r = SQUARE_R + 0.45;
      for (let k = 0; k < 48; k++) { const t = k / 48 * Math.PI * 2; pts.push(i.ox + Math.cos(t) * r, i.lift.position.y + 0.08, i.oz + Math.sin(t) * r); }
      loop(pts, w, hex);
    }
    if (ring) {
      const pts = [];
      for (let i = 0; i < 24; i++) { const t = i / 24 * Math.PI * 2; pts.push(ring.p[0] + Math.cos(t) * 0.5, ring.y + BED_Y + 0.02, ring.p[2] + Math.sin(t) * 0.5); }
      loop(pts, 0.1, '#a8411f');
    }
    set.flush();
  }
  findHead(id) {
    for (const plot of this.plots.values()) for (const h of plot.heads) if (h.id === id) return { ...h, tid: plot.tid, y: this.islands.get(plot.tid)?.lift.position.y ?? 0 };
    return null;
  }

  sync(model, now, animate = true) {
    this.model = model;
    const first = !this.islands.size, many = model.islands.length > 2;
    const seen = new Set();
    for (const I of model.islands) {
      let isl = this.islands.get(I.tid);
      if (!isl) { isl = new Island(this, I.tid); this.islands.set(I.tid, isl); }
      isl.sync(I, many, model.islands);
      seen.add(I.tid);
    }
    for (const [tid, isl] of this.islands) if (!seen.has(tid)) { isl.dispose(); this.islands.delete(tid); }
    const lostKey = model.islands.map(I => `${I.tid}:${I.ox},${I.oz},${I.oy},${I.half}`).sort().join('|') + '@'
      + model.bridges.map(b => `${b.a}:${b.b}`).sort().join('|');
    if (lostKey !== this.lostIsletsKey) {
      this.lostIslets?.dispose();
      this.lostIslets = buildLostIslets(planLostIslets(model.islands, model.bridges), lostKey);
      if (this.lostIslets) this.root.add(this.lostIslets.group);
      this.lostIsletsKey = lostKey;
    }
    // a bridge from the main island to each other one, in the look of the island it leads to, with a gate on main
    const bkey = model.bridges.map(b => `${b.a}|${b.b}`).join(';') + '@' + model.islands.map(I => I.tid + ':' + I.ox + ',' + I.oz + ',' + I.oy + I.colour + I.theme + I.wild).join(';');
    if (bkey !== this.bridgeKey) {
      this.bridgeKey = bkey;
      if (this.bridges) this.bridges.dispose();
      // a decoration: if it can't be drawn, the garden goes on without it
      try { this.bridges = model.bridges.length ? buildBridges(model.bridges, this.islands) : null; this.bridges?.float(); } catch (e) { this.bridges = null; console.warn('bridges', e); }
      if (this.bridges) this.root.add(this.bridges.group);
    }
    this.life.spots = [...this.islands.values()].flatMap(i => i.scenery.fairies.map(([x, z]) => [...i.world(x + i.ox, z + i.oz), i.oy]));
    this.life.extent = this.extent();
    const byPlot = new Map();
    for (const f of model.flowers) { if (!byPlot.has(f.pid)) byPlot.set(f.pid, []); byPlot.get(f.pid).push(f); }
    this.flowersByPlot = byPlot;
    for (const isl of this.islands.values()) isl.resetPlotDetails();
    const seenP = new Set();
    for (const p of model.plots) {
      const isl = this.islands.get(p.tid);
      let plot = this.plots.get(p.pid);
      if (!plot) { plot = new Plot(this, p.pid); this.plots.set(p.pid, plot); }
      isl.lift.add(plot.group);
      const anim = animate && !first && !state.calm;
      plot.setLot(p.a, p.b, isl.ox, isl.oz, isl.oy);
      plot.setBeds(p.beds, anim && plot.beds.length > 0);
      plot.setFlowers(byPlot.get(p.pid) || [], now, anim);
      plot.setKeepsakes(p, anim);
      isl.plots.push(plot);
      seenP.add(p.pid);
    }
    for (const [pid, plot] of this.plots) if (!seenP.has(pid)) { plot.dispose(); this.plots.delete(pid); }
    this.life.tune(this.heads());
    if (first) this.startIntro();
  }

  heads() {
    const out = [];
    for (const plot of this.plots.values()) for (const h of plot.heads) {
      const f = (this.model && this.model.flowerById && this.model.flowerById.get(h.id)) || {}, sp = f.spec || {};
      out.push({ ...h, pid: plot.pid, ground: plot.oy, big: f.big, golden: !!sp.golden, kind: sp.kind, petal: sp.petal });
    }
    return out;
  }
  islandAt(x, z) { for (const i of this.islands.values()) { const [lx, lz] = i.local(x, z); if (Math.abs(lx - i.ox) <= i.half && Math.abs(lz - i.oz) <= i.half) return i; } return null; }
  // The island a view ray through the ground point g (y = 0) meets first, and where it meets its lawn: the
  // islands stand at different heights, so a raised one in front hides what is behind it.
  islandUnder(g, includeWildlife = false) {
    let best = null;
    for (const i of this.islands.values()) {
      const y = i.lift.position.y, [x, z] = atHeight(g, y);
      const [lx, lz] = i.local(x, z);
      const half = i.half + (includeWildlife && i.rim?.wildlifeFocus ? rimOf(i.tid) : 0);
      if ((!best || y > best.y) && Math.abs(lx - i.ox) <= half && Math.abs(lz - i.oz) <= half) best = { isl: i, x: lx, y, z: lz };
    }
    return best;
  }

  // everything draws itself in when the garden first opens: the islands, then the beds, then the flowers
  startIntro() {
    if (state.calm) { this.intro = null; this.setAllReveal(1); return; }
    this.intro = { t: 0 };
    this.setAllReveal(0);
  }
  sheets() {
    const out = [];
    for (const isl of this.islands.values()) {
      const sw = isl.sweep();
      isl.sheets().forEach((S, i) => out.push({ s: S, delay: i * 0.25, dur: 1.0, centre: sw }));
    }
    for (const plot of this.plots.values()) {
      const isl = this.islands.get(plot.tid) || null;
      const d = 0.35 + Math.hypot(plot.a, plot.b) * 0.12;
      plot.beds.forEach((bed, i) => {
        out.push({ s: bed.sheet, delay: d + i * 0.12, dur: 0.8, bed });
        if (bed.flowers) out.push({ s: bed.flowers, delay: d + 0.35 + i * 0.12, dur: 1.0, bed });
      });
      if (plot.keep) out.push({ s: plot.keep, delay: d + 0.5, dur: 0.8, centre: isl ? isl.sweep() : null, plot });
    }
    return out;
  }
  revealOf(o) { return o.bed ? o.bed.sweepCentre() : o.plot ? o.plot.sweepCentre() : o.centre; }
  setAllReveal(r) { for (const o of this.sheets()) o.s.setReveal(r, this.revealOf(o)); }

  lights() {
    const lights = emptyLights();
    for (const i of this.islands.values()) {
      // only the island in focus keeps its night lights
      const lit = i.tid === this.focusTid;
      const local = emptyLights();
      if (lit) {
        local.glows.push(...(i.centre?.glows || []), ...i.decor.glows);
        local.pools.push(...i.decor.pools);
      }
      local.reflections.push(...i.scenery.reflections);
      local.habitats.push([0, 0, SQUARE_R]);
      for (const [x, z] of i.streetLamps) {
        local.posts.push([x, z]);
        if (lit) {
          local.glows.push([x, 2.24, z, 2.65, 1.1]);
          local.pools.push([x, 0.052, z, 5.8, 5.8, 0.34]);
        }
      }
      for (const p of i.scenery.ponds) {
        local.habitats.push([p.x, p.z, Math.max(p.a, p.b)]);
        local.reflections.push([p.x, 0.069, p.z, p.a * 1.16, p.b * 0.8, 0.55, -0.23]);
      }
      for (const lot of i.I.lots) {
        const [x, z] = lotCentre(lot.a, lot.b);
        if (lot.kind === 'meadow') local.habitats.push([x, z, LOT * 0.37]);
        if (lot.feature === 'corral') local.habitats.push([x, z + 1.9, 3.5]);
      }
      moveLights(lights, local, i.ox, i.oz, i.oy, i.angle);
      if (lit) moveLights(lights, i.scenery.lights, i.ox, i.oz, i.oy, i.angle);
    }
    for (const plot of this.plots.values()) {
      const { x, z } = plot.group.position;
      const i = this.islands.get(plot.tid);
      if (plot.keep) moveLights(lights, plot.keep.lights, x, z, plot.oy, i?.angle ?? 0, i?.ox ?? x, i?.oz ?? z);
    }
    return lights;
  }

  pulseLanterns() { for (const i of this.islands.values()) i.decor?.pulse(); }

  busy() { return !!this.intro || [...this.islands.values()].some(i => i.decor?.pulsing()) || [...this.plots.values()].some(p => p.beds.some(b => b.dig || b.fresh.some(f => f.t < 1.6))); }

  // The island at the middle of the view is the focus; the others are drawn as the view finds them.
  cull(view) {
    const camera = view.camera;
    camera.updateMatrixWorld();
    const frustum = this.frustum.setFromProjectionMatrix(this.viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const at = this.islandUnder(view.target, true)?.isl;
    if (at) this.focusTid = at.tid;
    else if (!this.islands.has(this.focusTid)) this.focusTid = 'main';
    const mainHalf = this.islands.get('main')?.half;
    for (const isl of this.islands.values()) {
      this.cullSphere.center.set(isl.ox, isl.oy, isl.oz);
      this.cullSphere.radius = isl.half * 1.45;
      const onScreen = frustum.intersectsSphere(this.cullSphere);
      const focused = isl.tid === this.focusTid;
      // The view fits the main island. Scale its fit zoom by the size of this island.
      const islandFit = view.fitPpm * (mainHalf ?? isl.half) / isl.half;
      isl.cull(onScreen, focused);
      isl.batchPlotDetails(onScreen && !this.intro && (!focused || view.ppm < islandFit * 0.98));
    }
    if (this.lostIslets) this.lostIslets.group.visible = this.lostIslets.positions.some(([x, y, z, w]) => {
      this.cullSphere.center.set(x, y, z);
      this.cullSphere.radius = w * 1.6 + 3;
      return frustum.intersectsSphere(this.cullSphere);
    });
  }

  update(dt, t, now, view) {
    if (this.intro) {
      this.intro.t += dt;
      let done = true;
      for (const o of this.sheets()) {
        const r = clamp((this.intro.t - o.delay) / o.dur, 0, 1);
        if (r < 1) done = false;
        o.s.setReveal(r, this.revealOf(o));
      }
      if (done) this.intro = null;
    }
    let slid = false;
    for (const plot of this.plots.values()) if (plot.update(dt)) slid = true;
    if (this.sliding && !slid) this.life.tune(this.heads());
    this.sliding = slid;
    if (view) this.cull(view);
    // flowers grow on their own: look every few seconds for one that has moved on a stage
    if (now - this.lastStage > 5000 && this.model) {
      this.lastStage = now;
      let grew = false;
      for (const plot of this.plots.values()) {
        const list = this.flowersByPlot.get(plot.pid) || [];
        if (list.some(f => { const d = plot.drawnStage(f.id); return d !== undefined && d !== stageOf(now - f.at); })) { plot.setFlowers(list, now, !state.calm); grew = true; }
      }
      if (grew) this.life.tune(this.heads());
    }
    if (!state.calm) this.bobT += dt;
    for (const isl of this.islands.values()) isl.float(this.bobT);
    this.bridges?.float();
    this.life.update(dt, t, state.calm);
    this.life.walk(dt);
    const show = !this.intro || this.intro.t > 1.0;
    for (const isl of this.islands.values()) {
      isl.critters.visible = show && isl.live;
      isl.critters.update(dt, t, !state.calm);
      isl.decor?.update(dt, t, state.calm);
      isl.scenery.motion.update(state.calm ? 0 : dt);
      isl.islets?.update(t, state.calm);
      isl.atmosphere?.update(dt, state.calm);
      isl.hub?.update(state.calm ? 0 : dt);
      isl.rim?.update(state.calm ? 0 : dt, isl.live ? view?.ppm ?? 0 : 0);
    }
    this.lostIslets?.update(t, state.calm);
    this.drawOutlines();
  }

  // ---------------------------------------------------------------------------------------- the page
  // the whole archipelago, an island, and the part of an island with the plots on it
  bounds() {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    // an island's own square, and where it shows on the ground (y = 0) from its height
    for (const i of this.islands.values()) for (const [x, z] of [[i.ox, i.oz], atHeight({ x: i.ox, z: i.oz }, -i.oy)]) {
      const reach = i.half * (Math.abs(Math.cos(i.angle)) + Math.abs(Math.sin(i.angle)));
      x0 = Math.min(x0, x - reach); x1 = Math.max(x1, x + reach); z0 = Math.min(z0, z - reach); z1 = Math.max(z1, z + reach);
    }
    return x0 === Infinity ? { minX: -30, maxX: 30, minZ: -30, maxZ: 30 } : { minX: x0, maxX: x1, minZ: z0, maxZ: z1 };
  }
  extent() { const b = this.bounds(); return Math.max(-b.minX, b.maxX, -b.minZ, b.maxZ); }
  fitPoints(tid) {
    const isl = this.islands.get(tid) || this.islands.values().next().value;
    if (!isl) return [[-20, 0, -20], [20, 0, 20]];
    return [...isl.scenery.motion.points, [-isl.half + 8, 5, -isl.half + 8], [0, 7.5, 0]]
      .map(([x, y, z]) => { const [wx, wz] = isl.world(x + isl.ox, z + isl.oz); return [wx, y + isl.oy, wz]; });
  }
  wholePoints() {
    return [...this.islands.keys()].flatMap(tid => this.fitPoints(tid));
  }
  wildlifePoints(tid) {
    const rim = this.islands.get(tid)?.rim;
    if (!rim?.wildlifeAnchors.length) return null;
    rim.group.updateWorldMatrix(true, false);
    return rim.wildlifeAnchors.flatMap(({ x, z }) =>
      [[-8, 0, -8], [8, 0, 8], [8, 8, -8], [-8, 8, 8]].map(([dx, y, dz]) =>
        new THREE.Vector3(x + dx, y, z + dz).applyMatrix4(rim.group.matrixWorld).toArray()));
  }
  plotPoints(pid) {
    const plot = this.plots.get(pid);
    if (!plot) return null;
    const g = plot.group.position, h = LOT / 2, y = plot.oy;
    const island = this.islands.get(plot.tid);
    return [[-h, -h, 0], [h, -h, 0], [-h, h, 0], [h, h, 0], [-h, -h, 2.4]].map(([dx, dz, dy]) => { const [x, z] = island.world(g.x + dx, g.z + dz); return [x, y + dy, z]; });
  }
  // where a person's name tag stands: just in front of their front-most plot
  tagAnchor(pid) {
    const plot = this.plots.get(pid);
    if (!plot) return null;
    const [x, z] = plot.front();
    return new THREE.Vector3(x, this.islands.get(plot.tid)?.lift.position.y ?? plot.oy, z);
  }
  // where a team's sign stands: at the front of its square
  centreAnchor(tid) { const i = this.islands.get(tid); if (!i) return null; const [x, z] = i.world(i.ox + SQUARE_R * 0.74, i.oz + SQUARE_R * 0.74); return new THREE.Vector3(x, i.lift.position.y, z); }

  // the flower under a screen point: the nearest head the point is inside, front-most first
  pickFlower(view, sx, sy) {
    let best = null, bestScore = Infinity;
    const s = { x: 0, y: 0 };
    for (const plot of this.plots.values()) for (const h of plot.heads) {
      view.screen(_pv.set(h.p[0], h.p[1], h.p[2]), s);
      const rp = Math.max(9, h.r * view.ppm);
      const d = Math.hypot(s.x - sx, s.y - sy);
      if (d > rp) continue;
      const depth = h.p[0] * VIEW_F.x + h.p[1] * VIEW_F.y + h.p[2] * VIEW_F.z;
      const score = depth * 0.6 + d / rp;
      if (score < bestScore) { bestScore = score; best = { ...h, pid: plot.pid }; }
    }
    return best;
  }
  pickPlot(view, sx, sy) {
    const g = this.islandUnder(view.ground(sx, sy));
    if (!g) return null;
    for (const plot of this.plots.values()) {
      if (plot.tid !== g.isl.tid) continue;
      const c = plot.group.position, h = LOT / 2 - PATH_W / 2;
      // the bed stands up off the ground: look a little behind where the pointer meets the lawn too
      for (const k of [0, 0.5]) { const bx = g.x + k * 0.6, bz = g.z + k * 0.6; if (Math.abs(bx - c.x) < h && Math.abs(bz - c.z) < h) return plot.pid; }
    }
    return null;
  }
  // an empty lot among an island's plots (not its countryside): { tid, a, b, x, z }
  pickFreeLot(view, sx, sy) {
    const g = this.islandUnder(view.ground(sx, sy));
    const isl = g?.isl, I = isl?.I;
    if (!I) return null;
    const a = Math.round((g.x - isl.ox) / LOT), b = Math.round((g.z - isl.oz) / LOT);
    if ((!a && !b) || Math.max(Math.abs(a), Math.abs(b)) > I.ring) return null;
    const lx = g.x - isl.ox - a * LOT, lz = g.z - isl.oz - b * LOT, h = LOT / 2 - PATH_W / 2;
    if (Math.abs(lx) > h || Math.abs(lz) > h) return null;
    const lot = I.lots.find(l => l.a === a && l.b === b);
    return lot && lot.kind === 'meadow' ? { tid: I.tid, a, b, x: isl.ox + a * LOT, z: isl.oz + b * LOT } : null;
  }
  // a team's square: the cobbles, or anywhere on its great tree
  pickCentre(view, sx, sy) {
    const g = this.islandUnder(view.ground(sx, sy)), s = { x: 0, y: 0 };
    if (g && Math.hypot(g.x - g.isl.ox, g.z - g.isl.oz) < SQUARE_R) return g.isl.tid;
    for (const i of this.islands.values()) {
      const y = i.lift.position.y;
      view.screen(_pv.set(i.ox, y + 5.4, i.oz), s);
      if (Math.hypot(s.x - sx, (s.y - sy) * 1.15) < 2.9 * view.ppm) return i.tid;
      view.screen(_pv.set(i.ox, y + 1.6, i.oz), s);
      if (Math.abs(s.x - sx) < 0.8 * view.ppm && Math.abs(s.y - sy) < 1.8 * view.ppm) return i.tid;
    }
    return null;
  }
}


export { Garden, Island };
