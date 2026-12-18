/* eslint-disable */
// @ts-nocheck
// The tropical isle's landmark: a thatched beach hut on stilts, a hammock slung between two palms, a few more
// coconut palms that sway in the wind, and a rim of sand. Stands where the windmill would.
import * as THREE from "three";
import { ball, boxC, cone, cyl, merge } from "../kit";
import { Sheet } from "../sheet";
import { registerStyles, STYLES } from "../styles";

// A warmer, fuller sand than the stock one, so the beach does not fade to an outline after dark.
registerStyles({ tropical_cloth: { ...STYLES.butter, solid: { ...STYLES.butter.solid, color: "#4fb3bf", fill: 1 } } });
registerStyles({ tropical_sand: { ...STYLES.sand, solid: { ...STYLES.sand.solid, color: "#ebd18a", fill: 1 } } });
import { RNG } from "../rng";
import { countrysideReserved, windmillSpot } from "../../placement";

// a leaning trunk in short stacked pieces, with a crown of drooping fronds and a few coconuts
function palm(x, z, h, lean, turn, rng, trunk, crown, nuts) {
  const dx = Math.cos(turn) * lean, dz = Math.sin(turn) * lean, segs = 5;
  for (let i = 0; i < segs; i++) {
    const t = i / segs, k = (t + 0.5 / segs);
    trunk.push(cyl(0.2 - 0.07 * t, h / segs + 0.05, { x: x + dx * t * t, y: h * t, z: z + dz * t * t, rz: 0 }, 7, 0.2 - 0.07 * (t + 1 / segs)));
  }
  const cx = x + dx, cz = z + dz, n = 7 + rng.int(2);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rng.f() * 0.3, len = 1.7 + rng.f() * 0.4, drop = 0.55 + rng.f() * 0.35;
    // a frond: a long flat leaf that rises, then droops past its middle
    for (let s = 0; s < 3; s++) {
      const d = 0.5 + s * 0.62, y = h + 0.25 - drop * s * s * 0.45 + (s === 0 ? 0.12 : 0);
      crown.push(ball(0.5, { x: cx + Math.cos(a) * d, y, z: cz + Math.sin(a) * d, sx: 0.62 - s * 0.1, sy: 0.07, sz: 0.2 - s * 0.03, ry: -a, rz: -0.3 - s * 0.35 }, 8, 4));
    }
  }
  for (let i = 0; i < 3; i++) nuts.push(ball(0.15, { x: cx + Math.cos(i * 2.1) * 0.22, y: h - 0.12, z: cz + Math.sin(i * 2.1) * 0.22 }, 7, 5));
  return [cx, h, cz];
}

function buildTropicalLandmark(seed, wild) {
  const rng = new RNG("tropical:" + seed);
  const { x, z } = windmillSpot(seed, wild);
  const sheets = [], glows = [], blocks = [[x, z, 1.8]];

  // ---- the beach: flat patches of sand, round the hut and out toward the water
  const sand = new Sheet("tropical-sand:" + seed, { capacity: 512 });
  const rim = [cyl(3.6, 0.07, { x, z }, 20)];
  for (let i = 0; i < 5; i++) {
    const a = rng.f() * Math.PI * 2, d = 2.4 + rng.f() * 2;
    rim.push(cyl(1.3 + rng.f() * 0.8, 0.06, { x: x + Math.cos(a) * d, z: z + Math.sin(a) * d }, 14));
  }
  sand.addStatic(merge(rim), "tropical_sand");
  sand.finish();
  sheets.push(sand);

  // ---- the hut: stilts, a plank floor, bamboo walls and a deep thatched roof
  const hut = new Sheet("tropical-hut:" + seed, { capacity: 4096 });
  const hx = x, hz = z, fl = 0.7;
  hut.addStatic(merge([[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]].map(([a, b]) => cyl(0.1, fl, { x: hx + a, z: hz + b }, 6))), "wood");
  hut.addStatic(boxC(2.3, 0.14, 2.3, { x: hx, y: fl + 0.07, z: hz }), "plank");
  hut.addStatic(boxC(1.9, 1.25, 1.9, { x: hx, y: fl + 0.14 + 0.62, z: hz }), "kraft");
  hut.addStatic(boxC(0.6, 0.85, 0.06, { x: hx, y: fl + 0.14 + 0.43, z: hz + 0.97 }), "graphite");
  hut.addStatic(boxC(0.4, 0.4, 0.06, { x: hx + 0.97, y: fl + 0.95, z: hz, ry: Math.PI / 2 }), "butter");
  hut.addStatic(cone(2, 1.5, { x: hx, y: fl + 1.35, z: hz, ry: Math.PI / 4 }, 4), "butter");
  hut.addStatic(cyl(0.05, 0.4, { x: hx, y: fl + 2.8, z: hz }, 5), "wood");
  // a few steps down to the sand
  hut.addStatic(merge([0, 1].map((i) => boxC(0.7, 0.1, 0.35, { x: hx, y: 0.15 + i * 0.28, z: hz + 1.5 - i * 0.28 }))), "plank");
  hut.finish();
  sheets.push(hut);
  glows.push([hx + 0.97, fl + 0.95, hz, 1.3]);

  // ---- the palms (they sway); two of them hold the hammock
  const trunk = [], crown = [], nuts = [];
  const pa = palm(x - 3.1, z + 2.9, 3.8, 0.9, 0.5, rng, trunk, crown, nuts);
  const pb = palm(x + 1.1, z + 3.7, 3.7, -0.8, 2.4, rng, trunk, crown, nuts);
  const reserved = countrysideReserved(seed, wild);
  const clear = (px, pz) => reserved.every((c) => Math.hypot(c.x - px, c.z - pz) > c.r + 0.6);
  const out = [[x + 3.6, z - 1.2], [x - 3.4, z - 3.2], [x + 4.2, z + 1.4]];
  for (const [px, pz] of out) {
    if (!clear(px, pz)) continue;
    palm(px, pz, 3.2 + rng.f() * 0.8, 0.5 + rng.f() * 0.7, rng.f() * 6.3, rng, trunk, crown, nuts);
    blocks.push([px, pz, 0.5]);
  }
  blocks.push([pa[0], pa[2], 0.5], [pb[0], pb[2], 0.5]);
  const palms = new Sheet("tropical-palms:" + seed, { capacity: 4096, sway: { base: 0, amp: 1.1 } });
  palms.addStatic(merge(trunk), "kraft");
  palms.addStatic(merge(crown), "leaf");
  palms.addStatic(merge(nuts), "brick");
  palms.finish();
  sheets.push(palms);

  // ---- the hammock: cloth slung low between the two trunks, gathered at the ends, sagging in the middle
  const HOOK = 1.45, SAG = 0.95;
  const hook = (px, pz, h, lean, turn) => { const t = HOOK / h; return [px + Math.cos(turn) * lean * t * t, pz + Math.sin(turn) * lean * t * t]; };
  const a = hook(x - 3.1, z + 2.9, 3.8, 0.9, 0.5), b = hook(x + 1.1, z + 3.7, 3.7, -0.8, 2.4);
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], span = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const ham = new Sheet("tropical-hammock:" + seed, { capacity: 1024 });
  const cloth = [], N = 9;
  for (let i = 0; i < N; i++) {
    const t = (i + 0.5) / N, sag = Math.sin(Math.PI * t) * SAG, slope = Math.atan(-Math.cos(Math.PI * t) * SAG * Math.PI / span);
    const w = 0.3 + 0.7 * Math.sin(Math.PI * t) ** 0.5;
    cloth.push(boxC(span / N / Math.cos(slope) + 0.03, 0.08, w, { x: (t - 0.5) * span, y: -sag, rz: slope }));
  }
  ham.addStatic(merge(cloth), "tropical_cloth");
  ham.finish();
  sheets.push(ham);
  const swing = new THREE.Group();
  swing.position.set(mid[0], HOOK, mid[1]);
  swing.rotation.y = -yaw;
  const inner = new THREE.Group();
  inner.add(ham.group);
  swing.add(inner);

  const group = new THREE.Group();
  group.add(sand.group, hut.group, palms.group, swing);
  return {
    group, sheets, glows, blocks,
    // the hammock rocks, only while there is motion (the palms sway in the shader, which is still when calm)
    update(dt, t, calm) { if (!calm) inner.rotation.x = Math.sin(t * 1.1) * 0.07; },
    dispose() { group.removeFromParent(); },
  };
}

export { buildTropicalLandmark };
