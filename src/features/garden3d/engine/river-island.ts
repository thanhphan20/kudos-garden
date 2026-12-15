import * as THREE from "three";
import { BANK_MARGIN, BRIDGE_HALF_WIDTH, BRIDGE_PLANK, BRIDGE_RISE, WATER_Y, bridgeDeck, type RiverPlan } from "../river";
import { ball, boxC, cyl, merge, slabShape } from "./kit";
import { GOUACHE_FRAG, GOUACHE_VERT, gouacheUniforms, STROKE_LAYER } from "./look";
import { rgb } from "./palette";
import { hashStr, RNG } from "./rng";
import type { Sheet } from "./sheet";
import { U, VIEW_F } from "./shared";
import { colored } from "./styles";
import type { Point } from "./animals/placement";

type Coast = [number, number][];
type Sample = (t: number, side: number) => Point;
const turfDepth = 0.74;
const cliffColors = ["#ba906b", "#986c5c", "#c49b7d", "#9e7883", "#785e70", "#645769"];
const cliffStyles = cliffColors.map((color) => colored(color, "#68525b", {
  fill: { angle: 12, spacing: 1.55, dash: 2.4, gap: 1.1, skip: 0.5, pressure: 0.36 },
}));

// Triangulated strips share their row endpoints, including the curved fall lip.
function ribbon(rows: number, sample: Sample, columns = 1) {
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

export function cutTurf(sheet: Sheet, coast: Coast, river: RiverPlan) {
  const bank = (side: number): Coast => river.points.map(({ x, z, width }) => [x, z + side * (width + BANK_MARGIN)]);
  const north = [...bank(-1), ...coast.slice(18).reverse()];
  const south = [...bank(1).reverse(), ...coast.slice(0, 18).reverse()];
  for (const lawn of [north, south]) {
    sheet.addStatic(slabShape(lawn, -turfDepth, turfDepth), ["meadow", "cutEarth"], { order: [0, 0.3], creaseDeg: 50 });
  }
  for (const direction of [-1, 1]) {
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

export function drawCliffs(sheet: Sheet, coast: Coast, river: RiverPlan) {
  const { half, exit } = river;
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
  layers.slice(1).forEach((row, i) => sheet.addStatic(band(layers[i]!, row), cliffStyles[i], { creaseDeg: 38 }));
  const bottom = layers.at(-1)!;
  sheet.addStatic(band(bottom, bottom.map(() => [0.14 * half, -depth - 3, 0.17 * half])), cliffStyles.at(-1), { creaseDeg: 38 });

  const stones: THREE.BufferGeometry[] = [], crystals: THREE.BufferGeometry[] = [];
  // Roots and ivy hang over the two faces visible from the garden camera.
  for (const [from, to] of [[0, 9], [27, 36]]) {
    for (let i = from!; i < to!; i++) {
      const j = (i + 1) % coast.length;
      const [ax, az] = coast[i]!, [bx, bz] = coast[j]!;
      const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 4.5);
      for (let k = 0; k < n; k++) {
        const t = (k + 0.45) / n, x = THREE.MathUtils.lerp(ax, bx, t), z = THREE.MathUtils.lerp(az, bz, t);
        if (Math.abs(x - exit.x) < 1 && Math.abs(z - exit.z) < exit.width + 1.3) continue;
        const vine = rng.chance(0.5), length = rng.range(2.2, 6.3), bend = rng.range(-1.1, 1.1);
        const edge = new THREE.Vector2(bz - az, ax - bx).normalize();
        const path: Point[] = Array.from({ length: 8 }, (_, j) => {
          const f = j / 7, drift = Math.sin(f * 5 + t) * bend;
          return [x + edge.x * 0.18 - edge.y * drift, -0.22 - f * length, z + edge.y * 0.18 + edge.x * drift];
        });
        sheet.stroke(vine ? "crayon" : "pencil", path.flat(), {
          width: vine ? 0.19 : 0.13, color: rgb(vine ? "#597d4c" : "#735447"),
          pressure: 0.89, seed: i * 100 + k, taper: 0.9, order0: 0.5, order1: 0.78,
        });
        if (vine) for (const [j, [px, py, pz]] of path.entries()) {
          if (!j) continue;
          const side = j % 2 ? 1 : -1;
          sheet.stroke("crayon", [px, py, pz, px - edge.y * side * 0.38, py - 0.3, pz + edge.x * side * 0.38],
            { width: 0.23, color: rgb(j % 3 ? "#779957" : "#a0b170"), pressure: 0.86, seed: j + k, taper: 1, order0: 0.6, order1: 0.88 });
        }
      }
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
  plant: (x: number, z: number, rng: RNG) => void,
) {
  const rng = new RNG(hashStr("river-banks:" + river.half));
  const rocks: THREE.BufferGeometry[] = [], pads: THREE.BufferGeometry[] = [],
    blossoms: THREE.BufferGeometry[] = [], planks: THREE.BufferGeometry[] = [], wood: THREE.BufferGeometry[] = [];
  const frogPads: Point[] = [], foam: { x: number; z: number; radius: number }[] = [];
  function lily(x: number, z: number, flower: boolean, scale = 1) {
    const y = WATER_Y + 0.036, ry = rng.range(0, 6);
    const pad = new THREE.CircleGeometry(rng.range(0.21, 0.32) * scale, 10, 0.32, Math.PI * 1.83);
    pads.push(pad.rotateX(-Math.PI / 2).rotateY(ry).translate(x, y, z));
    if (flower) blossoms.push(ball(0.12 * scale, { x: x - 0.06, y: y + 0.04, z: z + 0.08, sy: 0.58 }, 7, 5));
    return [x, y + 0.03, z] satisfies Point;
  }
  const { points } = river;
  // Top-facing strips: lower ends sit just below the surface.
  for (const side of [-1, 1]) {
    const bank = ribbon(points.length - 1, (t, u) => {
      const { x, z, width } = points[Math.round(t * (points.length - 1))]!;
      const k = side > 0 ? u : 1 - u;
      return [x, THREE.MathUtils.lerp(WATER_Y - 0.04, 0.001, k), z + side * (width - 0.12 + (BANK_MARGIN + 0.12) * k)];
    });
    sheet.addStatic(bank, "sand", { order: [0.08, 0.4] });
  }
  const water = ribbon(points.length - 1, (t, side) => {
    const p = points[Math.round(t * (points.length - 1))]!;
    return [p.x, WATER_Y, p.z + (2 * side - 1) * p.width];
  });
  // Keep the pond pigments. The current itself is drawn in channel coordinates.
  sheet.addStatic(water, { solid: { color: "aqua", shade: 0, fill: 0.9, lit: 1, deep: 0 } }, { order: [0.12, 0.4] });
  for (let i = 4; i < points.length - 4; i += 3) {
    const { x, z, width } = points[i]!;
    if (river.bridges.some((b) => Math.abs(b.x - x) < 1.3) || Math.abs(x - river.mill.x) < 2.3) continue;
    const side = rng.chance(0.5) ? 1 : -1;
    if (width > 0.85) {
      const bx = x + rng.range(-0.3, 0.3), bz = z + side * (width + rng.range(-0.16, 0.34));
      const r = rng.range(0.21, 0.56);
      rocks.push(ball(r, { x: bx, y: WATER_Y, z: bz, sy: 0.64, sx: 1.25 }, 7, 4));
      if (rng.chance(0.58)) plant(x, z + side * (width + 0.6), rng);
    }
    if (i % 9 === 4) {
      const scale = Math.min(1, width * 1.05);
      const px = x + rng.range(-0.38, 0.38), pz = z - side * width * 0.42;
      lily(px, pz, i % 2 !== 0, scale);
      rocks.push(ball(0.35 * scale, { x: x - 0.58, y: WATER_Y - 0.01, z: z + 0.28 * scale, sx: 1.26, sy: 0.68 }, 8, 5));
      foam.push({ x: x - 0.56, z: z + 0.28 * scale, radius: 0.39 * scale });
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
        const z = start + len * t;
        wood.push(cyl(t === 0.5 ? 0.12 : 0.075, 0.88, { x: x + side, z, y: bridgeDeck(t) - 0.19 }, 7));
        if (t === 0.5) foam.push({ x: x + side, z, radius: 0.17 });
      }
      sheet.stroke("crayon", rail, { width: 0.116, color: rgb("#8a5a2e"), pressure: 1, seed: x + side, taper: 0.15, order0: 0.5, order1: 0.9 });
    }
  }
  sheet.addStatic(merge(rocks), "stone");
  sheet.addStatic(merge(pads), "olive");
  sheet.addStatic(merge(blossoms), "card");
  sheet.addStatic(merge(planks), "plank");
  sheet.addStatic(merge(wood), "wood");
  return { frogPads, foam };
}

const vertexShader = /* glsl */ `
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
const pigment = /* glsl */ `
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

export function riverMotion(river: RiverPlan, foam: ReturnType<typeof drawRiver>["foam"]) {
  const group = new THREE.Group();
  const { exit, half } = river;
  const depth = cliffDepth(half) + 13;
  const phase = { value: 1.5 };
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
    return [p.x, WATER_Y + 0.015, p.z + (u - 0.5) * 2 * p.width];
  }), /* glsl */`
  uniform float lengthInMetres;
  void main() {
    float lanes = brushUv.y * 7.0;
    float lane = floor(lanes);
    float x = brushUv.x * lengthInMetres - phase * (1.35 + hash(lane + 1.0) * 0.45);
    float repeats = fract(x / (2.2 + 2.7 * hash(lane + 2.0)) + hash(lane + 3.0));
    float curve = 0.5 + 0.15 * sin(repeats * 10.0 + lane);
    float dash = (1.0 - smoothstep(0.075, 0.22, abs(fract(lanes) - curve))) *
      smoothstep(0.06, 0.14, repeats) * (1.0 - smoothstep(0.30, 0.43, repeats));
    vec3 ink = mix(vec3(0.24, 0.54, 0.68), vec3(0.94, 0.98, 0.94), hash(lane + 4.0));
    gl_FragColor = vec4(ink * uGrade, dash * (0.33 + 0.65 * grain()));
  }`);
  flow.renderOrder = 0.45;

  const waterfallPoint: Sample = (t, side) => {
    const spread = 1 + 0.34 * t;
    const s = (side - 0.5) * 2;
    return [
      exit.x - 0.21 + 1.7 * (1 - Math.exp(-t * 39)) + t * 1.8 + s * s * 0.23 * Math.sin(t * 9),
      WATER_Y + 0.015 - depth * t ** 1.62,
      exit.z + exit.width * s * spread + 0.26 * Math.sin(t * 5) * t,
    ];
  };
  const fall = brush(ribbon(32, waterfallPoint, 4), /* glsl */`
  void main() {
    float t = brushUv.x, u = brushUv.y;
    float lane = u * 13.0 + sin(t * 17.0 - phase * 1.2 + u * 9.0) * 0.16;
    float shift = phase * (0.51 + hash(floor(lane) + 1.0) * 0.12);
    float ribbons = 1.0 - smoothstep(0.11, 0.42, abs(fract(lane) - 0.5));
    float streak = smoothstep(0.49, 0.88, fract(t * 6.4 - shift + hash(floor(lane) + 2.0)));
    float edges = smoothstep(0.0, 0.13, u) * smoothstep(0.0, 0.13, 1.0 - u);
    float fade = 1.0 - smoothstep(0.54, 1.0, t + (0.5 - grain()) * 0.12);
    vec3 ink = mix(vec3(0.42, 0.75, 0.85), vec3(0.91, 0.97, 0.96), 0.08 + ribbons * 0.45 + streak * 0.25);
    gl_FragColor = vec4(ink * uGrade, (0.86 + ribbons * 0.14) * edges * fade);
  }`);
  // Paint the fall over cliff hatching and under the night highlights.
  fall.renderOrder = 16;

  const foamMesh = brush(new THREE.PlaneGeometry().rotateX(-Math.PI / 2), /* glsl */`
  void main() {
    vec2 p = 2.0 * brushUv - 1.0;
    float a = atan(p.y, p.x);
    float r = length(p);
    float arc = smoothstep(-0.28, 0.51, cos(a));
    float circle = 1.0 - smoothstep(0.055, 0.14, abs(r - 0.72 - 0.09 * sin(phase * 4.0 + a * 3.0)));
    gl_FragColor = vec4(vec3(0.94, 0.99, 0.97) * uGrade, arc * circle * (0.37 + 0.55 * grain()));
  }`, foam.length) as THREE.InstancedMesh;
  const pose = new THREE.Object3D();
  foam.forEach(({ x, z, radius }, i) => {
    pose.position.set(x, WATER_Y + 0.028, z);
    pose.scale.set(radius * 3.1, 1, radius * 2.4);
    pose.updateMatrix();
    foamMesh.setMatrixAt(i, pose.matrix);
  });
  foamMesh.renderOrder = 0.49;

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

export function floatingRocks(half: number, phase: THREE.IUniform<number>) {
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
  const places: [number, number, number, number][] = [
    [-half - 4.2, -7, half * 0.32, 2.1],
    [-half - 8.5, -12, half * 0.4, 1.05],
    [-half * 0.23, -8, half + 6.5, 1.6],
    [half + 7.4, -9, half * 0.13, 1.85],
    [half + 10.8, -14, half * 0.19, 0.82],
  ];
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
