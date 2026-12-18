/* eslint-disable */
// @ts-nocheck
import * as THREE from "three";
import { windmillSpot } from "../../placement";
import { ball, boxC, cone, cyl } from "../kit";
import { STROKE_LAYER } from "../look";
import { col } from "../palette";
import { RNG } from "../rng";
import { Sheet } from "../sheet";
import { colored } from "../styles";

const FACE = Math.PI / 4;
const snow = colored("chalk", "bay", {
  plain: true,
  solid: { fill: 0.99, lit: 0.98, deep: 0.12 },
  line: { width: 0.045, pressure: 0.58, over: 0, again: 0.08 },
});
const drift = { ...snow, line: null };

function drawPine(sheet, x, z, size, rng) {
  sheet.addStatic(cyl(0.14 * size, 1.1 * size, { x, z }, 7, 0.09 * size), "bark");
  const turn = rng.range(0, Math.PI * 2);
  for (let tier = 0; tier < 4; tier++) {
    const radius = (1.12 - tier * 0.2) * size;
    const height = (1.38 - tier * 0.09) * size;
    const y = (0.48 + tier * 0.59) * size;
    const ry = turn + tier;
    const pos = { x: x + rng.range(-0.04, 0.04), y, z: z + rng.range(-0.04, 0.04), ry };
    sheet.addStatic(cone(radius, height, pos, 11), "pine");
    // Leave a green skirt below each overlapping cap of snow.
    sheet.addStatic(cone(radius * 0.89, height * 0.83, { ...pos, y: y + height * 0.22 }, 11), snow);
  }
}

function drawSnowman(draw) {
  draw(ball(0.64, { y: 0.56, sy: 0.88 }), snow);
  draw(ball(0.48, { y: 1.29, sy: 0.94 }), snow);
  draw(ball(0.37, { y: 1.92 }), snow);
  draw(cyl(0.42, 0.075, { y: 2.19, rz: -0.1 }, 12), "ink");
  draw(cyl(0.26, 0.28, { x: 0.025, y: 2.24, rz: -0.1 }, 12, 0.23), "ink");
  draw(cyl(0.265, 0.075, { x: 0.025, y: 2.25, rz: -0.1 }, 12, 0.258), "brick");
  draw(cyl(0.385, 0.13, { y: 1.57 }, 14, 0.37), "red");
  draw(boxC(0.18, 0.41, 0.085, { x: 0.24, y: 1.47, z: 0.35, rz: 0.23, rx: -0.28 }), "red");
  draw(cone(0.068, 0.28, { y: 1.91, z: 0.32, rx: 1.5, ry: -0.17 }, 8), "clay");

  for (const side of [-1, 1]) {
    draw(ball(0.048, { x: side * 0.122, y: 2.02, z: 0.333 }, 8, 6), "tyre");
    const tilt = side * (side < 0 ? -1.04 : -0.87);
    draw(cyl(0.047, 0.64, { x: side * 0.38, y: 1.34, rz: tilt }, 6, 0.028), "bark");
    draw(cyl(0.027, 0.25, { x: side * 0.77, y: side < 0 ? 1.56 : 1.68, rz: -side * 0.12 }, 6, 0.014), "bark");
  }
  for (const [y, z] of [[1.36, 0.477], [1.14, 0.454], [0.85, 0.558]]) {
    draw(ball(0.054, { y, z }, 8, 6), "tyre");
  }
  for (const side of [-1, 0, 1]) {
    draw(ball(0.025, { x: side * 0.073, y: 1.78 + Math.abs(side) * 0.028, z: 0.344 }, 6, 5), "tyre");
  }
}

function drawFox(draw) {
  // A low winter coat, pointed ears and muzzle, with the brush curled beside it.
  draw(ball(0.34, { y: 0.35, z: -0.11, sz: 1.55, sy: 0.73 }), snow);
  draw(ball(0.29, { y: 0.41, z: 0.22, sy: 1.09 }), snow);
  draw(ball(0.23, { x: 0.26, y: 0.32, z: -0.58, sx: 2.2, sy: 0.73, sz: 0.87, ry: -0.48, rz: 0.19 }), snow);
  draw(ball(0.18, { x: 0.65, y: 0.37, z: -0.45, sx: 1.12, sy: 0.75, sz: 1.65, ry: -0.46 }), snow);
  for (const side of [-1, 1]) {
    draw(ball(0.13, { x: side * 0.17, y: 0.115, z: 0.37, sy: 0.63, sz: 1.35 }, 9, 6), snow);
  }
  draw(ball(0.27, { y: 0.65, z: 0.37, sy: 0.83, sz: 1.08 }), snow);
  draw(ball(0.165, { y: 0.584, z: 0.572, sy: 0.67, sz: 1.35 }, 10, 7), snow);
  for (const side of [-1, 1]) {
    const x = side * 0.158;
    // Pale pink inside each small, broad ear.
    draw(cone(0.128, 0.27, { x, y: 0.745, z: 0.308, sz: 0.58, rz: -side * 0.16 }, 7), snow);
    draw(cone(0.067, 0.143, { x: x + side * 0.017, y: 0.795, z: 0.359, sz: 0.31, rz: -side * 0.16 }, 7), "blush");
    draw(ball(0.033, { x: side * 0.156, y: 0.67, z: 0.585 }, 7, 5), "tyre");
  }
  draw(ball(0.052, { y: 0.59, z: 0.78, sy: 0.74 }, 8, 6), "tyre");
}

function buildSnowfall(x, z, rng) {
  const low = 0.28, span = 4.6;
  const flakes = Array.from({ length: 38 }, () => {
    const angle = rng.range(0, Math.PI * 2);
    const radius = Math.sqrt(rng.f()) * 2.65;
    return {
      x: x + Math.cos(angle) * radius,
      z: z + Math.sin(angle) * radius,
      height: rng.f() * span,
      speed: rng.range(0.27, 0.59),
      phase: rng.range(0, Math.PI * 2),
      size: rng.range(0.024, 0.071),
      tilt: rng.range(-0.5, 0.5),
    };
  });
  const geometry = new THREE.IcosahedronGeometry(1);
  const material = new THREE.MeshBasicMaterial({ color: col("card"), toneMapped: false });
  const mesh = new THREE.InstancedMesh(geometry, material, flakes.length);
  mesh.name = "Snowfall";
  mesh.layers.set(STROKE_LAYER);
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const flake = new THREE.Object3D();
  let elapsed = 0;

  function placeFlakes() {
    flakes.forEach(({ x, z, height, speed, phase, size, tilt }, i) => {
      const sway = Math.sin(phase + elapsed * 0.84) * 0.23;
      flake.position.set(x + sway, low + THREE.MathUtils.euclideanModulo(height - elapsed * speed, span), z - sway * 0.6);
      flake.rotation.z = tilt;
      flake.scale.set(size, size * 0.75, size);
      flake.updateMatrix();
      mesh.setMatrixAt(i, flake.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }

  placeFlakes();
  return {
    mesh,
    update(dt) { elapsed += dt; placeFlakes(); },
    dispose() { geometry.dispose(); material.dispose(); mesh.dispose(); },
  };
}

export function buildSnowLandmark(seed: string, wild: number): {
  group: THREE.Group;
  sheets: Sheet[];
  glows: [number, number, number, number, number?][];
  blocks: [number, number, number][];
  update(dt: number, t: number, calm: boolean): void;
  dispose(): void;
} {
  const { x, z } = windmillSpot(seed, wild);
  const rng = new RNG("snow:" + seed);
  const sheet = new Sheet("snow:" + seed);
  const group = new THREE.Group();
  const blocks: [number, number, number][] = [];
  const at = (u, v) => [x + (u + v) * Math.SQRT1_2, z + (v - u) * Math.SQRT1_2];

  for (const [u, v, rx, rz, height] of [[0, -0.37, 2.54, 1.63, 0.20], [-0.73, 0.83, 1.46, 1.12, 0.15], [1.08, 1.19, 1.21, 0.9, 0.13]]) {
    const [dx, dz] = at(u, v);
    sheet.addStatic(ball(1, { x: dx, y: 0.045, z: dz, sx: rx, sy: height, sz: rz, ry: FACE }, 18, 9), drift);
  }
  for (const [u, v, scale] of [[-1.57, -0.53, 0.9], [0.32, -1.39, 1.08], [1.78, -0.46, 0.72]]) {
    const [px, pz] = at(u, v);
    drawPine(sheet, px, pz, scale * rng.range(0.94, 1.06), rng);
    blocks.push([px, pz, 0.48 * scale]);
  }
  const figures = [
    [-0.70, 0.91, FACE - 0.10, 0.75, drawSnowman],
    [1.01, 1.36, FACE - 0.78, 0.72, drawFox],
  ] as const;
  for (const [u, v, angle, radius, drawFigure] of figures) {
    const [fx, fz] = at(u, v);
    drawFigure((geometry, style) => sheet.addStatic(geometry.rotateY(angle).translate(fx, 0.13, fz), style));
    blocks.push([fx, fz, radius]);
  }
  sheet.finish();

  const snowfall = buildSnowfall(x, z, rng.fork("flakes"));
  group.add(sheet.group, snowfall.mesh);
  return {
    group,
    sheets: [sheet],
    glows: [],
    blocks,
    update(dt, _t, calm) {
      if (!calm) snowfall.update(dt);
    },
    dispose() {
      sheet.dispose();
      snowfall.mesh.removeFromParent();
      snowfall.dispose();
      group.removeFromParent();
    },
  };
}
