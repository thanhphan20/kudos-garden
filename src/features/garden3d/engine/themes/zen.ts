/* eslint-disable */
// @ts-nocheck
// The zen landmark: a torii gate at the front, raked sand with stones, a koi pond with two fish,
// a stone lantern and a cherry tree shedding petals. Stands where the windmill would.
import * as THREE from "three";
import { PAL, rgb } from "../palette";
import { ball, boxC, cone, cyl, merge } from "../kit";
import { Sheet } from "../sheet";
import { colored } from "../styles";
import { RNG } from "../rng";
import { windmillSpot } from "../../placement";

const SAND_TOP = 0.1;
const sand = colored(PAL.sandy, 'kraft', { plain: true, cover: 0.96 });
const water = colored(PAL.aqua, 'bay', { plain: true });

/** Build the zen landmark for an island. Returns the same shape as the other landmarks. */
export function buildZenLandmark(seed, wild) {
  const spot = windmillSpot(seed, wild);
  const at = (dx, dz) => [spot.x + dx, spot.z + dz];
  const rng = new RNG('zen:' + seed);
  const [sx0, sz0] = at(0, 0);

  // ---------------------------------------------------------------- raked sand, stones and the pond edge
  const ground = new Sheet('zen-ground:' + seed, { capacity: 4096 });
  ground.addStatic(cyl(2.2, SAND_TOP, { x: sx0, z: sz0 }, 18), sand);
  const stones = [[0.25, 0.35, 0.22], [-0.35, 0.05, 0.3], [-0.1, -1.1, 0.18]].map(([dx, dz, r]) => ({ ...spotPt(dx, dz), r }));
  const [px, pz] = at(0.95, -0.5);
  ground.addStatic(cyl(0.8, 0.06, { x: px, y: SAND_TOP, z: pz }, 16), water);
  const edge = [];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    edge.push(ball(0.1, { x: px + Math.cos(a) * 0.86, y: SAND_TOP + 0.02, z: pz + Math.sin(a) * 0.86, sy: 0.6 }, 8, 6));
  }
  ground.addStatic(merge(edge), 'stone');
  ground.addStatic(merge(stones.map(s => ball(s.r, { x: s.x, y: SAND_TOP, z: s.z, sy: 0.6 }, 10, 8))), 'stone');
  // rake lines: long wavy passes over the sand, then rings round each stone
  const y = SAND_TOP + 0.005;
  for (let z = -1.8; z <= 1.8; z += 0.28) {
    const half = Math.sqrt(Math.max(0, 2.0 * 2.0 - z * z));
    const pts = [];
    for (let i = 0; i <= 8; i++) {
      const x = -half + (2 * half) * i / 8;
      pts.push(sx0 + x, y, sz0 + z + Math.sin(i * 0.9 + z) * 0.03);
    }
    ground.stroke('pencil', pts, { width: 0.02, color: rgb('soft'), pressure: 0.4, seed: z * 7, taper: 0.5, order0: 0.2, order1: 0.5 });
  }
  for (const s of stones) for (const extra of [0.42, 0.66]) {
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const a = i / 24 * Math.PI * 2;
      pts.push(s.x + Math.cos(a) * (s.r + extra), y, s.z + Math.sin(a) * (s.r + extra) * 0.8);
    }
    ground.stroke('pencil', pts, { width: 0.02, color: rgb('soft'), pressure: 0.4, seed: extra * 9 + s.x, taper: 0.5, order0: 0.2, order1: 0.5 });
  }
  ground.finish();

  // ---------------------------------------------------------------- torii, stone lantern, cherry tree
  const structure = new Sheet('zen-structure:' + seed, { capacity: 4096 });
  const [tx, tz] = at(0.1, 1.55);
  const TORII_W = 0.75;
  for (const side of [-1, 1]) {
    structure.addStatic(cyl(0.1, 2.4, { x: tx + side * TORII_W, y: 0, z: tz }, 8), 'red');
    structure.addStatic(boxC(0.36, 0.14, 0.3, { x: tx + side * (TORII_W + 0.12), y: 2.42, z: tz, rz: side * 0.22 }), 'graphite');
  }
  structure.addStatic(boxC(TORII_W * 2 + 0.4, 0.16, 0.34, { x: tx, y: 2.34, z: tz }), 'graphite');
  structure.addStatic(boxC(TORII_W * 2 + 0.1, 0.12, 0.14, { x: tx, y: 1.85, z: tz }), 'red');

  const [lx, lz] = at(-1.0, -0.4);
  structure.addStatic(cyl(0.3, 0.2, { x: lx, y: SAND_TOP, z: lz }, 10), 'stone');
  structure.addStatic(cyl(0.12, 0.5, { x: lx, y: SAND_TOP + 0.2, z: lz }, 8), 'stone');
  structure.addStatic(boxC(0.36, 0.5, 0.36, { x: lx, y: SAND_TOP + 0.95, z: lz }), 'oat');
  structure.addStatic(cone(0.45, 0.35, { x: lx, y: SAND_TOP + 1.45, z: lz, ry: Math.PI / 4 }, 4), 'stone');
  structure.addStatic(ball(0.07, { x: lx, y: SAND_TOP + 1.85, z: lz }, 8, 6), 'stone');
  const lampY = SAND_TOP + 1.0;

  const [trX, trZ] = at(-1.25, 0.7);
  structure.addStatic(cyl(0.12, 1.5, { x: trX, y: SAND_TOP, z: trZ }, 7), 'wood');
  const blossoms = [], dots = [];
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2 + rng.f() * 0.4, r = 0.35 + rng.f() * 0.35;
    const cx = trX + Math.cos(a) * r, cz = trZ + Math.sin(a) * r, cy = 2.1 + rng.f() * 0.5;
    blossoms.push(ball(0.5 + rng.f() * 0.15, { x: cx, y: cy, z: cz }, 10, 8));
    dots.push(ball(0.06, { x: cx + Math.cos(a) * 0.35, y: cy + 0.25, z: cz + Math.sin(a) * 0.35 }, 6, 4));
  }
  structure.addStatic(merge(blossoms), 'blush');
  structure.addStatic(merge(dots), 'fig');
  structure.finish();

  // ---------------------------------------------------------------- koi: two fish that circle the pond
  const koi = new Sheet('zen-koi:' + seed, { capacity: 512 });
  const fish = [[0.42, 0.2, 0, 'clay'], [-0.28, 0.2, -0.3, 'card']];
  for (const [x, y, z, colour] of fish) {
    koi.addStatic(ball(0.1, { x, y, z, sx: 2.6, sy: 0.6, sz: 1, ry: 0.4 }, 10, 6), colour);
  }
  koi.finish();
  const koiPivot = new THREE.Group();
  koiPivot.position.set(px, 0, pz);
  koiPivot.add(koi.group);

  // ---------------------------------------------------------------- petals that drift round the tree
  const petalSheet = new Sheet('zen-petals:' + seed, { capacity: 512 });
  for (let i = 0; i < 14; i++) {
    const a = rng.f() * Math.PI * 2, r = 0.5 + rng.f() * 0.9, y = 1.2 + rng.f() * 1.8;
    petalSheet.addStatic(ball(0.05, { x: Math.cos(a) * r, y, z: Math.sin(a) * r, sx: 1.8, sy: 0.35, ry: a }, 6, 4), 'blush');
  }
  petalSheet.finish();
  const petalPivot = new THREE.Group();
  petalPivot.position.set(trX, 0, trZ);
  petalPivot.add(petalSheet.group);

  // ---------------------------------------------------------------- one group, and the bits that move
  const group = new THREE.Group();
  group.add(ground.group, structure.group, koiPivot, petalPivot);
  const sheets = [ground, structure, koi, petalSheet];

  return {
    group,
    sheets,
    // the lantern's window after dark: [x, y, z, r, k]
    glows: [[lx, lampY, lz, 1.3, 1.0]],
    // where animals cannot walk: [x, z, r] in island space
    blocks: [[lx, lz, 0.42], [trX, trZ, 0.3], [px, pz, 0.85], [tx - TORII_W, tz, 0.15], [tx + TORII_W, tz, 0.15]],
    // the fish circle and the petals turn only while there is motion
    update(dt, t, calm) {
      if (calm) return;
      koiPivot.rotation.y = t * 0.4;
      petalPivot.rotation.y = -t * 0.06;
      petalPivot.position.y = Math.sin(t * 0.7) * 0.05;
    },
    dispose() {
      for (const S of sheets) S.dispose();
      group.removeFromParent();
    },
  };

  function spotPt(dx, dz) {
    const [x, z] = at(dx, dz);
    return { x, z };
  }
}
