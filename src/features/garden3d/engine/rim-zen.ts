import * as THREE from "three";
import { ball, cyl, merge } from "./kit";
import { rgb } from "./palette";
import type { RimDraw, RimTheme } from "./rim";
import { VIEW_R } from "./shared";
import { colored } from "./styles";

const limestone = colored("#acb1a1", "#626c62", {
  plain: true,
  solid: { lit: 0.93, deep: 0.23 },
  line: { width: 0.055, pressure: 0.75 },
});
const distantLimestone = colored("#bec2b5", "#838e83", {
  plain: true,
  solid: { lit: 0.95, deep: 0.15 },
  line: { width: 0.04, pressure: 0.6 },
});
const mist = rgb("#d8e2d8");
const profile = [[1, 0], [0.9, 0.15], [0.64, 0.36], [0.77, 0.61], [0.49, 0.9], [0.33, 1], [0, 1]] as const;

const karst: RimDraw = (S, Tr, { x, z, r, h, rot }, rng) => {
  const tall = h >= 3;
  const summit = h * (tall ? rng.range(0.53, 0.87) : 1);
  const radius = Math.min(r * 0.49, summit * 0.61);
  const lean = radius * rng.range(0.12, 0.38);
  const stone = new THREE.LatheGeometry(
    profile.map(([width, height]) => new THREE.Vector2(width * radius, height * summit)),
    10,
  );
  const vertices = stone.getAttribute("position");
  for (let i = 0; i < vertices.count; i++) {
    const [px, py, pz] = [vertices.getX(i), vertices.getY(i), vertices.getZ(i)];
    const t = py / summit;
    const angle = Math.atan2(pz, px);
    const flute = 0.83 + 0.11 * Math.cos(angle * 3 + t * 2) + 0.06 * Math.sin(angle * 5 + rot);
    vertices.setXYZ(i, px * flute + lean * t * t, py, pz * flute);
  }
  const column = stone.toNonIndexed();
  stone.dispose();
  column.computeVertexNormals();
  S.addStatic(column.rotateY(rot).translate(x, 0, z), h > 10 ? distantLimestone : limestone, { creaseDeg: 45 });
  if (!tall) return;

  // A windswept pine with the rounded foliage pads of the zen kit's bonsai.
  const scale = Math.min(r * 0.44, (h - summit) / 1.48);
  const crownX = x + Math.cos(rot) * lean;
  const crownZ = z - Math.sin(rot) * lean;
  Tr.addStatic(cyl(0.09 * scale, 1.3 * scale, { x: crownX, y: summit - 0.06 * scale, z: crownZ, rz: -0.22, ry: rot }, 6, 0.045 * scale), "bark");
  const pads = [];
  for (let i = 0; i < 3; i++) {
    const side = (i % 2 === 0 ? 1 : -1) * (0.45 - i * 0.11);
    pads.push(ball((0.56 - i * 0.12) * scale, {
      x: crownX + Math.cos(rot) * side * scale,
      y: summit + (0.65 + i * 0.33) * scale,
      z: crownZ - Math.sin(rot) * side * scale,
      sx: 1.45, sy: 0.28, sz: 0.81, ry: rot,
    }, 9, 5));
  }
  Tr.addStatic(merge(pads), "pine");

  // Tapered dry-brush marks cross the pillar in the picture plane.
  const mistHeight = rng.range(0.31, 0.53);
  for (let i = 0; i < 2; i++) {
    const points = [];
    for (let k = 0; k <= 8; k++) {
      const side = radius * ((k / 4 - 1) * (1.19 - i * 0.24) + i * 0.25);
      const front = radius * 0.75;
      points.push(
        x + front * Math.SQRT1_2 + VIEW_R.x * side,
        summit * (mistHeight + i * 0.035) + Math.sin(k * 0.68 + i + rot) * radius * 0.14,
        z + front * Math.SQRT1_2 + VIEW_R.z * side,
      );
    }
    S.stroke("crayon", points, {
      width: radius * (i === 0 ? 0.45 : 0.24), color: mist, pressure: 0.52,
      seed: rot * 100 + i, taper: 0.95, order0: 0.6, order1: 0.9,
    });
  }
};

const bamboo: RimDraw = (_S, Tr, { x, z, r, h, rot }, rng) => {
  // The kit's jade stems, dark nodes and narrow leaf pads, scaled to the rim height.
  const stalks = [], nodes = [], leaves = [];
  const scale = h / 2.7;
  const count = h > 1 ? 5 : 3;
  for (let i = 0; i < count; i++) {
    const angle = rot + i * Math.PI * 2 / count;
    const spread = r * rng.range(0.16, 0.3);
    const px = x + Math.cos(angle) * spread;
    const pz = z + Math.sin(angle) * spread;
    const height = h * rng.range(0.65, 1);
    const radius = 0.06 * scale;
    stalks.push(cyl(radius, height, { x: px, z: pz }, 6, radius * 0.82));
    for (let j = 1; j <= 4; j++) {
      nodes.push(cyl(radius * 1.18, 0.045 * scale, { x: px, y: height * j / 5, z: pz }, 6));
    }
    for (let j = 0; j < 3; j++) {
      const direction = angle + j * 2.4;
      const reach = Math.min(0.26 * scale, r * 0.13);
      leaves.push(ball(reach, {
        x: px + Math.cos(direction) * reach * 0.8,
        y: height * (0.88 - j * 0.13),
        z: pz + Math.sin(direction) * reach * 0.8,
        sx: 1.3, sy: 0.16, sz: 0.46, ry: -direction, rz: -0.3,
      }, 6, 4));
    }
  }
  Tr.addStatic(merge(stalks), "jade");
  Tr.addStatic(merge(nodes), "moss");
  Tr.addStatic(merge(leaves), "leaf");
};

export const ZEN_RIM: RimTheme = { draw: { karst, bamboo } };
