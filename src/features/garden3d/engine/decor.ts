/* eslint-disable */
// @ts-nocheck
// What stands across the garden: lanterns and a wind chime round the team square, a
// windmill out by the coast (or the theme's own landmark, see ./themes) and a watermill beside the river.
import * as THREE from "three";
import { rgb } from "./palette";
import { ball, box, boxC, cone, cyl, merge, gable } from "./kit";
import { Sheet } from "./sheet";
import { STROKE_LAYER } from "./look";
import { VIEW_F } from "./shared";
import { SQUARE_LAMPS } from "./scenery";
import { windmillSpot } from "../placement";
import { LANDMARKS } from "./themes";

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

// A little paper mill powered by the river.
function buildWatermill(seed, { x, z }) {
  const S = new Sheet('watermill:' + seed, { capacity: 4096 });
  S.addStatic(box(1.7, 0.25, 1.86, { x, z }), 'stone');
  S.addStatic(box(1.58, 1.48, 1.72, { x, z, y: 0.23 }), 'oat');
  S.addStatic(gable(x, z, 1.72, 1.92, 1.65, 0.72, 'z'), 'brick');
  S.addStatic(boxC(0.04, 0.96, 0.54, { x: x + 0.81, y: 0.72, z: z + 0.27 }), 'wood');
  S.addStatic(boxC(0.33, 0.39, 0.04, { x: x + 0.82, y: 1.24, z, ry: Math.PI / 2 }), 'mist');
  S.addStatic(cyl(0.13, 0.98, { x, y: 0.69, z: z + 1.55, rx: Math.PI / 2 }, 8), 'stone');
  S.finish();
  const wheel = new Sheet('waterwheel:' + seed, { capacity: 2048 });
  const paddles = [], rim = [];
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    for (const side of [-0.28, 0.28]) {
      rim.push(boxC(0.51, 0.09, 0.08, { x: -0.83 * Math.sin(a), y: 0.83 * Math.cos(a), z: side, rz: a }));
      if (!(i % 2)) rim.push(boxC(0.09, 0.84, 0.075, { x: -0.42 * Math.sin(a), y: 0.42 * Math.cos(a), z: side, rz: a }));
    }
    paddles.push(boxC(0.11, 0.24, 0.63, { x: -0.84 * Math.sin(a), y: 0.84 * Math.cos(a), rz: a + 0.35 }));
  }
  wheel.addStatic(merge(paddles), 'plank');
  wheel.addStatic(merge(rim), 'wood');
  wheel.addStatic(ball(0.2, { sz: 1.55 }, 9, 6), 'stone');
  wheel.finish();
  const rotor = new THREE.Group();
  rotor.position.set(x, 0.69, z + 1.55);
  rotor.add(wheel.group);
  return { sheets: [S, wheel], rotor, x, z };
}

// A landmark is drawn at the windmill's size; it stands LANDMARK_SCALE times as big, about its own spot, so the
// island can be told from far off. Its lights and the ground it keeps grow with it.
const LANDMARK_SCALE = 2.5;
function grown(landmark, { x, z }) {
  const k = LANDMARK_SCALE, at = (px, pz) => [x + (px - x) * k, z + (pz - z) * k];
  const outer = new THREE.Group();
  outer.position.set(x * (1 - k), 0, z * (1 - k));
  outer.scale.setScalar(k);
  outer.add(landmark.group);
  return {
    ...landmark,
    group: outer,
    glows: landmark.glows.map(([gx, gy, gz, r, ...rest]) => { const [px, pz] = at(gx, gz); return [px, gy * k, pz, r * k, ...rest]; }),
    blocks: landmark.blocks.map(([bx, bz, r]) => [...at(bx, bz), r * k]),
  };
}

// ------------------------------------------------------------------------------------------ together
/** What stands on an island for the decor it has unlocked. */
function buildDecor(seed, wild, unlocked, river, theme = 'farm') {
  const has = id => unlocked.includes(id);
  const group = new THREE.Group();
  const sheets = [];
  let chime = null, glow = null, mill = null, watermill = null, landmark = null;
  if (has('lanterns')) {
    const l = buildLanterns(seed);
    chime = buildChime(seed);
    glow = buildGlow(l.at);
    sheets.push(l.sheet, chime.arm, chime.sheet);
    group.add(l.sheet.group, chime.arm.group, chime.pivot, glow.mesh);
  }
  if (has('windmill')) {
    // the theme's own landmark takes the windmill's place; an unknown or missing one leaves the windmill
    const build = LANDMARKS[theme];
    if (build) {
      landmark = grown(build(seed, wild), windmillSpot(seed, wild));
      sheets.push(...landmark.sheets);
      group.add(landmark.group);
    } else {
      mill = buildWindmill(seed, wild);
      sheets.push(...mill.sheets);
      group.add(mill.sheets[0].group, mill.rotor);
    }
  }
  if (has('watermill') && !river.dry) {
    watermill = buildWatermill(seed, river.mill);
    sheets.push(...watermill.sheets);
    group.add(watermill.sheets[0].group, watermill.rotor);
  }
  let angle = 0, glowing = GLOW_SECONDS;
  // what shines after dark: the lanterns, and the windmill's window
  const glows = chime ? glow.at.map(([x, y, z]) => [x, y, z, 2.7, 1.25]) : [];
  if (mill) { const { x, z } = windmillSpot(seed, wild); glows.push([x + 0.92 * OUT, 2.45, z + 0.92 * OUT, 1.4]); }
  if (landmark) glows.push(...landmark.glows);
  return {
    group, sheets, glows,
    pools: glow?.at.map(([x, , z]) => [x, 0.080, z, 3.7, 3.7, 0.26]) ?? [],
    /** Where animals cannot walk: [x, z, r] in island space. */
    blocks() {
      const out = [];
      if (mill) { const { x, z } = windmillSpot(seed, wild); out.push([x, z, 1.6]); }
      if (landmark) out.push(...landmark.blocks);
      if (watermill) out.push([watermill.x, watermill.z, 1.3]);
      return out;
    },
    pulse() { if (glow) glowing = 0; },
    pulsing() { return glowing < GLOW_SECONDS; },
    // the sails turn and the chime swings only while there is motion
    update(dt, t, calm) {
      if (landmark) landmark.update(dt, t, calm);
      if (!calm) {
        if (mill) { angle = (angle + dt * 0.45) % (Math.PI * 2); mill.rotor.setRotationFromAxisAngle(mill.axis, -angle); }
        if (watermill) watermill.rotor.rotation.z = (watermill.rotor.rotation.z + dt * 1.15) % (Math.PI * 2);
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
      landmark?.dispose();
      if (glow) glow.dispose();
      group.removeFromParent();
    },
  };
}

export { buildDecor };
