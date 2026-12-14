import {
  BufferGeometry,
  CatmullRomCurve3,
  Float32BufferAttribute,
  Matrix4,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** The `flower` JSON of plan section 4. */
export type FlowerSpec = {
  species: string;
  petals: number;
  petalShape: "round" | "pointed";
  colors: [string, string];
  height: number;
  center: "dotted" | "plain";
  seed: number;
};

/** One paint pot: a merged geometry plus how to shade it. */
export type Part = {
  geometry: BufferGeometry;
  color: string;
  halftone?: number;
};

export const INK = "#2b2a27";
export const CLAY = "#d9623b";
export const RUST = "#a8411f";
export const MOSS = "#4f6a33";

/** World units per unit of `FlowerSpec.height`. */
export const FLOWER_SCALE = 2;

/** mulberry32: same seed, same flower. */
export function random(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Merge geometries into one, dropping uvs (the shaders never read them). */
export function merge(geometries: BufferGeometry[]) {
  for (const g of geometries) g.deleteAttribute("uv");
  return mergeGeometries(geometries);
}

/** A thin cupped blade along +x from the origin: petals and leaves. */
function blade(
  length: number,
  width: number,
  lift: number,
  cup: number,
  shape: FlowerSpec["petalShape"],
) {
  const U = 10;
  const V = 4;
  const positions: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= U; i++) {
    const u = i / U;
    const profile =
      shape === "round"
        ? Math.sqrt(Math.sin(Math.PI * Math.min(u * 0.94, 1))) * (0.45 + 0.6 * u)
        : Math.sin(Math.PI * u ** 0.75);
    for (let j = 0; j <= V; j++) {
      const v = (j / V) * 2 - 1;
      const w = v * width * profile;
      positions.push(u * length, lift * u * u * length + cup * v * v * profile * width, w);
    }
  }
  for (let i = 0; i < U; i++) {
    for (let j = 0; j < V; j++) {
      const a = i * (V + 1) + j;
      const b = a + V + 1;
      index.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(positions, 3));
  g.setAttribute("uv", new Float32BufferAttribute(new Float32Array((positions.length / 3) * 2), 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Builds a flower standing at the origin, head tipped toward +z. */
export function buildFlower(spec: FlowerSpec): Part[] {
  const rnd = random(spec.seed);
  const jitter = (amount: number) => (rnd() - 0.5) * 2 * amount;
  const h = spec.height * FLOWER_SCALE;

  const curve = new CatmullRomCurve3([
    new Vector3(0, 0, 0),
    new Vector3(jitter(0.12), h * 0.5, jitter(0.08)),
    new Vector3(jitter(0.1), h, jitter(0.05)),
  ]);
  const stem = new TubeGeometry(curve, 24, 0.032, 6);

  const leaves = [0.2, 0.36, 0.52].map((t, i) => {
    const at = curve.getPointAt(t);
    const turn = i * 2.6 + jitter(0.4) + 0.3;
    return blade(0.5 - i * 0.08 + jitter(0.05), 0.12 - i * 0.015, 0.45, 0.45, "pointed")
      .applyMatrix4(new Matrix4().makeRotationZ(0.35 + jitter(0.15)))
      .applyMatrix4(new Matrix4().makeRotationY(turn))
      .translate(at.x, at.y, at.z);
  });

  // Head parts are built flat around the origin, then tipped and moved to the stem tip.
  const tip = curve.getPointAt(1);
  const head = new Matrix4()
    .makeTranslation(tip.x, tip.y, tip.z)
    .multiply(new Matrix4().makeRotationX(0.85 + jitter(0.1)));

  const ring = (length: number, width: number, lift: number, offset: number, y: number) =>
    Array.from({ length: spec.petals }, (_, i) => {
      const angle = ((i + offset) / spec.petals) * Math.PI * 2 + jitter(0.09);
      return blade(length * (1 + jitter(0.1)), width * (1 + jitter(0.12)), lift + jitter(0.12), 0.35, spec.petalShape)
        .applyMatrix4(new Matrix4().makeRotationZ(jitter(0.08)))
        .translate(0.06, y, 0)
        .applyMatrix4(new Matrix4().makeRotationY(angle))
        .applyMatrix4(head);
    });

  const width = Math.min(0.13, 1.2 / spec.petals);
  const outer = ring(0.42, width, 0.16, 0, 0);
  const inner = ring(0.25, width * 0.75, 0.42, 0.5, 0.03);

  const center = new SphereGeometry(0.13, 16, 10).scale(1, 0.55, 1).translate(0, 0.04, 0).applyMatrix4(head);

  const parts: Part[] = [
    { geometry: merge([stem, ...leaves]), color: MOSS, halftone: 0.85 },
    { geometry: merge(outer), color: spec.colors[0] },
    { geometry: merge(inner), color: spec.colors[1] },
    { geometry: merge([center]), color: RUST },
  ];

  if (spec.center === "dotted") {
    // Phyllotaxis over the dome of the center.
    const dots = Array.from({ length: 28 }, (_, i) => {
      const r = 0.115 * Math.sqrt((i + 0.5) / 28);
      const a = i * 2.39996;
      const y = 0.04 + 0.0715 * Math.sqrt(1 - (r / 0.13) ** 2);
      return new SphereGeometry(0.012, 6, 4)
        .translate(r * Math.cos(a), y, r * Math.sin(a))
        .applyMatrix4(head);
    });
    parts.push({ geometry: merge(dots), color: INK });
  }

  return parts;
}
