/* eslint-disable */
// @ts-nocheck
import * as THREE from "three";
import { windmillSpot } from "../../placement";
import { ball, cyl, merge, slabShape } from "../kit";
import { rgb } from "../palette";
import { RNG } from "../rng";
import { Sheet } from "../sheet";
import { colored, STYLES } from "../styles";

const FACE = Math.PI / 4;
const H = Math.SQRT1_2;
const TAU = Math.PI * 2;
const dunePaint = { ...STYLES.sand, line: null };
const shallowWater = colored("aqua", null, { plain: true, line: { width: 0 } });
const deepWater = colored("jade", null, { plain: true, line: { width: 0 } });
const leafPaint = ["moss", "leaf", "olive"].map((color) =>
  colored(color, "moss", { plain: true, line: { width: 0.034, again: 0 } }),
);

function dune(ground, x, z, width, depth, height) {
  const surface = new THREE.PlaneGeometry(width, depth, 18, 12).rotateX(
    -Math.PI / 2,
  );
  const points = surface.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const u = (2 * points.getX(i)) / width;
    const v = (2 * points.getZ(i)) / depth;
    // The leeward slope falls faster from a crest that bends toward the ends.
    const crest = -0.23 + 0.45 * u * u;
    const across = (v - crest) / (v > crest ? 1 - crest : 1 + crest);
    const rise =
      Math.max(0, 1 - u * u) ** 2 *
      Math.max(0, 1 - across * across) ** (v > crest ? 4 : 1.8);
    points.setY(i, -0.025 + height * rise);
  }
  surface.computeVertexNormals();
  ground.addStatic(surface.translate(x, 0, z).rotateY(FACE), dunePaint);
}

function stroke(sheet, points, color, width, seed) {
  sheet.stroke(
    "crayon",
    points.flatMap(([x, y, z]) => [(x + z) * H, y, (z - x) * H]),
    {
      color: rgb(color),
      width,
      seed,
      pressure: 0.88,
      taper: 0.8,
      order0: 0.55,
      order1: 0.9,
    },
  );
}

function spring(ground, ripples, rng) {
  const shore = Array.from({ length: 28 }, (_, i) => {
    const angle = (i * TAU) / 28;
    const r = 1 + 0.11 * Math.sin(3 * angle + 0.7) + rng.range(-0.025, 0.025);
    return [1.31 * r * Math.cos(angle), 0.91 * r * Math.sin(angle)];
  });
  for (const [size, y, paint] of [
    [1.13, 0.026, dunePaint],
    [1, 0.039, shallowWater],
    [0.76, 0.052, deepWater],
  ]) {
    ground.addStatic(
      slabShape(
        shore.map(([x, z]) => [-0.59 + size * x, 0.42 + size * z]),
        y,
        0.008,
      ).rotateY(FACE),
      paint,
    );
  }
  for (const [x, z, length] of [
    [-1.3, 0.28, 0.5],
    [-0.58, 0.51, 0.64],
    [-0.17, 0.11, 0.41],
    [-0.96, 0.77, 0.34],
  ]) {
    stroke(
      ripples,
      [
        [x, 0.09, z],
        [x + length * 0.45, 0.09, z - 0.044],
        [x + length, 0.09, z],
      ],
      "mist",
      0.072,
      rng.f() * 1000,
    );
  }
  const stones = [
    [-1.78, 0.69],
    [-1.62, 0.81],
    [-1.45, 0.95],
    [0.59, -0.14],
    [0.7, -0.04],
  ];
  ground.addStatic(
    merge(
      stones.map(([x, z]) =>
        ball(
          rng.range(0.09, 0.17),
          { x, y: 0.058, z, sx: 1.2, sy: 0.64 },
          8,
          5,
        ),
      ),
    ).rotateY(FACE),
    "stone",
  );
}

function limb(from, to, radius, tip = radius, sides = 7) {
  const start = new THREE.Vector3(...from);
  const direction = new THREE.Vector3(...to).sub(start);
  const turn = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    direction.clone().normalize(),
  );
  return cyl(radius, direction.length(), {}, sides, tip)
    .applyQuaternion(turn)
    .translate(...from);
}

function frond(angle, length, lift, width) {
  const vertices = [];
  const across = new THREE.Vector3(-Math.sin(angle), 0, Math.cos(angle));
  const along = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
  const spine = (t) =>
    along
      .clone()
      .multiplyScalar(t * length)
      .setY(lift * Math.sin(Math.PI * t) - 0.37 * t * t);
  const triangle = (a, b, c) => vertices.push(...a, ...b, ...c);
  for (let i = 0; i < 9; i++) {
    const start = i / 9,
      end = (i + 1) / 9;
    const a = spine(start),
      b = spine(end);
    const span = width * Math.sin(Math.PI * (start * 0.75 + 0.13));
    const notch = spine(end).addScaledVector(across, span * 0.26);
    const left = spine(end).addScaledVector(across, span);
    const right = spine(end).addScaledVector(across, -span);
    left.y -= 0.1;
    right.y -= 0.1;
    triangle(a, left, notch);
    triangle(a, notch, b);
    const otherNotch = spine(end).addScaledVector(across, -span * 0.26);
    triangle(a, b, otherNotch);
    triangle(a, otherNotch, right);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(vertices, 3),
  );
  geometry.computeVertexNormals();
  return geometry;
}

function datePalm(ground, seed, rng, x, z, height, lean) {
  const joints = Array.from({ length: 13 }, (_, i) => {
    const t = i / 12;
    return [x + lean * t * t, height * t, z + 0.16 * t * t];
  });
  const segments = joints.slice(0, -1).map(([x, y, z], i) => {
    const [nx, ny, nz] = joints[i + 1];
    const r = 0.17 - i * 0.004;
    return limb([x, y, z], [nx, ny + 0.046, nz], r * 0.89, r, 8);
  });
  ground.addStatic(merge(segments).rotateY(FACE), "wood");

  const canopy = new Sheet(`oasis-palm:${seed}:${x}`, { capacity: 2048 });
  const phase = rng.range(0, TAU);
  for (let i = 0; i < 9; i++) {
    const angle = phase + (i * TAU) / 9;
    const tall = i % 3 === 0;
    canopy.addStatic(
      frond(
        angle,
        rng.range(1.02, 1.32) * (tall ? 0.74 : 1),
        tall ? 0.58 : 0.27,
        tall ? 0.15 : 0.21,
      ),
      leafPaint[i % 3],
    );
  }
  canopy.addStatic(ball(0.19, { sy: 0.64 }, 8, 5), "moss");
  const dates = Array.from({ length: 9 }, (_, i) => {
    const a = (i * TAU) / 9;
    return ball(
      0.067,
      {
        x: 0.17 * Math.cos(a),
        y: rng.range(-0.27, -0.12),
        z: 0.17 * Math.sin(a),
        sy: 1.45,
      },
      7,
      5,
    );
  });
  canopy.addStatic(merge(dates), "mustard");
  canopy.finish();
  const [px, py, pz] = joints.at(-1);
  canopy.group.matrixAutoUpdate = true;
  canopy.group.position.set((px + pz) * H, py, (pz - px) * H);
  return canopy;
}

function camel(ground, x, z) {
  const add = (geometries, color) =>
    ground.addStatic(
      merge(geometries).rotateY(-0.17).translate(x, 0, z).rotateY(FACE),
      color,
    );
  add(
    [
      ball(0.42, { y: 1.14, sx: 1.43, sy: 0.75, sz: 0.75 }),
      ball(0.33, { x: 0.04, y: 1.41, sx: 1.1, sy: 1.22, sz: 0.77, rz: -0.23 }),
      limb([-0.36, 1.08, 0], [-0.65, 1.73, 0], 0.24, 0.13, 9),
      limb([-0.65, 1.67, 0], [-0.72, 1.94, 0], 0.135, 0.115, 9),
      ball(0.16, { x: -0.78, y: 1.95, sx: 1.38, sy: 0.78 }, 10, 8),
      limb([0.51, 1.28, 0], [0.68, 0.91, -0.04], 0.056, 0.028),
      ...[-0.36, 0.39].flatMap((leg, i) =>
        [-0.19, 0.19].flatMap((side) => {
          const knee = [leg + i * 0.15 - side * 0.26, 0.56, side];
          const ankle = [leg - side * 0.54, 0.13, side];
          return [
            limb([leg, 1.12, side * 0.85], knee, 0.135, 0.072),
            limb(knee, ankle, 0.069, 0.052),
          ];
        }),
      ),
    ],
    "kraft",
  );
  add([ball(0.12, { x: -0.94, y: 1.91, sx: 1.32, sy: 0.68 }, 8, 6)], "oat");
  add(
    [
      ball(0.065, { x: 0.68, y: 0.9, z: -0.04, sy: 1.45 }, 8, 5),
      ...[-0.19, 0.19].flatMap((side) => [
        ball(
          0.058,
          { x: -0.68, y: 2.068, z: side * 0.48, sy: 1.68, rz: -0.2 },
          8,
          5,
        ),
        ...[-0.36, 0.39].map((leg) =>
          ball(
            0.093,
            {
              x: leg - side * 0.54 - 0.025,
              y: 0.085,
              z: side,
              sx: 1.29,
              sy: 0.65,
            },
            8,
            5,
          ),
        ),
      ]),
    ],
    "wood",
  );
  add(
    [-0.126, 0.126].map((z) => ball(0.031, { x: -0.82, y: 1.986, z }, 7, 5)),
    "graphite",
  );
}

/** A painted spring, date palms and a dromedary in the old windmill clearing. */
export function buildOasisLandmark(seed: string, wild: number) {
  const spot = windmillSpot(seed, wild);
  const group = new THREE.Group();
  group.name = "Oasis";
  group.position.set(spot.x, 0, spot.z);
  const ground = new Sheet(`oasis:${seed}`, { capacity: 4096 });
  const ripples = new Sheet(`oasis-ripples:${seed}`, { capacity: 256 });
  const rng = new RNG(`oasis-art:${seed}`);
  dune(ground, 0.32, -1.64, 3.65, 1.44, 0.76);
  dune(ground, -1.77, -0.31, 1.64, 1.38, 0.43);
  spring(ground, ripples, rng);
  camel(ground, 1.39, 0.78);
  const crowns = [
    datePalm(ground, seed, rng, -1.43, -0.54, 3.3, -0.31),
    datePalm(ground, seed, rng, 0.28, -1.1, 2.58, 0.25),
  ];
  ground.finish();
  ripples.finish();
  ripples.group.matrixAutoUpdate = true;
  const sheets = [ground, ripples, ...crowns];
  group.add(...sheets.map((sheet) => sheet.group));

  const blocks = [
    [-0.59, 0.42, 1.35],
    [1.39, 0.78, 1.04],
    [-1.43, -0.54, 0.25],
    [0.28, -1.1, 0.25],
  ].map(([x, z, r]) => [spot.x + (x + z) * H, spot.z + (z - x) * H, r]);
  let phase = 0;
  return {
    group,
    sheets,
    glows: [],
    blocks,
    update(dt, _t, calm) {
      if (calm) return;
      phase = (phase + dt * 1.1) % TAU;
      ripples.group.position.x = ripples.group.position.z =
        Math.sin(phase * 2) * 0.073;
      crowns.forEach(({ group: crown }, i) => {
        crown.rotation.z = Math.sin(phase + i) * 0.054;
        crown.rotation.x = Math.sin(phase + i + 0.8) * 0.035;
      });
    },
    dispose() {
      for (const sheet of sheets) sheet.dispose();
      group.removeFromParent();
    },
  };
}
