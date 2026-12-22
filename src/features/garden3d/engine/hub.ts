/* eslint-disable */
// @ts-nocheck
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { rgb } from "./palette";
import { U, VIEW_F, VIEW_R, VIEW_U } from "./shared";
import { ball, cyl, merge } from "./kit";
import { Sheet } from "./sheet";
import { STROKE_LAYER } from "./look";
import { SQUARE_LAMPS } from "../layout";
import { FALL_FRAG, cliffDepth, pigment, ribbon, vertexShader } from "./river-island";
import { RNG } from "./rng";

// =====================================================================================================
// The hub: the main island (tid "main"), where every bridge lands, is the centre of the whole garden. Its square
// holds a world tree in every island's colours, always full grown, with a beacon of light over its crown; springs
// pour off the cliffs on the three sides the river doesn't, and lanterns drift slowly round it.
// =====================================================================================================
const TAU = Math.PI * 2;
const mix = (a: string, b: string, t: number) => { const A = rgb(a), B = rgb(b); return A.map((v, i) => v + (B[i] - v) * t); };

/** What stands in an island's square: the world tree (in every island's colour) on main, the team tree elsewhere. */
export function centrePlan(I: { tid: string; colour: string; theme: string; thanks: number }, all: { colour: string }[]) {
  if (I.tid !== "main") return { colours: null, key: I.colour + "|" + I.theme + "|" + Math.min(I.thanks, 160) };
  const colours = [...new Set([I.colour, ...all.map((o) => o.colour)])];
  return { colours, key: "world|" + colours.join(",") };
}

// The canopy stays close to the square, even in the garden's tilted camera view.
function canopy(rng: RNG) {
  const out = [];
  const tier = (n: number, R: number, y: number, r: number, sy: number, turn: number) => {
    for (let i = 0; i < n; i++) {
      const a = turn + i / n * TAU + (rng.f() - 0.5) * 0.25, d = R * (0.92 + rng.f() * 0.16);
      out.push([Math.cos(a) * d, y + (rng.f() - 0.5) * 0.45, Math.sin(a) * d, r * (0.9 + rng.f() * 0.2), sy]);
    }
  };
  tier(9, 3.0, 8.5, 1.55, 0.58, 0.2);
  tier(6, 2.0, 10.3, 1.45, 0.6, 0.55);
  tier(3, 0.9, 11.5, 1.2, 0.68, 1.1);
  out.push([0, 11.9, 0, 1.35, 0.65]);
  return out;
}
export const CROWN = 12.8;

/** The world tree: taller than a team tree, with its canopy kept over the square. */
export function buildWorldTree(colours: string[], seed = "main") {
  const T = new Sheet("worldtree:" + seed + ":" + colours.join(","), { capacity: 49152, sway: { base: 5.5, amp: 0.04 } });
  const rng = T.rng;
  // the trunk: a core wrapped in twisting strands
  const trunk = [cyl(1.15, 7.7, {}, 16, 0.65), cyl(1.6, 0.9, {}, 16, 1.1)];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU + 0.3;
    trunk.push(cyl(0.38, 6.6, { x: Math.cos(a) * 0.85, z: Math.sin(a) * 0.85, rz: 0.065 * Math.cos(a), rx: -0.065 * Math.sin(a) }, 8, 0.17));
  }
  T.addStatic(merge(trunk), "bark");
  // roots over the cobbles, in the gaps between the lamps, benches, pots and the post box
  const roots = [];
  for (const deg of [10, 78, 115, 160, 185, 270, 292, 340]) {
    const a = deg * Math.PI / 180, len = 3.6 + rng.f() * 0.5;
    roots.push(cyl(0.5, len, { y: 0.75, rz: -(Math.PI / 2 + 0.17), ry: -a }, 8, 0.1));
  }
  T.addStatic(merge(roots), "bark");
  // great limbs up to the lowest tier
  const limbs = [];
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * TAU + 0.5;
    limbs.push(cyl(0.43, 4.1, { y: 5.0 + (i % 3) * 0.45, rz: -0.7, ry: -a }, 8, 0.18));
  }
  T.addStatic(merge(limbs), "bark");
  const clumps = canopy(rng);
  T.addStatic(merge(clumps.slice(0, 9).map(([x, y, z, r, sy]) => ball(r, { x, y, z, sy }, 16, 10))), "canopy");
  T.addStatic(merge(clumps.slice(9).map(([x, y, z, r, sy]) => ball(r, { x, y, z, sy }, 16, 10))), "canopyLight");
  // blossoms in every island's colour, solid so they read at any zoom, on the sides we see
  const toCam = new THREE.Vector3().copy(VIEW_F).negate();
  const dir = new THREE.Vector3();
  let k = 0;
  for (const [cx, cy, cz, r, sy] of clumps) {
    for (let i = 0; i < 24; i++) {
      do dir.set(rng.f() * 2 - 1, rng.f() * 2 - 1, rng.f() * 2 - 1); while (dir.lengthSq() > 1 || dir.dot(toCam) < 0.15);
      dir.normalize();
      const x = cx + dir.x * r * 1.02, y = cy + dir.y * r * sy * 1.02, z = cz + dir.z * r * 1.02, s = 0.24 + rng.f() * 0.1;
      const hex = colours[k++ % colours.length], col = i % 3 ? rgb(hex) : mix(hex, "#ffffff", 0.45);
      const pts = [];
      for (let j = 0; j < 5; j++) {
        const a0 = j / 5 * TAU + i, a1 = a0 + TAU / 5;
        pts.push(x, y, z, x + (VIEW_R.x * Math.cos(a0) + VIEW_U.x * Math.sin(a0)) * s, y + VIEW_U.y * Math.sin(a0) * s, z + (VIEW_R.z * Math.cos(a0) + VIEW_U.z * Math.sin(a0)) * s,
          x + (VIEW_R.x * Math.cos(a1) + VIEW_U.x * Math.sin(a1)) * s, y + VIEW_U.y * Math.sin(a1) * s, z + (VIEW_R.z * Math.cos(a1) + VIEW_U.z * Math.sin(a1)) * s);
      }
      T.tris(pts, col);
    }
  }
  // lanterns under the lowest tier, one in each island's colour in turn, and a soft glow in each clump by night
  T.glows = [];
  clumps.slice(0, 9).forEach(([cx, cy, cz, r, sy], i) => {
    const x = cx * 0.92, z = cz * 0.92, top = cy - r * sy * 0.8, y = top - 0.8, hex = colours[i % colours.length];
    T.glows.push([x, y, z, 1.8, 1]);
    T.stroke("pencil", [x, top, z, x, y + 0.3, z], { width: 0.03, color: rgb("graphite"), pressure: 0.9, seed: i, taper: 0.2, order0: 0.5, order1: 0.7 });
    T.addStatic(ball(0.23, { x, y, z, sy: 1.15 }, 10, 7), { solid: { color: hex, shade: 0, fill: 0.96, lit: 0.95, deep: 0.1, flat: 0 }, fill: null, line: { color: "graphite", width: 0.06, pressure: 0.9, over: 0, overSd: 0.01, again: 0 } });
  });
  for (const [x, y, z, r] of clumps) T.glows.push([x, y, z, r * 1.5, 0.4]);
  // bunting from each lamp to the trunk, flags in every island's colour and cream
  for (const [lx, lz] of SQUARE_LAMPS) {
    const ex = lx * 0.3, ez = lz * 0.3, ey = 4.6, n = 10, pts = [];
    for (let i = 0; i <= n; i++) { const t = i / n; pts.push(lx + (ex - lx) * t, 3.15 + (ey - 3.15) * t - Math.sin(t * Math.PI) * 0.5, lz + (ez - lz) * t); }
    T.stroke("pencil", pts, { width: 0.02, color: rgb("graphite"), pressure: 0.85, seed: lx * 3 + lz, taper: 0.1, order0: 0.5, order1: 0.8 });
    for (let i = 1; i < n; i++) {
      const j = i * 3, P = [pts[j], pts[j + 1] - 0.01, pts[j + 2]], w = 0.15, h = 0.24;
      T.tris([P[0] - VIEW_R.x * w, P[1], P[2] - VIEW_R.z * w, P[0] - VIEW_U.x * h, P[1] - VIEW_U.y * h, P[2] - VIEW_U.z * h, P[0] + VIEW_R.x * w, P[1], P[2] + VIEW_R.z * w],
        i % 2 ? rgb(colours[(i >> 1) % colours.length]) : rgb("#fff4d8"));
    }
  }
  T.finish();
  // Only this sheet fades on hover. Its materials belong to the swaying tree, so the rest of the garden
  // keeps the opaque gouache and darkening pencil it already uses.
  const ink = new Set(T.strokeMeshes.map((mesh) => mesh.material));
  const materials = T.meshes.map((mesh) => mesh.material);
  const original = materials.map((material) => ({
    transparent: material.transparent, depthWrite: material.depthWrite, blending: material.blending,
  }));
  const opacity = { value: 1 };
  materials.forEach((material) => {
    material.uniforms.uTreeOpacity = opacity;
    const end = material.fragmentShader.lastIndexOf("}");
    const fade = ink.has(material)
      ? "if (uTreeOpacity < 0.999) gl_FragColor = vec4(vColor * uGrade, cover * uTreeOpacity);\n"
      : "gl_FragColor.a *= uTreeOpacity;\n";
    material.fragmentShader = "uniform float uTreeOpacity;\n" + material.fragmentShader.slice(0, end) + fade + material.fragmentShader.slice(end);
    material.needsUpdate = true;
  });
  T.setHoverOpacity = (alpha) => {
    if (opacity.value === alpha) return;
    const wasFaded = opacity.value < 0.999, faded = alpha < 0.999;
    opacity.value = alpha;
    if (wasFaded === faded) return;
    materials.forEach((material, i) => {
      material.transparent = faded || original[i].transparent;
      material.depthWrite = faded ? false : original[i].depthWrite;
      material.blending = faded && ink.has(material) ? THREE.NormalBlending : original[i].blending;
      material.needsUpdate = true;
    });
  };
  return T;
}

// where on a side of the coast a spring falls: as far as it can be from the bridges and the river's ends
function springSpot(angle: number, half: number, avoid: number[]) {
  let best = null;
  for (let i = -8; i <= 8; i++) {
    const s = i / 20 * half, x = Math.cos(angle) * half - Math.sin(angle) * s, z = Math.sin(angle) * half + Math.cos(angle) * s;
    const a = Math.atan2(z, x);
    const gap = Math.min(...avoid.map((b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))), 9) - Math.abs(s) * 0.002;
    if (!best || gap > best.gap) best = { s, gap };
  }
  return best.s;
}

/**
 * The hub's motion: springs off three cliffs (the river has the fourth), lanterns orbiting the island, and a beacon
 * and halo over the world tree. Three draw calls for the lot plus one for the halo.
 * `avoid`: directions (radians, round the island's middle) the bridges leave in.
 */
export function buildHubMotion(river, colours: string[], avoid: number[]) {
  const group = new THREE.Group();
  const phase = { value: 0 };
  const { half, exit } = river;
  const depth = cliffDepth(half) + 13;
  const material = (fragment: string, vertex = vertexShader, extra = {}) => new THREE.ShaderMaterial({
    uniforms: { uGrade: U.uGrade, uTooth: U.uTooth, uSky: U.uSky, uUpp: U.uUpp, uViewR: U.uViewR, uViewU: U.uViewU, phase },
    vertexShader: vertex, fragmentShader: pigment + fragment,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, ...extra,
  });
  const add = (mesh, order: number) => { mesh.layers.set(STROKE_LAYER); mesh.renderOrder = order; group.add(mesh); return mesh; };

  // A wet hub has the river's fall on one side; a dry hub needs a spring on all four sides.
  const ends = river.dry ? [] : [Math.atan2(exit.z, exit.x), Math.atan2(river.points[0].z, river.points[0].x)];
  const fallSide = river.dry ? 0 : Math.round(ends[0] / (Math.PI / 2));
  const falls = [];
  for (let q = river.dry ? 0 : 1; q <= 3; q++) {
    const angle = (fallSide + q) * Math.PI / 2, s0 = springSpot(angle, half, [...avoid, ...ends]);
    const n = [Math.cos(angle), Math.sin(angle)], l = [-n[1], n[0]], w = 1.05 + (q % 2) * 0.25;
    falls.push(ribbon(32, (t, side) => {
      const s = (side - 0.5) * 2;
      const u = half - 0.15 + 1.5 * (1 - Math.exp(-t * 39)) + t * 1.8 + s * s * 0.23 * Math.sin(t * 9);
      const v = s0 + w * s * (1 + 0.34 * t) + 0.26 * Math.sin(t * 5 + q) * t;
      return [n[0] * u + l[0] * v, -0.5 - depth * t ** 1.62, n[1] * u + l[1] * v];
    }, 4));
  }
  add(new THREE.Mesh(mergeGeometries(falls), material(FALL_FRAG)), 16);
  falls.forEach((g) => g.dispose());

  // lanterns drifting slowly round the island, each in an island's colour, glowing after dark
  const quad = new THREE.PlaneGeometry(2, 2);
  const lanterns = new THREE.InstancedBufferGeometry();
  lanterns.setIndex(quad.index);
  lanterns.setAttribute("position", quad.attributes.position);
  lanterns.setAttribute("uv", quad.attributes.uv);
  const rng = new RNG("hub-lanterns"), N = 18;
  const orbit = [], tint = [];
  for (let i = 0; i < N; i++) {
    orbit.push(i / N * TAU + rng.range(-0.12, 0.12), half * rng.range(1.12, 1.42), rng.range(-7, 9), rng.range(0.018, 0.034));
    tint.push(...rgb(colours[i % colours.length]));
  }
  lanterns.instanceCount = N;
  lanterns.setAttribute("orbit", new THREE.InstancedBufferAttribute(new Float32Array(orbit), 4));
  lanterns.setAttribute("tint", new THREE.InstancedBufferAttribute(new Float32Array(tint), 3));
  const lanternMesh = add(new THREE.Mesh(lanterns, material(/* glsl */`
  varying vec3 vTint;
  float cover(float distanceToEdge) {
    float feather = max(0.003, 0.5 * fwidth(distanceToEdge));
    return 1.0 - smoothstep(-feather, feather, distanceToEdge);
  }
  void main() {
    vec2 p = brushUv * 2.0 - 1.0;
    float night = clamp(uSky.z + uSky.y * 0.5, 0.0, 1.0);

    // A paper shell with rounded shoulders, tapering down to its open hoop.
    float width = mix(0.30, 0.49, smoothstep(-0.43, 0.32, p.y));
    vec2 face = vec2(abs(p.x) - width + 0.16, abs(p.y - 0.05) - 0.37);
    float paperEdge = length(max(face, 0.0)) + min(max(face.x, face.y), 0.0) - 0.16;
    float body = cover(paperEdge);
    float seam = body * (1.0 - cover(paperEdge + 0.035));
    float ribDistance = abs(abs(p.x) - width * 0.54);
    float ribs = cover(ribDistance - 0.017) * body;
    float heat = 1.0 - smoothstep(0.07, 0.74, length(vec2(p.x * 1.65, p.y + 0.27)));
    vec3 honey = vec3(1.0, 0.58, 0.20);
    vec3 paper = mix(vTint, honey, 0.28) * mix(uGrade, vec3(1.0), night * 0.60);
    paper = mix(paper, vec3(1.0, 0.83, 0.48), heat * (0.42 + night * 0.38));
    paper *= (0.80 + 0.20 * grain()) * mix(0.78, 1.0, smoothstep(-0.43, 0.18, p.x));
    vec3 frame = vec3(0.33, 0.17, 0.10);
    paper = mix(paper, frame, max(seam * 0.78, ribs * 0.40));

    // The dark underside and its warm inner rim frame the burner.
    float opening = length((p - vec2(0.0, -0.43)) / vec2(0.30, 0.105));
    float hoop = cover((opening - 1.0) * 0.105);
    float hollow = cover((opening - 0.73) * 0.105);
    vec3 base = mix(honey * 0.86, frame, hollow);
    float flameWidth = mix(0.085, 0.015, smoothstep(-0.44, -0.22, p.y));
    float flame = cover((length((p - vec2(0.0, -0.34)) / vec2(flameWidth, 0.13)) - 1.0) * 0.085);
    vec3 c = mix(paper, base, hoop);
    c = mix(c, vec3(1.0, 0.89, 0.54), flame * 0.96);
    float shape = max(body, hoop);
    float halo = (1.0 - smoothstep(0.26, 0.95, length(p - vec2(0.0, -0.15)))) * (0.06 + 0.20 * night);
    float alpha = shape + halo * (1.0 - shape);
    c = mix(honey, c, shape / max(alpha, 0.001));
    gl_FragColor = vec4(c, alpha);
  }`, /* glsl */`
  attribute vec4 orbit;
  attribute vec3 tint;
  uniform float phase;
  uniform vec3 uViewR, uViewU;
  uniform float uUpp;
  varying vec2 brushUv;
  varying vec3 vTint;
  void main() {
    float a = orbit.x + phase * orbit.w;
    vec3 c = vec3(cos(a) * orbit.y, orbit.z + 0.7 * sin(phase * 0.5 + orbit.x * 3.0), sin(a) * orbit.y);
    vec3 p = c + max(1.5, 8.0 * uUpp) * (uViewR * position.x + uViewU * position.y);
    brushUv = uv;
    vTint = tint;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }`)), 33);
  lanternMesh.frustumCulled = false;

  // the beacon: a soft column of light out of the crown, and a halo ring round it; strongest far out and at night
  const strength = /* glsl */`
    float night = clamp(uSky.z + uSky.y * 0.6, 0.0, 1.0);
    float far = smoothstep(0.035, 0.3, uUpp);
    float strength = mix(0.2, 1.0, far) * mix(0.55, 1.0, night);
    vec3 gold = mix(vec3(1.0, 0.86, 0.5), vec3(1.0, 0.93, 0.72), night);`;
  const beam = add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), material(/* glsl */`
  uniform float uUpp;
  void main() {
    ${strength}
    float x = brushUv.x * 2.0 - 1.0, y = brushUv.y;
    float core = exp(-x * x * 7.0) * 0.6 + exp(-x * x * 40.0) * 0.6;
    float rise = smoothstep(0.0, 0.08, y) * pow(1.0 - y, 2.6);
    float shimmer = 0.85 + 0.15 * sin(y * 40.0 - phase * 1.6 + x * 3.0);
    gl_FragColor = vec4(gold, min(1.0, core * rise * shimmer * strength * (0.85 + 0.15 * grain())));
  }`)), 41);
  // stand the column in the picture's own plane, so it always faces us
  beam.matrixAutoUpdate = false;
  beam.matrix.makeBasis(VIEW_R.clone().multiplyScalar(8), new THREE.Vector3(0, 38, 0), new THREE.Vector3().crossVectors(VIEW_R, new THREE.Vector3(0, 1, 0)))
    .setPosition(0, CROWN - 2, 0);
  const halo = add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), material(/* glsl */`
  uniform float uUpp;
  void main() {
    ${strength}
    vec2 p = brushUv * 2.0 - 1.0;
    float r = length(p), a = atan(p.y, p.x);
    float ring = exp(-pow((r - 0.78) / 0.09, 2.0)) * (0.75 + 0.25 * sin(a * 9.0 + phase * 0.8));
    float inner = exp(-pow((r - 0.5) / 0.05, 2.0)) * 0.4;
    gl_FragColor = vec4(gold, min(1.0, (ring + inner) * strength) * (0.85 + 0.15 * grain()));
  }`)), 41);
  halo.scale.set(12, 1, 12);
  halo.position.y = CROWN + 1;
  return {
    group,
    update(dt: number) { phase.value += dt; },
    dispose() {
      group.traverse((m) => { m.geometry?.dispose(); m.material?.dispose(); });
      quad.dispose();
      group.removeFromParent();
    },
  };
}
