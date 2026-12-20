import * as THREE from "three";
import { RIM } from "../layout";
import { BANK_MARGIN, BRIDGE_HALF_WIDTH, BRIDGE_PLANK, BRIDGE_RISE, WATER_Y, bridgeDeck, type RiverPlan, type RiverPoint } from "../river";
import { ball, boxC, cyl, hash2, merge, slabShape } from "./kit";
import { GOUACHE_FRAG, GOUACHE_VERT, gouacheUniforms, STROKE_LAYER } from "./look";
import { rgb } from "./palette";
import { hashStr, RNG } from "./rng";
import type { Sheet } from "./sheet";
import { U, VIEW_F } from "./shared";
import { colored, registerStyles, STYLES } from "./styles";
import type { Point } from "./animals/placement";

type Coast = [number, number][];

/** The 36-point rounded-square island coast, with a faint seeded wobble. */
export function coastOf(half: number, rr: number): [number, number][] {
  const pts: [number, number][] = [];
  for (let q = 0; q < 4; q++) {
    const cx = (q === 0 || q === 3 ? 1 : -1) * (half - rr), cz = (q < 2 ? 1 : -1) * (half - rr);
    for (let i = 0; i <= 8; i++) {
      const t = q * Math.PI / 2 + i / 8 * Math.PI / 2;
      const wob = i === 0 || i === 8 ? 1 : 1 + (hash2(q, i, 5) - 0.5) * 0.05;
      pts.push([cx + Math.cos(t) * rr * wob, cz + Math.sin(t) * rr * wob]);
    }
  }
  return pts;
}
type Sample = (t: number, side: number) => Point;

/** Extend the rendered water and falls to the rim without changing the inland river plan. */
export function riverToRim(river: RiverPlan, inner = river.half): RiverPlan {
  const half = inner + RIM;
  const exit = { ...river.exit, x: half };
  if (river.dry) return { ...river, half, exit };
  const entry = river.points[0]!;
  // Keep the flow shader's longitudinal spacing consistent with the inland samples.
  const extension = (mouth: RiverPoint, edge: number) => {
    const count = Math.ceil(Math.abs(edge - mouth.x) / 0.65);
    return Array.from({ length: count }, (_, i) => ({
      ...mouth, x: THREE.MathUtils.lerp(mouth.x, edge, (i + 1) / count),
    }));
  };
  const points = [...extension(entry, -half).reverse(), ...river.points, ...extension(river.exit, half)];
  return { ...river, half, points, exit };
}

const turfDepth = 0.74;
const bankY = (t: number) => THREE.MathUtils.lerp(WATER_Y - 0.045, 0, t);
const bankStyle = colored("#d4b58a", "#a28265", {
  fill: { angle: 18, spacing: 0.19, dash: 0.32, gap: 0.22, skip: 0.3, pressure: 0.42 },
});
const cliffColors = ["#ba906b", "#986c5c", "#c49b7d", "#9e7883", "#785e70", "#645769"];
const strata = (colors: readonly string[]) => colors.map((color) => colored(color, "#68525b", {
  fill: { angle: 12, spacing: 1.55, dash: 2.4, gap: 1.1, skip: 0.5, pressure: 0.36 },
}));
const cliffStyles = strata(cliffColors);

type HangingRoot = { path: Point[]; vine: boolean; seed: number };

/** Positions on the two cliff faces visible from the garden camera. */
export function planHangingRoots(coast: Coast, river: RiverPlan, seed: string, theme: string): HangingRoot[] {
  const rng = new RNG(hashStr(`underside:${seed}:${theme}`));
  const lush = ["fairy", "tropical", "greenhouse", "lake", "zen"].includes(theme);
  const sparse = ["snow", "oasis", "lighthouse"].includes(theme);
  const roots: HangingRoot[] = [];
  for (const [from, to] of [[0, 9], [27, 36]]) {
    for (let i = from; i < to; i++) {
      const j = (i + 1) % coast.length;
      const [ax, az] = coast[i]!, [bx, bz] = coast[j]!;
      const count = Math.ceil(Math.hypot(bx - ax, bz - az) / (lush ? 3.9 : 5.1));
      for (let k = 0; k < count; k++) {
        if (rng.f() < (sparse ? 0.55 : lush ? 0.08 : 0.28)) continue;
        const t = (k + rng.range(0.25, 0.75)) / count;
        const x = THREE.MathUtils.lerp(ax, bx, t), z = THREE.MathUtils.lerp(az, bz, t);
        if (!river.dry && Math.abs(x - river.exit.x) < 1.8 && Math.abs(z - river.exit.z) < river.exit.width + 1.7) continue;
        const vine = !sparse && rng.chance(lush ? 0.78 : 0.43);
        const length = rng.range(lush ? 3.8 : 2.3, lush ? 9.5 : 7.3);
        const bend = rng.range(-1.2, 1.2);
        const edge = new THREE.Vector2(bz - az, ax - bx).normalize();
        const path: Point[] = Array.from({ length: 9 }, (_, step) => {
          const f = step / 8, drift = Math.sin(f * 4.7 + t) * bend;
          return [x + edge.x * 0.25 - edge.y * drift, -0.22 - f * length, z + edge.y * 0.25 + edge.x * drift];
        });
        roots.push({ path, vine, seed: i * 100 + k });
      }
    }
  }
  return roots;
}

// Triangulated strips share their row endpoints, including the curved fall lip.
export function ribbon(rows: number, sample: Sample, columns = 1) {
  const positions: number[] = [], uv: number[] = [], indices: number[] = [];
  for (let i = 0; i <= rows; i++) {
    for (let j = 0; j <= columns; j++) {
      positions.push(...sample(i / rows, j / columns));
      uv.push(i / rows, j / columns);
      if (i && j) {
        const d = i * (columns + 1) + j, c = d - 1, b = d - columns - 1, a = b - 1;
        indices.push(a, b, c, b, d, c);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

const riverBankPoint = (p: RiverPoint, side: number, t: number, shoal: number): Point => [
  p.x, bankY(t), p.z + side * (p.width + THREE.MathUtils.lerp(-0.09 - shoal * 0.33, BANK_MARGIN, t)),
];

export function drawRiverBank(sheet: Sheet, points: RiverPoint[], side: number, shoalAt = (_x: number) => 0) {
  const bank = ribbon(points.length - 1, (t, u) => {
    const p = points[Math.round(t * (points.length - 1))]!;
    return riverBankPoint(p, side, side > 0 ? u : 1 - u, shoalAt(p.x));
  });
  sheet.addStatic(bank, bankStyle, { order: [0.08, 0.4] });
}

// ground: a hex colour for this island's grass, or null for the usual lawn (its tufts are kept either way)
export function cutTurf(sheet: Sheet, coast: Coast, river: RiverPlan, ground: string | null = null) {
  const bank = (side: number): Coast => river.points.map(({ x, z, width }) => [x, z + side * (width + BANK_MARGIN)]);
  const lawns = river.dry ? [[...coast].reverse()] : [
    [...bank(-1), ...coast.slice(18).reverse()],
    [...bank(1).reverse(), ...coast.slice(0, 18).reverse()],
  ];
  let lawnStyle = "meadow";
  if (ground) {
    lawnStyle = "ground:" + ground;
    const meadow = (STYLES as Record<string, unknown>).meadow as typeof STYLES.grass;
    registerStyles({ [lawnStyle]: { ...meadow, solid: { ...meadow.solid, color: ground } } });
  }
  for (const lawn of lawns) {
    sheet.addStatic(slabShape(lawn, -turfDepth, turfDepth), [lawnStyle, "cutEarth"], { order: [0, 0.3], creaseDeg: 50 });
  }
  for (const direction of river.dry ? [] : [-1, 1]) {
    const { x, z, width } = direction < 0 ? river.points[0]! : river.exit;
    const edge = [-width - BANK_MARGIN, -width, width, width + BANK_MARGIN];
    const cap = ribbon(3, (t, u) => {
      const i = Math.round(t * 3);
      const top = i === 0 || i === 3 ? 0 : WATER_Y;
      return [x, THREE.MathUtils.lerp(-turfDepth - 0.06, top, u), z + direction * edge[i]!];
    });
    sheet.addStatic(cap, { solid: { color: "board", shade: 0, fill: 0.9, lit: 1, deep: 0.14 } });
  }
}

export function cliffDepth(half: number) {
  return 3 + half * 0.92;
}

/** `colors` are a theme's six strata, top to bottom; null keeps the earth-brown cliff. */
export function drawCliffs(sheet: Sheet, coast: Coast, river: RiverPlan, colors: readonly string[] | null = null, seed = "garden", theme = "farm") {
  const styles = colors ? strata(colors) : cliffStyles;
  const { half } = river;
  const depth = cliffDepth(half);
  const rng = new RNG(hashStr("strata:" + half));
  const rim = coast.flatMap(([x, z], i): Coast => {
    const [nx, nz] = coast[(i + 1) % coast.length]!;
    const count = Math.ceil(Math.hypot(nx - x, nz - z) / 6);
    return Array.from({ length: count }, (_, k) => [
      THREE.MathUtils.lerp(x, nx, k / count), THREE.MathUtils.lerp(z, nz, k / count),
    ]);
  });
  // Downward strata follow the coast at first, then break into offset ridges.
  const layers = [
    [1, 0, 0, 0], [0.98, 0.13, -0.012, 0.01], [0.85, 0.29, 0.013, -0.014],
    [0.75, 0.39, -0.02, 0.006], [0.56, 0.58, 0.042, 0.003],
    [0.41, 0.74, 0.065, 0.075], [0.09, 1, 0.12, 0.14],
  ].map(([s, y, dx, dz], row) => rim.map(([x, z], i): Point => {
    const bump = row === 0 ? 0 : 0.028 * Math.sin(i * 2.36 + row * 0.8);
    const ripple = row === 0 ? 0 : Math.sin(i * 0.74 + row * 0.86) * 1.1 + Math.sin(i * 2.2) * 0.62;
    return [x * (s! + bump) + half * dx!, -turfDepth - depth * y! + ripple, z * (s! + bump) + half * dz!];
  }));
  const band = (above: Point[], below: Point[]) => {
    // The coast winds counterclockwise when viewed from below.
    const vertices: number[] = [];
    for (let i = 0; i < rim.length; i++) {
      const j = (i + 1) % rim.length;
      vertices.push(...above[i]!, ...above[j]!, ...below[i]!, ...above[j]!, ...below[j]!, ...below[i]!);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    g.computeVertexNormals();
    return g;
  };
  layers.slice(1).forEach((row, i) => sheet.addStatic(band(layers[i]!, row), styles[i], { creaseDeg: 38 }));
  const bottom = layers.at(-1)!;
  sheet.addStatic(band(bottom, bottom.map(() => [0.14 * half, -depth - 3, 0.17 * half])), styles.at(-1), { creaseDeg: 38 });

  const stones: THREE.BufferGeometry[] = [], crystals: THREE.BufferGeometry[] = [];
  // The hanging roots share the cliff sheet, so culling and disposal follow the island.
  for (const { path, vine, seed: rootSeed } of planHangingRoots(coast, river, seed, theme)) {
    const stem = theme === "snow" ? "#82949b" : theme === "oasis" ? "#847059" : vine ? "#597d4c" : "#735447";
    sheet.stroke(vine ? "crayon" : "pencil", path.flat(), {
      width: vine ? 0.19 : 0.13, color: rgb(stem), pressure: 0.89,
      seed: rootSeed, taper: 0.9, order0: 0.5, order1: 0.78,
    });
    if (vine) for (const [j, [px, py, pz]] of path.entries()) {
      if (!j) continue;
      const [prevX, , prevZ] = path[j - 1]!;
      const dx = px - prevX, dz = pz - prevZ, distance = Math.hypot(dx, dz) || 1;
      const side = j % 2 ? 1 : -1;
      sheet.stroke("crayon", [px, py, pz, px - dz / distance * side * 0.4, py - 0.3, pz + dx / distance * side * 0.4],
        { width: 0.23, color: rgb(j % 3 ? "#779957" : "#a0b170"), pressure: 0.86,
          seed: rootSeed + j, taper: 1, order0: 0.6, order1: 0.88 });
    }
  }
  for (const fraction of [0.04, 0.12, 0.19, 0.27, 0.63, 0.77, 0.86, 0.96]) {
    const [x, y, z] = layers[3]![Math.floor(rim.length * fraction)]!;
    const rock = new THREE.DodecahedronGeometry(rng.range(0.7, 1.6), 0);
    rock.scale(1, 1.6, 1).rotateZ(rng.range(-0.4, 0.4)).translate(x, y, z);
    stones.push(rock);
    for (let k = 0; k < 3; k++) {
      const gem = new THREE.CylinderGeometry(0.07, rng.range(0.19, 0.36), rng.range(0.75, 1.55), 5);
      gem.rotateZ(2.5 + k * 0.48).translate(x + k * 0.45 - 0.4, y - 0.36 - k * 0.12, z + 0.59);
      crystals.push(gem);
    }
  }
  sheet.addStatic(merge(stones), "rock");
  sheet.addStatic(merge(crystals), colored("#ac93c8", "#705681"));
}

export function drawRiver(
  sheet: Sheet,
  river: RiverPlan,
  plant: (x: number, y: number, z: number, rng: RNG) => void,
) {
  const rng = new RNG(hashStr("river-banks:" + river.half));
  const rocks: { x: number; y: number; z: number; radius: number }[] = [];
  const pads: THREE.BufferGeometry[] = [], petals: THREE.BufferGeometry[] = [], hearts: THREE.BufferGeometry[] = [];
  const planks: THREE.BufferGeometry[] = [], wood: THREE.BufferGeometry[] = [];
  const frogPads: Point[] = [], foam: { x: number; z: number; radius: number }[] = [];
  function lily(x: number, z: number, flower: boolean, scale = 1) {
    const y = WATER_Y + 0.036, ry = rng.range(0, 6);
    const pad = new THREE.CircleGeometry(rng.range(0.24, 0.36) * scale, 12, 0.32, Math.PI * 1.83);
    pads.push(pad.rotateX(-Math.PI / 2).rotateY(ry).translate(x, y, z));
    if (flower) {
      for (let i = 0; i < 5; i++) {
        const a = ry + i * 2 * Math.PI / 5;
        petals.push(ball(0.095 * scale, { x: x + Math.cos(a) * 0.09 * scale,
          y: y + 0.07 * scale, z: z + Math.sin(a) * 0.09 * scale, sy: 0.58 }, 7, 5));
      }
      hearts.push(ball(0.055 * scale, { x, y: y + 0.1 * scale, z }, 7, 5));
    }
    return [x, y + 0.03, z] satisfies Point;
  }
  const { points } = river;
  const bridgeClear = (x: number) => river.bridges.every((b) => Math.abs(b.x - x) > BRIDGE_HALF_WIDTH + 0.55);
  const millClear = (x: number) => Math.abs(x - river.mill.x) > 2.3;
  for (const side of [-1, 1]) {
    // Where the river bends toward a bank, the lower slope spreads into a shoal.
    const beach = (x: number) => {
      const curvature = 2 * river.at(x).z - river.at(x - 1.6).z - river.at(x + 1.6).z;
      return bridgeClear(x) && millClear(x) ? THREE.MathUtils.smoothstep(side * curvature, 0.035, 0.18) : 0;
    };
    drawRiverBank(sheet, points, side, beach);
    for (let i = side < 0 ? 4 : 6; i < points.length - 4; i += 3) {
      const p = points[i]!;
      if (!bridgeClear(p.x) || !millClear(p.x)) continue;
      const shoal = beach(p.x);
      const pebbleCount = shoal > 0.45 ? 8 : rng.int(3);
      for (let k = 0; k < pebbleCount; k++) {
        const x = p.x + rng.range(-0.45, 0.45);
        const t = rng.range(0.33, 0.72);
        const [, y, z] = riverBankPoint(river.at(x), side, t, beach(x));
        rocks.push({ x, y, z, radius: shoal > 0.45 ? rng.range(0.045, 0.135) : rng.range(0.13, 0.29) });
      }
      if (shoal < 0.65 && rng.chance(0.63)) {
        const [x, y, z] = riverBankPoint(p, side, 0.57, shoal);
        plant(x, y, z, rng);
      }
      if (rng.chance(0.32)) {
        lily(p.x, p.z + side * p.width * rng.range(0.37, 0.57), rng.chance(0.28), Math.min(1, p.width));
      }
    }
  }
  for (const [dx, offset] of [[-1.1, -0.5], [0.2, -0.88], [1.15, -0.36]] as const) {
    const x = river.habitat.x + dx;
    frogPads.push(lily(x, river.at(x).z + offset, false));
  }
  for (const { x, start, end } of river.bridges) {
    // D1's curved planks, handrails and round posts, turned along the track.
    const half = BRIDGE_HALF_WIDTH, len = end - start, count = Math.ceil(len / 0.34);
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count, z = start + len * t;
      planks.push(boxC(half * 2, BRIDGE_PLANK, len / count * 0.96,
        { x, z, y: bridgeDeck(t), rx: -Math.atan(Math.cos(Math.PI * t) * Math.PI * BRIDGE_RISE / len) }));
    }
    for (const side of [-half, half]) {
      const rail: number[] = [];
      for (let i = 0; i <= 10; i++) rail.push(x + side, bridgeDeck(i / 10) + 0.64, start + len * i / 10);
      for (const t of [0.025, 0.25, 0.5, 0.75, 0.975]) {
        const px = x + side, z = start + len * t, p = river.at(px);
        const wet = Math.abs(z - p.z) < p.width - 0.15;
        const base = wet ? WATER_Y - 0.25 : -0.08;
        wood.push(cyl(wet ? 0.12 : 0.075, bridgeDeck(t) + 0.69 - base, { x: px, z, y: base }, 7));
        if (wet) foam.push({ x: px, z, radius: 0.28 });
      }
      sheet.stroke("crayon", rail, { width: 0.116, color: rgb("#8a5a2e"), pressure: 1, seed: x + side, taper: 0.15, order0: 0.5, order1: 0.9 });
    }
  }
  sheet.addStatic(merge(pads), "olive");
  if (petals.length) sheet.addStatic(merge(petals), colored("#f5becb", "#c06686", { plain: true }));
  if (hearts.length) sheet.addStatic(merge(hearts), "butter");
  sheet.addStatic(merge(planks), "plank");
  sheet.addStatic(merge(wood), "wood");
  return { frogPads, foam, rocks };
}

export const vertexShader = /* glsl */ `
  varying vec2 brushUv;
  void main() {
    brushUv = uv;
    vec4 p = vec4(position, 1.0);
    #ifdef USE_INSTANCING
      p = instanceMatrix * p;
    #endif
    gl_Position = projectionMatrix * modelViewMatrix * p;
  }
`;
export const pigment = /* glsl */ `
  varying vec2 brushUv;
  uniform float phase;
  uniform vec3 uGrade, uSky;
  uniform sampler2D uTooth;
  float grain() {
    return texture2D(uTooth, gl_FragCoord.xy / 290.0).r;
  }
  float hash(float n) {
    float p = fract(n * 0.1031);
    return fract((p + 19.19) * p * (p + p));
  }
`;

// The fall's paint: lanes of white streaks running down, fading out toward the clouds (also hub.ts's falls).
export const FALL_FRAG = /* glsl */`
  void main() {
    float t = brushUv.x, u = brushUv.y;
    float lane = u * 13.0 + sin(t * 17.0 - phase * 1.2 + u * 9.0) * 0.16;
    float shift = phase * (0.51 + hash(floor(lane) + 1.0) * 0.12);
    float ribbons = 1.0 - smoothstep(0.11, 0.42, abs(fract(lane) - 0.5));
    float streak = smoothstep(0.49, 0.88, fract(t * 6.4 - shift + hash(floor(lane) + 2.0)));
    float edges = smoothstep(0.0, 0.13, u) * smoothstep(0.0, 0.13, 1.0 - u);
    float fade = 1.0 - smoothstep(0.54, 1.0, t + (0.5 - grain()) * 0.12);
    float crest = (1.0 - smoothstep(0.005, 0.042, t)) * (0.45 + 0.55 * grain());
    vec3 ink = mix(vec3(0.42, 0.75, 0.85), vec3(0.91, 0.97, 0.96), max(crest, 0.08 + ribbons * 0.45 + streak * 0.25));
    gl_FragColor = vec4(ink * uGrade, (0.86 + ribbons * 0.14) * edges * fade);
  }`;

/** Smaller side streams peel off the water's exit and fade into the cloud layer. */
export function planUndersideFalls(river: RiverPlan, seed: string) {
  if (river.dry) return [];
  const rng = new RNG(hashStr(`underside-falls:${seed}`));
  return [-1, 1].map(side => ({
    side,
    offset: side * (river.exit.width + rng.range(0.65, 1.3)),
    width: rng.range(0.42, 0.83),
    drift: rng.range(0.7, 1.6),
    reach: rng.range(0.76, 0.98),
  }));
}

export function riverMotion(river: RiverPlan, { foam, rocks }: Pick<ReturnType<typeof drawRiver>, "foam" | "rocks">, seed = "garden") {
  const group = new THREE.Group();
  const { exit, half } = river;
  const depth = cliffDepth(half) + 13;
  const phase = { value: 1.5 };
  if (river.dry) return { group, depth, phase };
  function brush(geometry: THREE.BufferGeometry, body: string, capacity = 0, vertex = vertexShader) {
    const material = new THREE.ShaderMaterial({
      uniforms: { uGrade: U.uGrade, uTooth: U.uTooth, uSky: U.uSky, phase, lengthInMetres: { value: 2 * half },
        exit: { value: new THREE.Vector3(exit.x, exit.z, exit.width) }, depth: { value: depth },
        uViewR: U.uViewR, uViewU: U.uViewU },
      vertexShader: vertex,
      fragmentShader: pigment + body,
      transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true,
    });
    const mesh = capacity ? new THREE.InstancedMesh(geometry, material, capacity) : new THREE.Mesh(geometry, material);
    mesh.layers.set(STROKE_LAYER);
    group.add(mesh);
    return mesh;
  }
  const flow = brush(ribbon(river.points.length - 1, (t, u) => {
    const p = river.points[Math.round(t * (river.points.length - 1))]!;
    return [p.x, WATER_Y, p.z + (u - 0.5) * 2 * p.width];
  }), /* glsl */`
  uniform float lengthInMetres;
  void main() {
    float edge = abs(brushUv.y * 2.0 - 1.0);
    float distance = brushUv.x * lengthInMetres;
    float tooth = grain();
    vec3 deep = mix(vec3(0.13, 0.48, 0.65), vec3(0.10, 0.29, 0.49), uSky.z);
    vec3 shallows = mix(vec3(0.46, 0.79, 0.82), vec3(0.33, 0.59, 0.70), uSky.z);
    vec3 water = mix(deep, shallows, smoothstep(0.16, 1.0, edge));
    water += (tooth - 0.5) * 0.055;

    float lanes = brushUv.y * 4.0;
    float lane = floor(lanes);
    float travel = (distance - phase * (1.15 + hash(lane + 1.0) * 0.52)) /
      (3.6 + 2.2 * hash(lane + 2.0)) + hash(lane + 3.0);
    float stroke = floor(travel) * 7.0 + lane;
    float t = fract(travel);
    float curve = 0.5 + 0.20 * (hash(stroke + 1.0) - 0.5) + 0.08 * sin(t * 12.0 + lane);
    float tail = 0.36 + 0.22 * hash(stroke + 3.0);
    float dash = (1.0 - smoothstep(0.05, 0.33, abs(fract(lanes) - curve))) *
      smoothstep(0.05, 0.15, t) * (1.0 - smoothstep(tail - 0.10, tail, t));
    float churn = sin(lanes * 3.4 + phase * 3.1);
    float lip = smoothstep(lengthInMetres - 0.8, lengthInMetres - 0.08, distance) *
      smoothstep(0.03, 0.22, 1.0 - edge) * (0.38 + 0.48 * churn * churn);
    vec3 ink = vec3(0.93, 0.98, 0.97);
    gl_FragColor = vec4(mix(water, ink, max(dash, lip) * (0.40 + 0.56 * tooth)) * uGrade, 1.0);
  }`);
  flow.material.transparent = false;
  flow.material.depthWrite = true;
  // Keep the animated water above the rim's static water when the island is focused.
  flow.material.polygonOffset = true;
  flow.material.polygonOffsetFactor = -1;
  flow.material.polygonOffsetUnits = -1;

  const waterfallPoint: Sample = (t, side) => {
    const spread = 1 + 0.34 * t;
    const s = (side - 0.5) * 2;
    return [
      exit.x - 0.21 + 1.7 * (1 - Math.exp(-t * 39)) + t * 1.8 + s * s * 0.23 * Math.sin(t * 9),
      WATER_Y + 0.015 - depth * t ** 1.62,
      exit.z + exit.width * s * spread + 0.26 * Math.sin(t * 5) * t,
    ];
  };
  const fall = brush(ribbon(32, waterfallPoint, 4), FALL_FRAG);
  // Paint the fall over cliff hatching and under the night highlights.
  fall.renderOrder = 16;
  for (const trickle of planUndersideFalls(river, seed)) {
    const sideFall = brush(ribbon(20, (t, u) => [
      exit.x + 0.4 + trickle.drift * t + 0.18 * Math.sin(t * 7),
      WATER_Y - 0.03 - depth * trickle.reach * t ** 1.55,
      exit.z + trickle.offset + (u - 0.5) * trickle.width * (1 + 0.3 * t) + trickle.side * t * 0.5,
    ], 2), FALL_FRAG);
    sideFall.renderOrder = 16;
  }

  const foamMesh = brush(new THREE.PlaneGeometry().rotateX(-Math.PI / 2), /* glsl */`
  void main() {
    vec2 p = 2.0 * brushUv - 1.0;
    float a = atan(p.y, p.x);
    float r = length(p);
    float arc = smoothstep(-0.47, 0.4, cos(a));
    float ripple = 0.59 + 0.11 * sin(phase * 4.0 + a * 3.0);
    float circle = 1.0 - smoothstep(0.055, 0.19, abs(r - ripple));
    gl_FragColor = vec4(vec3(0.94, 0.99, 0.97) * uGrade, arc * circle * (0.48 + 0.51 * grain()));
  }`, foam.length) as THREE.InstancedMesh;
  const pose = new THREE.Object3D();
  foam.forEach(({ x, z, radius }, i) => {
    pose.position.set(x + radius * 0.30, WATER_Y + 0.028, z);
    pose.scale.set(radius * 4.6, 1, radius * 2.5);
    pose.updateMatrix();
    foamMesh.setMatrixAt(i, pose.matrix);
  });
  foamMesh.renderOrder = 0.49;

  const stoneMaterial = new THREE.ShaderMaterial({
    uniforms: gouacheUniforms({ uColor: { value: new THREE.Vector3(...rgb("#a39a8d")) },
      uDeep: { value: 0.24 }, uFlat: { value: 0 }, uShade: { value: 0.5 } }),
    vertexShader: GOUACHE_VERT, fragmentShader: GOUACHE_FRAG,
  });
  const stones = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1), stoneMaterial, rocks.length);
  stones.layers.set(STROKE_LAYER);
  rocks.forEach(({ x, y, z, radius }, i) => {
    pose.position.set(x, y, z);
    pose.rotation.y = i * 2.4;
    pose.scale.set(radius * 1.24, radius * 0.66, radius * 0.72);
    pose.updateMatrix();
    stones.setMatrixAt(i, pose.matrix);
  });
  group.add(stones);

  const spray = new THREE.PlaneGeometry();
  const mistGeometry = new THREE.InstancedBufferGeometry();
  mistGeometry.setIndex(spray.index);
  mistGeometry.setAttribute("position", spray.attributes.position);
  mistGeometry.setAttribute("uv", spray.attributes.uv);
  const rng = new RNG(hashStr("fall-spray"));
  const particles = Array.from({ length: 24 }, (_, i) => [
    i < 8 ? 1 : 0, rng.f(), rng.range(-1, 1), rng.range(0.4, 1.3),
  ]);
  mistGeometry.instanceCount = particles.length;
  mistGeometry.setAttribute("spray", new THREE.InstancedBufferAttribute(new Float32Array(particles.flat()), 4));
  fall.geometry.computeBoundingSphere();
  mistGeometry.boundingSphere = fall.geometry.boundingSphere!.clone();
  mistGeometry.boundingSphere.radius += 5;
  const mist = brush(mistGeometry, /* glsl */`
  void main() {
    vec2 p = 2.0 * brushUv - 1.0;
    float alpha = 1.0 - smoothstep(0.08, 0.94, dot(p, p));
    gl_FragColor = vec4(vec3(0.91, 0.97, 0.98) * uGrade, alpha * 0.29);
  }`, 0, /* glsl */`
  attribute vec4 spray;
  uniform float phase, depth;
  uniform vec3 exit, uViewR, uViewU;
  varying vec2 brushUv;
  void main() {
    float lip = spray.x, side = spray.z;
    float cycle = fract(phase * mix(0.32, 0.8, lip) + spray.y);
    float t = mix(0.24 + cycle * 0.75, cycle * 0.26, lip);
    float puff = sin(cycle * 3.141593);
    // Follow the same lip and drop as the waterfall ribbon, with outward drift.
    vec3 centre = vec3(
      exit.x + 1.7 * (1.0 - exp(-t * 39.0)) + t * 1.8 + side * side * 0.23 * sin(t * 9.0) + cycle * 0.85,
      ${WATER_Y + 0.015} - depth * pow(t, 1.62) + lip * puff,
      exit.y + exit.z * side * (1.0 + 0.34 * t) + 0.26 * sin(t * 5.0) * t + side * cycle * 2.5
    );
    float size = spray.w * puff * mix(2.7, 0.85, lip);
    vec3 p = centre + size * (uViewR * position.x * 1.5 + uViewU * position.y);
    brushUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }`);
  mist.renderOrder = 17;
  const rainbow = brush(new THREE.PlaneGeometry(7.6, 6.4), /* glsl */`
  void main() {
    vec2 p = 2.0 * brushUv - vec2(1.0, 0.52);
    float stripe = (length(p) - 0.67) * 15.0;
    float opacity = smoothstep(0.0, 0.18, stripe) * (1.0 - smoothstep(0.8, 1.0, stripe));
    opacity *= smoothstep(0.02, 0.34, p.y) * (0.6 + 0.4 * grain());
    opacity *= smoothstep(0.3, 0.87, sin(phase * 0.41)) * (1.0 - max(uSky.y, uSky.z));
    vec3 colors = clamp(abs(mod(stripe * 4.3 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
    gl_FragColor = vec4(mix(vec3(1.0, 0.91, 0.76), colors, 0.52), opacity * 0.52);
  }`);
  rainbow.position.set(exit.x + 3.6, -depth * 0.27, exit.z + 0.5);
  rainbow.lookAt(rainbow.position.clone().addScaledVector(VIEW_F, -1));
  rainbow.renderOrder = 18;
  return { group, depth, phase };
}

export function floatingRocks(half: number, phase: THREE.IUniform<number>, seed = "garden") {
  const group = new THREE.Group();
  const terrain = new THREE.CylinderGeometry(1.17, 0.13, 1.9, 7, 2, false).toNonIndexed();
  terrain.translate(0, -0.96, 0);
  const grass = new THREE.CylinderGeometry(1.15, 1.19, 0.16, 7).toNonIndexed().translate(0, 0.03, 0);
  const tuft = (x: number, z: number, h: number) => new THREE.ConeGeometry(0.1, h, 3)
    .rotateZ(x * 0.56).translate(x, h * 0.5, z);
  const tuftGeometry = merge([tuft(-0.47, 0.3, 0.55), tuft(-0.27, 0.28, 0.38),
    tuft(0.53, -0.32, 0.64), tuft(0.36, -0.26, 0.42), tuft(0.25, 0.44, 0.3)]);
  const layers: [THREE.BufferGeometry, string][] = [
    [terrain, "#98736c"], [grass, "#94af6c"], [tuftGeometry, "#628c4a"],
  ];
  const geometry = merge(layers.map(([part]) => part));
  const colors = new Float32Array(geometry.attributes.position.count * 3);
  let offset = 0;
  for (const [part, color] of layers) {
    const pigment = rgb(color);
    for (let i = 0; i < part.attributes.position.count; i++, offset += 3) colors.set(pigment, offset);
    part.dispose();
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const material = new THREE.ShaderMaterial({
    uniforms: gouacheUniforms({ phase }),
    vertexColors: true,
    vertexShader: "uniform float phase;\n" + GOUACHE_VERT.replace("wp = instanceMatrix * wp;", /* glsl */`
      wp = instanceMatrix * wp;
      float i = float(gl_InstanceID);
      wp.y += 0.55 * sin(i * 3.2 + phase * (0.65 + i * 0.13));
    `),
    fragmentShader: GOUACHE_FRAG,
  });
  // 2–6 rocks scattered round the rim by seed, so no two islands share a skyline.
  const rng = new RNG('rocks:' + seed);
  const places: [number, number, number, number][] = Array.from({ length: 2 + rng.int(5) }, () => {
    const a = rng.f() * Math.PI * 2, d = half + rng.range(4, 11);
    return [Math.cos(a) * d, -rng.range(6, 14), Math.sin(a) * d, rng.range(0.8, 2.1)];
  });
  const mesh = new THREE.InstancedMesh(geometry, material, places.length);
  // Bobbing changes only the visible pass. Enlarge the bounds by the full amplitude.
  mesh.layers.set(STROKE_LAYER);
  const pose = new THREE.Object3D();
  for (const [i, [x, y, z, size]] of places.entries()) {
    pose.position.set(x, y, z);
    pose.rotation.y = i * 1.2;
    pose.scale.setScalar(size);
    pose.updateMatrix();
    mesh.setMatrixAt(i, pose.matrix);
  }
  mesh.computeBoundingSphere();
  mesh.boundingSphere!.radius += 0.55;
  group.add(mesh);
  return { group, places };
}
