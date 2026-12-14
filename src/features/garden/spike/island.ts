import {
  BufferGeometry,
  CatmullRomCurve3,
  ConeGeometry,
  Float32BufferAttribute,
  TubeGeometry,
  Vector3,
} from "three";
import { CLAY, MOSS, RUST, merge, random, type Part } from "./flower";

/** Height of the soil surface, where the flower is planted. */
export const SOIL_Y = 0.2;

type Ring = [scale: number, y: number, jitter?: number];

/**
 * A lathe with an irregular outline: rings listed from the top center outward
 * and down, each `[radius scale, y, random displacement]`.
 */
function lathe(radius: (angle: number) => number, rings: Ring[], rnd: () => number, segments = 48) {
  const positions: number[] = [];
  const index: number[] = [];
  for (const [scale, y, jitter = 0] of rings) {
    for (let j = 0; j < segments; j++) {
      const a = (j / segments) * Math.PI * 2;
      const r = radius(a) * scale + (rnd() - 0.5) * jitter;
      positions.push(Math.cos(a) * r, y + (rnd() - 0.5) * jitter, Math.sin(a) * r);
    }
  }
  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < segments; j++) {
      const a = i * segments + j;
      const b = i * segments + ((j + 1) % segments);
      index.push(a, b, a + segments, b, b + segments, a + segments);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(positions, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

const coast = (a: number) => 2.2 * (1 + 0.07 * Math.sin(3 * a + 1) + 0.045 * Math.sin(5 * a + 4));
const bed = (a: number) => 0.8 * (1 + 0.06 * Math.sin(4 * a) + 0.04 * Math.sin(7 * a + 2));

export function buildIsland(seed = 7) {
  const rnd = random(seed);

  const grass = lathe(coast, [[0, 0.14], [0.45, 0.13, 0.02], [0.8, 0.09, 0.03], [0.97, 0.03, 0.03], [1.02, -0.09, 0.05], [0.99, -0.22, 0.16], [0.9, -0.2]], rnd);
  const upperEarth = lathe(coast, [[0.9, -0.1], [0.94, -0.3, 0.06], [0.87, -0.55, 0.12], [0.73, -0.82, 0.14]], rnd);
  const lowerEarth = lathe(coast, [[0.73, -0.82, 0.08], [0.62, -1.05, 0.22], [0.42, -1.3, 0.2], [0.27, -1.7, 0.22], [0.1, -1.95, 0.1], [0, -2.15]], rnd);
  const soil = lathe(bed, [[0, SOIL_Y], [0.55, SOIL_Y, 0.025], [0.9, SOIL_Y - 0.02, 0.025], [1.08, 0.1, 0.03]], rnd);
  // Flat painted shadow of the flower, cast away from the light.
  const flowerShadow = lathe(bed, [[0, SOIL_Y + 0.022], [0.42, SOIL_Y + 0.02, 0.05]], rnd, 24).scale(1.1, 1, 0.65).translate(0.22, 0, -0.12);

  const blades: BufferGeometry[] = [];
  for (let tuft = 0; tuft < 60; tuft++) {
    const a = rnd() * Math.PI * 2;
    const inner = bed(a) * 1.2;
    const r = inner + rnd() * (coast(a) * 0.95 - inner);
    for (let i = 0; i < 4; i++) {
      const height = 0.1 + rnd() * 0.14;
      blades.push(
        new ConeGeometry(0.025, height, 4, 1, true)
          .translate(0, height / 2, 0)
          .rotateZ((rnd() - 0.5) * 0.9)
          .rotateX((rnd() - 0.5) * 0.9)
          .translate(Math.cos(a) * r + (rnd() - 0.5) * 0.14, 0.07, Math.sin(a) * r + (rnd() - 0.5) * 0.14),
      );
    }
  }

  const roots = Array.from({ length: 7 }, (_, i) => {
    const a = (i / 7) * Math.PI * 2 + rnd() * 0.5;
    const at = (scale: number, y: number) =>
      new Vector3(Math.cos(a) * coast(a) * scale, y, Math.sin(a) * coast(a) * scale);
    const curve = new CatmullRomCurve3([
      at(0.68, -0.72),
      at(0.66 + rnd() * 0.06, -1.05 - rnd() * 0.15),
      at(0.52 + rnd() * 0.12, -1.3 - rnd() * 0.3),
    ]);
    return new TubeGeometry(curve, 10, 0.022, 4);
  });

  // Raked ridges, so the bare patch reads as a planted bed.
  const furrows = [-0.45, -0.15, 0.15, 0.45].map((z) => {
    const half = 0.68 * Math.sqrt(1 - (z / 0.75) ** 2);
    const curve = new CatmullRomCurve3(
      [-1, -0.33, 0.33, 1].map((t) => new Vector3(t * half, SOIL_Y - 0.012, z + (rnd() - 0.5) * 0.07)),
    );
    return new TubeGeometry(curve, 12, 0.035, 5);
  });

  const parts: Part[] = [
    { geometry: grass, color: MOSS, halftone: 0.7 },
    { geometry: upperEarth, color: CLAY, halftone: 0.3 },
    { geometry: lowerEarth, color: RUST, halftone: 0.45 },
    { geometry: soil, color: "#7d4a30" },
    { geometry: merge(furrows), color: "#6a3b27" },
    { geometry: flowerShadow, color: "#553524" },
    { geometry: merge(roots), color: "#5c2c17" },
  ];
  // Kept apart so the wind can move it.
  const tufts: Part = { geometry: merge(blades), color: "#6f8a45", halftone: 0.6 };
  // Printed as dots on the paper far below: this is what makes the island float.
  const dropShadow = lathe(coast, [[0, -2.85], [0.35, -2.85], [0.6, -2.85, 0.12]], rnd);

  return { parts, tufts, dropShadow };
}
