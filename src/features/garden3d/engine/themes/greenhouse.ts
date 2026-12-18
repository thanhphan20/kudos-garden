/* eslint-disable */
// @ts-nocheck
import * as THREE from "three";
import { windmillSpot } from "../../placement";
import { ball, boxC, cyl, gable, merge } from "../kit";
import { STROKE_LAYER } from "../look";
import { col } from "../palette";
import { RNG } from "../rng";
import { Sheet } from "../sheet";
import { registerStyles, STYLES } from "../styles";

// Pale blue-green panes, thinner than the stock glass so they read as see-through; the warmth after dark comes from the glow pool.
registerStyles({ greenhouse_roof: { ...STYLES.glass, solid: { ...STYLES.glass.solid, color: "#e3f6ee", fill: 0.5, deep: 0 } } });
registerStyles({ greenhouse_glass: { ...STYLES.glass, solid: { ...STYLES.glass.solid, color: "#b9e2d3", fill: 0.55, deep: 0 } } });

const FACE = Math.PI / 4;
const PITCH = 1.0; // roof rise over a half-depth of 0.75
const turn = (x, z) => [x * Math.cos(FACE) + z * Math.sin(FACE), -x * Math.sin(FACE) + z * Math.cos(FACE)];

// Warm motes rising out of the roof vent; they only drift when motion is allowed.
function buildMotes(x, z, rng) {
  const span = 2.2;
  const motes = Array.from({ length: 14 }, () => ({
    x: x + rng.range(-0.9, 0.9), z: z + rng.range(-0.9, 0.9), height: rng.f() * span,
    speed: rng.range(0.12, 0.26), phase: rng.range(0, Math.PI * 2), size: rng.range(0.025, 0.055),
  }));
  const geometry = new THREE.IcosahedronGeometry(1);
  const material = new THREE.MeshBasicMaterial({ color: col("butter"), toneMapped: false });
  const mesh = new THREE.InstancedMesh(geometry, material, motes.length);
  mesh.name = "Motes";
  mesh.layers.set(STROKE_LAYER);
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const o = new THREE.Object3D();
  let elapsed = 0;
  const place = () => {
    motes.forEach((m, i) => {
      const sway = Math.sin(m.phase + elapsed * 0.7) * 0.12;
      o.position.set(m.x + sway, 1.9 + THREE.MathUtils.euclideanModulo(m.height + elapsed * m.speed, span), m.z - sway);
      o.scale.setScalar(m.size);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  place();
  return { mesh, update(dt) { elapsed += dt; place(); }, dispose() { geometry.dispose(); material.dispose(); mesh.dispose(); } };
}

export function buildGreenhouseLandmark(seed: string, wild: number): {
  group: THREE.Group;
  sheets: Sheet[];
  glows: [number, number, number, number, number?][];
  blocks: [number, number, number][];
  update(dt: number, t: number, calm: boolean): void;
  dispose(): void;
} {
  const { x, z } = windmillSpot(seed, wild);
  const rng = new RNG("greenhouse:" + seed);
  const sheet = new Sheet("greenhouse:" + seed);
  const group = new THREE.Group();
  const blocks: [number, number, number][] = [];
  // Everything is modelled round the spot, turned to face the camera like the windmill.
  const put = (g, style) => sheet.addStatic(g.rotateY(FACE).translate(x, 0.05, z), style);

  put(boxC(2.5, 0.2, 1.7, { y: 0.1 }), "stone");
  put(boxC(2.2, 0.9, 1.5, { y: 0.65 }), "greenhouse_glass");
  put(gable(0, 0, 2.2, 1.5, 1.1, PITCH, "x", 0.08), "greenhouse_roof");
  // Frame: corner and mullion posts, rails, and rafters over the pitched glass roof.
  const posts = [];
  for (const sx of [-1.1, -0.55, 0, 0.55, 1.1]) for (const sz of [-0.75, 0.75]) {
    if (sz > 0 && Math.abs(sx - 0.35) < 0.3) continue; // the door
    posts.push(boxC(0.06, 0.95, 0.06, { x: sx, y: 0.65, z: sz }));
  }
  for (const sz of [-0.75, 0, 0.75]) for (const sx of [-1.1, 1.1]) posts.push(boxC(0.06, 0.95, 0.06, { x: sx, y: 0.65, z: sz }));
  posts.push(boxC(2.3, 0.07, 0.07, { y: 1.1, z: -0.75 }), boxC(2.3, 0.07, 0.07, { y: 1.1, z: 0.75 }), boxC(2.3, 0.08, 0.08, { y: 1.1 + PITCH + 0.03 }));
  posts.push(boxC(2.3, 0.04, 0.04, { y: 0.65, z: -0.75 }), boxC(0.04, 0.04, 1.5, { x: -1.1, y: 0.65 }), boxC(0.04, 0.04, 1.5, { x: 1.1, y: 0.65 }));
  for (const sx of [-1.1, -0.55, 0, 0.55, 1.1]) for (const s of [-1, 1])
    posts.push(boxC(0.05, 0.04, Math.hypot(0.75, PITCH), { x: sx, y: 1.1 + PITCH / 2 + 0.03, z: s * 0.375, rx: -s * Math.atan2(PITCH, 0.75) }));
  put(merge(posts), "wood");
  put(boxC(0.42, 0.78, 0.08, { x: 0.35, y: 0.59, z: 0.77 }), "wood");
  put(cyl(0.07, 0.22, { x: -0.6, y: 1.8 }, 8), "brick");

  // Potted plants and a watering can on the doorstep.
  const pots = [[-1.35, 0.95, 0.15], [-0.95, 1.1, 0.12], [1.5, 0.9, 0.14], [1.2, 1.15, 0.1]];
  for (const [px, pz, r] of pots) {
    put(cyl(r, r * 2.1, { x: px, z: pz }, 10, r * 0.72), "brick");
    put(ball(r * 1.15, { x: px, y: r * 2.5, z: pz, sy: 0.9 }, 9, 6), "foliage");
  }
  put(cyl(0.13, 0.22, { x: 0.35, z: 1.25 }, 10), "bay");
  put(cyl(0.035, 0.26, { x: 0.5, y: 0.2, z: 1.25, rz: -0.9 }, 6), "bay");
  put(boxC(0.03, 0.16, 0.12, { x: 0.22, y: 0.3, z: 1.25 }), "bay");

  for (const [bx, bz, r] of [[0, 0, 1.3], [-1.15, 1.0, 0.4], [1.35, 1.0, 0.4], [0.35, 1.25, 0.2]]) {
    const [rx, rz] = turn(bx, bz);
    blocks.push([x + rx, z + rz, r]);
  }
  sheet.finish();

  const motes = buildMotes(x, z, rng.fork("motes"));
  group.add(sheet.group, motes.mesh);
  return {
    group,
    sheets: [sheet],
    glows: [[x, 1.2, z, 4.2, 3], [x, 0.25, z, 3.6, 2.4]],
    blocks,
    update(dt, _t, calm) { if (!calm) motes.update(dt); },
    dispose() {
      motes.mesh.removeFromParent();
      motes.dispose();
      group.removeFromParent();
    },
  };
}
