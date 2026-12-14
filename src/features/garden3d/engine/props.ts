/* eslint-disable */
// @ts-nocheck
// The things that lie about a gardener's lot: a scarecrow, a wheelbarrow, watering cans, baskets of vegetables,
// terracotta pots and short picket fences. Drawn with the same kit and crayons as the rest of the scenery.
import { rgb } from "./palette";
import { stringLights } from "./light-layout";
import { ball, box, boxC, cone, cyl, merge, tf } from "./kit";
import * as THREE from "three";

function buildScarecrow(S, x, z) {
  // it faces the camera: arms along the picture, not into it
  const ry = Math.PI / 4, ax = Math.SQRT1_2, at = (side, y, out = 0) => ({ x: x + side * ax + out * ax, y, z: z - side * ax + out * ax, ry });
  S.addStatic(cyl(0.07, 1.5, { x, z }, 6), 'wood');
  S.addStatic(box(1.5, 0.09, 0.09, at(0, 1.3)), 'wood');
  S.addStatic(box(0.55, 0.65, 0.3, at(0, 0.85)), 'clay');
  S.addStatic(merge([box(0.45, 0.17, 0.2, at(0.45, 1.26)), box(0.45, 0.17, 0.2, at(-0.45, 1.26))]), 'clay');
  S.addStatic(ball(0.26, { x, y: 1.75, z }, 10, 8), 'oat');
  S.addStatic(merge([ball(0.035, at(0.09, 1.8, 0.33), 6, 4), ball(0.035, at(-0.09, 1.8, 0.33), 6, 4)]), 'graphite');
  S.addStatic(cyl(0.44, 0.04, { x, y: 1.93, z }, 12), 'mustard');
  S.addStatic(cone(0.25, 0.36, { x, y: 1.96, z }, 10), 'mustard');
  // straw poking out of the cuffs and the shirt
  for (const [side, y, dy] of [[0.74, 1.34, 0], [-0.74, 1.34, 0], [0, 0.86, -0.2]]) {
    for (let i = 0; i < 5; i++) {
      const s = side + (i - 2) * (dy ? 0.09 : 0.02), a = at(s, y), b = at(s + (dy ? (i - 2) * 0.03 : Math.sign(side) * 0.2), y + (dy || (i - 2) * 0.07));
      S.stroke('crayon', [a.x, a.y, a.z, b.x, b.y, b.z], { width: 0.05, color: rgb('#d9a63a'), pressure: 1, seed: i * 7 + side, taper: 0.8, order0: 0.6, order1: 0.9 });
    }
  }
}

// drawn about its own middle, lying along x, then turned to lie along z when asked
function parts(kind) {
  if (kind === 'wheelbarrow') {
    const tray = new THREE.CylinderGeometry(0.42, 0.26, 0.34, 4).rotateY(Math.PI / 4).scale(1.35, 1, 1).translate(0, 0.45, 0);
    return [
      [tray, 'red'],
      [cyl(0.19, 0.1, { rx: Math.PI / 2, x: 0.52, y: 0.19, z: -0.05 }, 12), 'graphite'],
      [merge([box(0.6, 0.06, 0.05, { x: -0.55, y: 0.4, z: 0.2, rz: 0.12 }), box(0.6, 0.06, 0.05, { x: -0.55, y: 0.4, z: -0.2, rz: 0.12 }), box(0.06, 0.3, 0.05, { x: -0.3, z: 0.2 }), box(0.06, 0.3, 0.05, { x: -0.3, z: -0.2 })]), 'wood'],
      [merge([ball(0.14, { x: -0.1, y: 0.62, z: 0.05 }, 8, 6), ball(0.12, { x: 0.18, y: 0.6, z: -0.08 }, 8, 6)]), 'foliage'],
    ];
  }
  if (kind === 'wateringCan') {
    return [
      [cyl(0.2, 0.36, { x: -0.05 }, 12, 0.17), 'sky'],
      [merge([cyl(0.035, 0.42, { x: 0.08, y: 0.1, rz: -0.95 }, 6), cyl(0.06, 0.06, { x: 0.42, y: 0.32, rz: -0.95 }, 8, 0.09)]), 'sky'],
      [new THREE.TorusGeometry(0.15, 0.025, 5, 10, Math.PI).translate(-0.05, 0.36, 0), 'bay'],
    ];
  }
  if (kind === 'basket') {
    return [
      [cyl(0.24, 0.24, {}, 12, 0.33), 'kraft'],
      [merge([ball(0.11, { x: -0.1, y: 0.29, z: 0.05 }, 8, 6), ball(0.1, { x: 0.12, y: 0.28, z: 0.1 }, 8, 6)]), 'red'],
      [merge([ball(0.12, { x: 0.06, y: 0.29, z: -0.1 }, 8, 6), cone(0.055, 0.26, { x: -0.04, y: 0.32, z: -0.08, rz: 1.2 }, 6)]), 'mustard'],
      [ball(0.09, { x: 0.02, y: 0.34, z: 0.04, sy: 0.8 }, 8, 6), 'foliage'],
    ];
  }
  if (kind === 'pots') {
    return [
      [merge([cyl(0.15, 0.32, { x: -0.3 }, 10, 0.21), cyl(0.11, 0.23, { x: 0.13, z: 0.07 }, 10, 0.15), cyl(0.09, 0.18, { x: 0.41, z: -0.08 }, 10, 0.12)]), 'pot'],
      [merge([ball(0.19, { x: -0.3, y: 0.43 }, 8, 6), ball(0.11, { x: 0.13, y: 0.29, z: 0.07 }, 8, 6)]), 'foliage'],
      [ball(0.07, { x: -0.26, y: 0.6 }, 8, 6), 'blush'],
    ];
  }
  const pickets = [];
  for (let i = 0; i < 5; i++) pickets.push(box(0.11, 0.52, 0.05, { x: -0.6 + i * 0.3 }), cone(0.075, 0.1, { x: -0.6 + i * 0.3, y: 0.52 }, 4));
  for (const y of [0.16, 0.38]) pickets.push(box(1.35, 0.05, 0.03, { y }));
  return [[merge(pickets), 'card']];
}

function buildTool(S, { kind, x, z, turn }, bulbs) {
  for (const [geo, style] of parts(kind)) S.addStatic(tf(geo, { ry: turn ? -Math.PI / 2 : 0, x, z }), style);
  if (kind === 'fence' && bulbs) {
    const a = turn ? [x + 0.06, 0.6, z - 0.6] : [x - 0.6, 0.6, z + 0.06];
    const b = turn ? [x + 0.06, 0.6, z + 0.6] : [x + 0.6, 0.6, z + 0.06];
    stringLights(bulbs, pts => S.addWire(pts, 'crayon_graphite_thin'), a, b, 0.10);
  }
}

function buildBirdbath(S, x, z, s = 1) {
  S.addStatic(cyl(0.12 * s, 0.6 * s, { x, z }, 10), 'stone');
  S.addStatic(cyl(0.38 * s, 0.12 * s, { x, y: 0.6 * s, z }, 14, 0.42 * s), 'stone');
  S.addStatic(cyl(0.32 * s, 0.02 * s, { x, y: 0.71 * s, z }, 14), 'water');
}

function buildGnome(S, x, z, s = 1, coat = 'bay', hat = 'red') {
  S.addStatic(cone(0.15 * s, 0.32 * s, { x, z }, 10), coat);
  S.addStatic(ball(0.085 * s, { x, y: 0.38 * s, z }, 10, 7), 'oat');
  S.addStatic(cone(0.08 * s, 0.16 * s, { x: x + 0.05 * s, y: 0.26 * s, z: z + 0.05 * s, rz: Math.PI }, 8), 'card');
  S.addStatic(cone(0.09 * s, 0.26 * s, { x, y: 0.43 * s, z }, 10), hat);
}

// Glazing faces +z. The warm overlay leaves the chalk-painted mullions open.
function buildWindow(S, lights, x, y, z, width, height) {
  S.addStatic(boxC(width + 0.12, height + 0.12, 0.07, { x, y, z }), 'wood');
  S.addStatic(boxC(width, height, 0.04, { x, y, z: z + 0.032 }), 'mist');
  S.addStatic(merge([
    boxC(0.04, height, 0.03, { x, y, z: z + 0.055 }),
    boxC(width, 0.04, 0.03, { x, y, z: z + 0.055 }),
  ]), 'wood');
  lights.panes.push([x, y, z + 0.061, width, height]);
  lights.glows.push([x, y, z + 0.065, Math.max(width, height) * 2.5, 0.40]);
}

function buildPorchLight(S, lights, x, y, z) {
  S.addStatic(boxC(0.19, 0.27, 0.10, { x, y, z }), 'graphite');
  S.addStatic(boxC(0.13, 0.16, 0.11, { x, y, z: z + 0.035 }), 'butter');
  lights.bulbs.push([x, y, z + 0.10, 0.67, 0.9]);
  lights.pools.push([x, 0.050, z + 0.72, 3.1, 2.2, 0.36]);
}

export { buildBirdbath, buildGnome, buildPorchLight, buildScarecrow, buildTool, buildWindow };
