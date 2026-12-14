/* eslint-disable */
// @ts-nocheck
// What the whole garden's gratitude builds (see ../unlocks): lanterns and a wind chime round the team square, a
// windmill out by the coast, and a stream with a wooden bridge where a track crosses it.
import * as THREE from "three";
import { rgb } from "./palette";
import { RNG } from "./rng";
import { ball, box, boxC, cone, cyl, merge, slabShape } from "./kit";
import { Sheet } from "./sheet";
import { STROKE_LAYER } from "./look";
import { VIEW_F } from "./shared";
import { SQUARE_LAMPS, TRACK_W, grassClump, reed } from "./scenery";
import { BRIDGE_LEN, STREAM_W, streamPlan, windmillSpot } from "../placement";

const OUT = Math.SQRT1_2;
const GLOW_SECONDS = 2.4;

// ------------------------------------------------------------------------------------------ lanterns and chime
const lanternStyle = { solid: { color: '#ffb53c', shade: 0, fill: 0.96, lit: 0.97, deep: 0.08, flat: 0 }, fill: null, line: { color: 'graphite', width: 0.045, pressure: 0.9, over: 0, overSd: 0.01, again: 0 } };
const paperRed = { ...lanternStyle, solid: { ...lanternStyle.solid, color: '#ee5b45' } };

function buildLanterns(seed) {
  const S = new Sheet('lanterns:' + seed, { capacity: 2048 });
  const at = [];
  // round the square, from lamp to lamp
  const [a, b, c, d] = SQUARE_LAMPS;            // (+,+) (-,+) (+,-) (-,-)
  [[a, b], [b, d], [d, c], [c, a]].forEach(([p, q], side) => {
    const along = t => [p[0] + (q[0] - p[0]) * t, 3.1 - Math.sin(Math.PI * t) * 0.6, p[1] + (q[1] - p[1]) * t];
    const pts = [];
    for (let i = 0; i <= 14; i++) pts.push(...along(i / 14));
    S.stroke('pencil', pts, { width: 0.035, color: rgb('graphite'), pressure: 0.95, seed: side * 3 + 1, taper: 0.1, order0: 0.3, order1: 0.7 });
    for (let i = 1; i <= 4; i++) {
      const [x, y, z] = along(i / 5);
      S.addStatic(ball(0.24, { x, y: y - 0.32, z, sy: 1.15 }, 10, 8), i % 2 ? lanternStyle : paperRed);
      S.addStatic(merge([cyl(0.11, 0.07, { x, y: y - 0.1, z }, 8), cyl(0.09, 0.06, { x, y: y - 0.64, z }, 8)]), 'graphite');
      at.push([x, y - 0.32, z]);
    }
  });
  S.finish();
  return { sheet: S, at };
}

function buildChime(seed) {
  // hung off the right-hand lamp on a little arm; it swings about where it hangs
  const [lx, lz] = SQUARE_LAMPS[2], hx = lx + 0.75 * OUT, hz = lz - 0.75 * OUT, hy = 2.55;
  const arm = new Sheet('chime-arm:' + seed, { capacity: 256 });
  arm.stroke('pencil', [lx, hy, lz, hx, hy, hz], { width: 0.07, color: rgb('graphite'), pressure: 1, seed: 3, taper: 0.1, order0: 0.3, order1: 0.6 });
  arm.finish();
  const S = new Sheet('chime:' + seed, { capacity: 512 });
  S.stroke('pencil', [0, 0, 0, 0, -0.22, 0], { width: 0.025, color: rgb('graphite'), pressure: 0.9, seed: 4, taper: 0.1, order0: 0.4, order1: 0.6 });
  S.addStatic(cyl(0.28, 0.07, { y: -0.29 }, 12), 'wood');
  [0.45, 0.62, 0.8, 0.55, 0.7].forEach((len, i) => {
    const t = i / 5 * Math.PI * 2, x = Math.cos(t) * 0.2, z = Math.sin(t) * 0.2;
    S.addStatic(cyl(0.04, len, { x, y: -0.33 - len, z }, 6), i % 2 ? 'mist' : 'sky');
  });
  S.finish();
  const pivot = new THREE.Group();
  pivot.position.set(hx, hy, hz);
  pivot.add(S.group);
  return { arm, sheet: S, pivot };
}

/** A warm halo behind each lantern, faded in for a moment when the lanterns pulse. */
function buildGlow(at) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const g = canvas.getContext('2d'), grad = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  grad.addColorStop(0, 'rgba(255,240,150,1)'); grad.addColorStop(0.45, 'rgba(255,196,60,0.65)'); grad.addColorStop(1, 'rgba(255,170,40,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  const geo = new THREE.PlaneGeometry(1.7, 1.7);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0 });
  const mesh = new THREE.InstancedMesh(geo, mat, at.length);
  const face = new THREE.Object3D();
  at.forEach(([x, y, z], i) => {
    face.position.set(x - VIEW_F.x * 0.3, y - VIEW_F.y * 0.3, z - VIEW_F.z * 0.3);
    face.lookAt(x - VIEW_F.x * 10, y - VIEW_F.y * 10, z - VIEW_F.z * 10);
    face.updateMatrix();
    mesh.setMatrixAt(i, face.matrix);
  });
  mesh.layers.set(STROKE_LAYER);                 // the sun need not see it
  mesh.renderOrder = 2;
  mesh.visible = false;
  mesh.frustumCulled = false;
  return { at, mesh, dispose: () => { geo.dispose(); mat.dispose(); tex.dispose(); mesh.dispose(); } };
}

// ------------------------------------------------------------------------------------------ the windmill
function buildWindmill(seed, wild) {
  const { x, z } = windmillSpot(seed, wild);
  const S = new Sheet('windmill:' + seed, { capacity: 4096 });
  const hubY = 4.3, hx = x + 1.05 * OUT, hz = z + 1.05 * OUT, face = Math.PI / 4;
  S.addStatic(cyl(1.35, 0.45, { x, z }, 14, 1.25), 'stone');
  S.addStatic(cyl(1.15, 3.9, { x, y: 0.4, z }, 14, 0.78), 'oat');
  S.addStatic(cone(1.05, 1.1, { x, y: 4.3, z }, 14), 'brick');
  S.addStatic(boxC(0.62, 1.15, 0.08, { x: x + 1.12 * OUT, y: 0.98, z: z + 1.12 * OUT, ry: face }), 'bay');
  S.addStatic(ball(0.23, { x: x + 0.92 * OUT, y: 2.45, z: z + 0.92 * OUT, sx: 0.9, sz: 0.9 }, 10, 8), 'mist');
  S.addStatic(cyl(0.11, 0.55, { x: x + 0.55 * OUT, y: hubY - 0.27, z: z + 0.55 * OUT }, 8), 'wood');
  S.finish();
  const sails = new Sheet('sails:' + seed, { capacity: 2048 });
  for (let k = 0; k < 4; k++) {
    const rz = k * Math.PI / 2 + 0.35, turn = g => g.rotateZ(rz).rotateY(face);
    sails.addStatic(turn(new THREE.BoxGeometry(0.12, 2.75, 0.07).translate(0, 1.37, 0)), 'wood');
    sails.addStatic(turn(new THREE.BoxGeometry(0.66, 1.9, 0.04).translate(0.39, 1.7, 0)), 'card');
    // the lattice
    for (let i = 0; i < 4; i++) sails.addStatic(turn(new THREE.BoxGeometry(0.66, 0.05, 0.05).translate(0.39, 0.95 + i * 0.5, 0.02)), 'wood');
  }
  sails.addStatic(ball(0.24, {}, 10, 8), 'graphite');
  sails.finish();
  const rotor = new THREE.Group();
  rotor.position.set(hx, hubY, hz);
  rotor.add(sails.group);
  return { sheets: [S, sails], rotor, axis: new THREE.Vector3(OUT, 0, OUT) };
}

// ------------------------------------------------------------------------------------------ the stream
const onBridge = (plan, x, z) => Math.abs(x - plan.bridge.x) < BRIDGE_LEN / 2 && Math.abs(z - plan.bridge.z) < TRACK_W;

function buildStream(seed, wild) {
  const plan = streamPlan(seed, wild), rng = new RNG('stream-banks:' + seed);
  const S = new Sheet('stream:' + seed, { capacity: 16384 });
  const P = new Sheet('banks:' + seed, { capacity: 2048, sway: { base: 0, amp: 2.4 } });
  const pts = plan.points, n = pts.length;
  const normal = i => {
    const [ax, az] = pts[Math.max(0, i - 1)], [bx, bz] = pts[Math.min(n - 1, i + 1)], l = Math.hypot(bx - ax, bz - az) || 1;
    return [-(bz - az) / l, (bx - ax) / l];
  };
  const bank = side => pts.map(([x, z], i) => { const [nx, nz] = normal(i), w = STREAM_W / 2 * (1 + 0.16 * Math.sin(i * 0.9 + side)); return [x + nx * w * side, z + nz * w * side]; });
  const left = bank(1), right = bank(-1);
  S.addStatic(slabShape([...left, ...right.slice().reverse()], 0.03, 0.02), 'water', { order: [0.1, 0.45] });
  const { pool, bridge } = plan;
  const round = [];
  for (let i = 0; i < 22; i++) { const t = i / 22 * Math.PI * 2, k = 0.9 + 0.14 * Math.sin(t * 3 + 1); round.push([pool.x + Math.cos(t) * pool.r * k, pool.z + Math.sin(t) * pool.r * k]); }
  S.addStatic(slabShape(round, 0.032, 0.02), 'water', { order: [0.2, 0.5] });
  const stones = [];
  const stone = (x, z) => stones.push(ball(0.13 + rng.f() * 0.09, { x, y: 0.05, z, sy: 0.6 }, 8, 5));
  for (const side of [left, right]) for (let i = 2; i < n - 4; i += 2) { const [x, z] = side[i]; if (!onBridge(plan, x, z)) stone(x, z); }
  for (let i = 0; i < 22; i++) if (i % 2 === 0) { const [x, z] = round[i]; if (Math.hypot(x - pts[n - 4][0], z - pts[n - 4][1]) > 0.9) stone(x, z); }
  S.addStatic(merge(stones), 'stone');
  for (let i = 4; i < n - 3; i += 5) {
    const [x, z] = (i % 2 ? left : right)[i], [nx, nz] = normal(i), s = i % 2 ? 1 : -1;
    if (onBridge(plan, x, z)) continue;
    grassClump(P, x + nx * s * 0.3, z + nz * s * 0.3, 0.5, rng);
    if (rng.chance(0.6)) reed(P, x + nx * s * 0.25, z + nz * s * 0.25, 0.9 + rng.f() * 0.4, rng);
  }
  for (let i = 0; i < 4; i++) reed(P, pool.x - pool.r - 0.1 + rng.f() * 0.3, pool.z + (rng.f() - 0.5) * 1.6, 1.1 + rng.f() * 0.4, rng);
  // the bridge carries the track over (the track runs along x here): curved planks and a rail on each side
  const L = BRIDGE_LEN, half = TRACK_W / 2 + 0.12, rise = 0.6;
  const deck = t => [bridge.x - L / 2 + L * t, 0.07 + Math.sin(Math.PI * t) * rise];
  const planks = [], m = 9;
  for (let i = 0; i < m; i++) {
    const t = (i + 0.5) / m, [x, y] = deck(t), slope = Math.atan(Math.cos(Math.PI * t) * Math.PI * rise / L);
    planks.push(boxC(L / m * 0.94 / Math.cos(slope), 0.09, half * 2, { x, y, z: bridge.z, rz: slope }));
  }
  S.addStatic(merge(planks), 'plank');
  for (const side of [-half, half]) {
    const rail = [], posts = [];
    for (let i = 0; i <= 10; i++) { const [x, y] = deck(i / 10); rail.push(x, y + 0.62, bridge.z + side); }
    for (const t of [0.02, 0.27, 0.5, 0.73, 0.98]) { const [x, y] = deck(t); posts.push(cyl(0.055, 0.66, { x, y: y - 0.02, z: bridge.z + side }, 6)); }
    S.addStatic(merge(posts), 'wood');
    S.stroke('crayon', rail, { width: 0.11, color: rgb('#8a5a2e'), pressure: 1, seed: side * 10 + 5, taper: 0.15, order0: 0.5, order1: 0.9 });
  }
  S.finish(); P.finish();
  const reflections = [[pool.x, 0.057, pool.z, pool.r * 1.35, pool.r * 0.67, 0.50]];
  for (let i = 3; i < n - 4; i += 6) {
    const [x, z] = pts[i];
    if (onBridge(plan, x, z)) continue;
    const [nx, nz] = normal(i);
    reflections.push([x, 0.056, z, 1.3, STREAM_W * 0.61, 0.46, Math.atan2(-nx, nz)]);
  }
  return { sheets: [S, P], plan, reflections };
}

// ------------------------------------------------------------------------------------------ together
/** What stands on an island for the decor it has unlocked. */
function buildDecor(seed, wild, unlocked) {
  const has = id => unlocked.includes(id);
  const group = new THREE.Group();
  const sheets = [];
  let chime = null, glow = null, mill = null, stream = null;
  if (has('lanterns')) {
    const l = buildLanterns(seed);
    chime = buildChime(seed);
    glow = buildGlow(l.at);
    sheets.push(l.sheet, chime.arm, chime.sheet);
    group.add(l.sheet.group, chime.arm.group, chime.pivot, glow.mesh);
  }
  if (has('windmill')) {
    mill = buildWindmill(seed, wild);
    sheets.push(...mill.sheets);
    group.add(mill.sheets[0].group, mill.rotor);
  }
  if (has('stream')) {
    stream = buildStream(seed, wild);
    sheets.push(...stream.sheets);
    for (const S of stream.sheets) group.add(S.group);
  }
  let angle = 0, glowing = GLOW_SECONDS;
  // what shines after dark: the lanterns, and the windmill's window
  const glows = chime ? glow.at.map(([x, y, z]) => [x, y, z, 2.7, 1.25]) : [];
  if (mill) { const { x, z } = windmillSpot(seed, wild); glows.push([x + 0.92 * OUT, 2.45, z + 0.92 * OUT, 1.4]); }
  return {
    group, sheets, glows, reflections: stream?.reflections ?? [],
    pools: glow?.at.map(([x, , z]) => [x, 0.080, z, 3.7, 3.7, 0.26]) ?? [],
    /** Where animals cannot walk: [x, z, r] in island space. */
    blocks() {
      const out = [];
      if (mill) { const { x, z } = windmillSpot(seed, wild); out.push([x, z, 1.6]); }
      if (stream) {
        for (const [x, z] of stream.plan.points) if (!onBridge(stream.plan, x, z)) out.push([x, z, STREAM_W * 0.7]);
        const { pool } = stream.plan;
        out.push([pool.x, pool.z, pool.r]);
      }
      return out;
    },
    pulse() { if (glow) glowing = 0; },
    pulsing() { return glowing < GLOW_SECONDS; },
    // the sails turn and the chime swings only while there is motion
    update(dt, t, calm) {
      if (!calm) {
        if (mill) { angle = (angle + dt * 0.45) % (Math.PI * 2); mill.rotor.setRotationFromAxisAngle(mill.axis, -angle); }
        if (chime) chime.pivot.rotation.z = Math.sin(t * 1.7) * 0.09 + Math.sin(t * 2.9) * 0.04;
      }
      if (glow && glowing < GLOW_SECONDS) {
        glowing += dt;
        const k = Math.min(1, glowing / GLOW_SECONDS);
        glow.mesh.material.opacity = Math.min(1, Math.sin(Math.PI * k) * 1.4);
        glow.mesh.visible = k < 1;
      }
    },
    dispose() {
      for (const S of sheets) S.dispose();
      if (glow) glow.dispose();
      group.removeFromParent();
    },
  };
}

export { buildDecor };
