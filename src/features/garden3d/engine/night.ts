/** The after-dark marks share the garden's mood and are instanced across all islands. */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { STROKE_LAYER } from "./look";
import type { NightLights } from "./light-layout";
import { hashStr, RNG } from "./rng";
import { GLSL_COMMON, GLSL_TOOTH, U } from "./shared";
import { createSky } from "./sky";

const GLOW_VERT = /* glsl */ `
uniform vec3 uViewR, uViewU, uViewF;
uniform float uUpp, uDpr, uDrift, uGlow, uNight;
attribute vec4 iAt;
attribute vec2 iStyle; // seed for flies, effect strength
attribute float iKind; // 0 lamp, 1 string bulb, 2 fire, 3 firefly
varying vec2 vP;
varying float vK, vKind;
void main() {
  vec3 p = iAt.xyz;
  float size = iAt.w, k = uGlow * iStyle.y;
  float phase = iStyle.x * 6.283;
  if (iKind > 2.5) {
    float t = uDrift, s = phase;
    p += vec3(sin(t * 0.31 + s) * 0.66 + sin(t * 0.83 + s * 2.7) * 0.26,
              sin(t * 0.57 + s * 1.9) * 0.28,
              cos(t * 0.26 + s * 1.3) * 0.66 + sin(t * 0.71 + s * 3.1) * 0.26);
    size = max(size, 8.5 * uDpr * uUpp);
    k = (0.24 * uGlow + 0.76 * uNight) * (0.79 + 0.21 * sin(t * 2.3 + s * 5.0));
  } else if (iKind > 1.5) {
    k *= 0.86 + 0.10 * sin(uDrift * 12.0 + phase) + 0.04 * sin(uDrift * 21.0);
  } else if (iKind > 0.5) {
    size = max(size, 5.0 * uDpr * uUpp);
  }
  vP = position.xy;
  vK = k;
  vKind = iKind;
  float bias = iKind < 0.5 ? 0.19 : 0.07;
  vec3 wp = p + (uViewR * vP.x + uViewU * vP.y) * size * 0.5 - uViewF * bias;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}`;

const GLOW_FRAG = /* glsl */ `
uniform float uNight;
varying vec2 vP;
varying float vK, vKind;
void main() {
  float d = length(vP);
  if (d > 1.0) discard;
  float halo = (1.0 - d) * (1.0 - d);
  float core = 1.0 - smoothstep(0.08, 0.27, d);
  vec3 lamp = mix(vec3(1.0, 0.47, 0.13), vec3(1.0, 0.63, 0.25), uNight);
  vec3 color = lamp * (halo * 0.50 + core * 0.30);
  if (vKind > 2.5) color = vec3(0.87, 1.0, 0.38) * (halo * 0.64 + core * 0.83);
  else if (vKind > 1.5) color = vec3(1.0, 0.43, 0.08) * halo * 0.61;
  else if (vKind > 0.5) color = lamp * halo * 0.33 + vec3(1.0, 0.79, 0.45) * core * 0.92;
  gl_FragColor = vec4(color * vK, 1.0);
}`;

const SURFACE_VERT = /* glsl */ `
uniform vec3 uViewF;
attribute vec4 iAt;
attribute vec4 iStyle; // depth or height, strength, rotation, effect kind
varying vec2 vP;
varying vec3 vStyle;
void main() {
  vec2 p = position.xy;
  vec2 span = p * vec2(iAt.w, iStyle.x) * 0.5;
  float angle = iStyle.z;
  vec2 ground = mat2(cos(angle), sin(angle), -sin(angle), cos(angle)) * vec2(span.x, -span.y);
  float pane = step(2.5, iStyle.w);
  vec3 offset = mix(vec3(ground.x, 0.0, ground.y), vec3(span, 0.0), pane);
  vP = p;
  vStyle = vec3(iStyle.y, iStyle.w, iAt.x + iAt.z);
  gl_Position = projectionMatrix * viewMatrix * vec4(iAt.xyz + offset - uViewF * 0.014, 1.0);
}`;

const SURFACE_FRAG = /* glsl */ `
uniform sampler2D uTooth;
uniform float uGlow, uNight, uDrift, uDpr;
varying vec2 vP;
varying vec3 vStyle;
void main() {
  float d = dot(vP, vP), kind = vStyle.y;
  float tooth = texture2D(uTooth, gl_FragCoord.xy / (512.0 * uDpr)).r;
  float strength = vStyle.x, alpha = 0.0;
  vec3 color = vec3(1.0, 0.64, 0.28);
  if (kind > 2.5) {
    vec2 edge = abs(vP);
    float frame = smoothstep(0.03, 0.11, edge.x) * smoothstep(0.03, 0.11, edge.y);
    alpha = frame * (1.0 - smoothstep(0.89, 1.0, max(edge.x, edge.y)));
    color = vec3(1.0, 0.65 + vP.y * 0.08, 0.23);
  } else if (kind > 1.5) {
    float ripple = sin(vP.y * 19.0 + 0.7 * sin(vP.x * 6.0) - uDrift * 0.65);
    alpha = pow(max(0.0, 1.0 - d), 1.8) * (0.20 + 0.80 * smoothstep(0.1, 0.95, ripple));
    color = mix(vec3(1.0, 0.63, 0.26), vec3(0.65, 0.78, 1.0), uNight);
  } else {
    alpha = pow(max(0.0, 1.0 - d), 2.3);
    if (kind > 0.5) alpha *= 0.88 + 0.08 * sin(uDrift * 12.0 + vStyle.z) + 0.04 * sin(uDrift * 21.0);
  }
  gl_FragColor = vec4(color * alpha * strength * uGlow * (0.68 + 0.48 * tooth), 1.0);
}`;

const SOLID_VERT = /* glsl */ `
uniform float uDrift, uGlow;
attribute vec4 iAt;
attribute vec4 paint;
varying vec4 vPaint;
varying vec3 vWorld, vNormal;
void main() {
  vec3 p = position;
#ifdef FLAME
  float phase = iAt.x + iAt.z;
  float flicker = 1.0 + (0.12 * sin(uDrift * 12.0 + phase) + 0.07 * sin(uDrift * 21.0)) * uGlow;
  p.x += p.y * p.y * 0.12 * sin(uDrift * 9.0 + phase) * uGlow;
  p.y *= flicker;
#endif
  vWorld = iAt.xyz + p * iAt.w;
  vNormal = normal;
  vPaint = paint;
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
}`;

const SOLID_FRAG = /* glsl */ `
${GLSL_COMMON}
${GLSL_TOOTH}
uniform vec3 uLampSun;
uniform float uGlow;
varying vec4 vPaint;
varying vec3 vWorld, vNormal;
void main() {
  float tooth = toothAt(pictureOf(vWorld));
  float shade = 0.74 + 0.26 * max(dot(normalize(vNormal), uLampSun), 0.0);
  vec3 pigment = vPaint.rgb * shade * uGrade;
  vec3 lit = vPaint.rgb * (0.93 + 0.12 * shade);
  vec3 color = mix(pigment, lit, min(1.0, uGlow * vPaint.a));
#ifdef FLAME
  color = mix(pigment, lit, min(1.0, uGlow * 1.8));
#endif
  gl_FragColor = vec4(color * (0.89 + 0.18 * tooth), 1.0);
}`;

function paint(geometry: THREE.BufferGeometry, rgb: readonly number[], emissive = 0) {
  const solid = geometry.index ? geometry.toNonIndexed() : geometry;
  const colors = new Float32Array(solid.getAttribute("position").count * 4);
  for (let i = 0; i < colors.length; i += 4) colors.set([...rgb, emissive], i);
  solid.setAttribute("paint", new THREE.BufferAttribute(colors, 4));
  return solid;
}

function lampGeometry() {
  const metal = [0.25, 0.28, 0.32], edge = [0.35, 0.36, 0.38];
  return mergeGeometries([
    paint(new THREE.CylinderGeometry(0.13, 0.19, 0.20, 6).translate(0, 0.10, 0), edge),
    paint(new THREE.CylinderGeometry(0.045, 0.075, 1.87, 6).translate(0, 1.03, 0), metal),
    paint(new THREE.CylinderGeometry(0.13, 0.095, 0.12, 6).translate(0, 1.99, 0), edge),
    paint(new THREE.CylinderGeometry(0.17, 0.11, 0.37, 6).translate(0, 2.19, 0), [1.0, 0.69, 0.25], 1.4),
    paint(new THREE.ConeGeometry(0.23, 0.20, 6).translate(0, 2.45, 0), metal),
  ]);
}

function flameGeometry() {
  return mergeGeometries([
    paint(new THREE.ConeGeometry(0.34, 0.98, 5).rotateZ(-0.16).translate(-0.07, 0.52, 0), [1.0, 0.38, 0.12]),
    paint(new THREE.ConeGeometry(0.23, 0.69, 5).rotateZ(0.20).translate(0.15, 0.37, 0.11), [1.0, 0.62, 0.18]),
    paint(new THREE.ConeGeometry(0.17, 0.53, 5).rotateZ(-0.25).translate(0.06, 0.30, 0.27), [1.0, 0.87, 0.42]),
  ]);
}

function setInstances(mesh: THREE.Mesh<THREE.InstancedBufferGeometry>, count: number, attributes: Record<string, [number[], number]>) {
  const old = mesh.geometry;
  const geometry = new THREE.InstancedBufferGeometry();
  for (const [name, attribute] of Object.entries(old.attributes)) {
    if (!(attribute instanceof THREE.InstancedBufferAttribute)) geometry.setAttribute(name, attribute);
  }
  geometry.setIndex(old.index);
  for (const [name, [values, width]] of Object.entries(attributes)) {
    geometry.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(values), width));
  }
  geometry.instanceCount = count;
  old.dispose();
  mesh.geometry = geometry;
}

export function createNight(scene: THREE.Scene) {
  const uDrift = { value: 0 };
  const uniforms = { ...U, uDrift, uLampSun: { value: new THREE.Vector3(0.3, 0.85, 0.43).normalize() } };
  const sky = createSky(scene, { uSky: U.uSky, uDrift });
  const sheets = new THREE.PlaneGeometry(2, 2);

  function batch(source: THREE.BufferGeometry, vertexShader: string, fragmentShader: string, options: THREE.ShaderMaterialParameters) {
    const geometry = new THREE.InstancedBufferGeometry();
    for (const [name, attribute] of Object.entries(source.attributes)) geometry.setAttribute(name, attribute);
    geometry.setIndex(source.index);
    geometry.instanceCount = 0;
    const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, ...options }));
    mesh.frustumCulled = false;
    mesh.layers.set(STROKE_LAYER);
    scene.add(mesh);
    return mesh;
  }

  const added = { blending: THREE.AdditiveBlending, depthWrite: false, transparent: true };
  const glows = batch(sheets, GLOW_VERT, GLOW_FRAG, added);
  const surfaces = batch(sheets, SURFACE_VERT, SURFACE_FRAG, added);
  const posts = batch(lampGeometry(), SOLID_VERT, SOLID_FRAG, {});
  const fires = batch(flameGeometry(), SOLID_VERT, SOLID_FRAG, { defines: { FLAME: 1 } });
  surfaces.renderOrder = 22;
  glows.renderOrder = 40;

  return {
    resize: sky.resize,
    place(lights: NightLights) {
      const at: number[] = [], styles: number[] = [], kinds: number[] = [];
      const addGlow = (x: number, y: number, z: number, width: number, kind: number, strength: number, seed = 0) => {
        at.push(x, y, z, width);
        styles.push(seed, strength);
        kinds.push(kind);
      };
      for (const [x, y, z, w, k = 1] of lights.glows) addGlow(x, y, z, w, 0, k);
      for (const [x, y, z, w, k = 1] of lights.bulbs) addGlow(x, y, z, w, 1, k);
      for (const [x, y, z, scale] of lights.fires) addGlow(x, y + 0.47 * scale, z, 2.7 * scale, 2, 1);
      const random = new RNG(hashStr("fireflies"));
      // Water and the corral get their own cluster. Meadows use broader, sparser clusters.
      for (const [x, z, radius] of lights.habitats) {
        const count = radius < 4 ? 10 : 6;
        for (let i = 0; i < count; i++) {
          const angle = random.f() * Math.PI * 2, r = Math.sqrt(random.f()) * radius;
          addGlow(x + Math.cos(angle) * r, 0.55 + random.f() * 1.45, z + Math.sin(angle) * r, 0.53, 3, 1, random.f());
        }
      }
      setInstances(glows, kinds.length, { iAt: [at, 4], iStyle: [styles, 2], iKind: [kinds, 1] });

      const surfaceAt: number[] = [], surfaceStyles: number[] = [];
      const addSurface = (x: number, y: number, z: number, w: number, d: number, k: number, angle: number, mode: number) => {
        surfaceAt.push(x, y, z, w);
        surfaceStyles.push(d, k, angle, mode);
      };
      for (const [x, y, z, w, d, k, angle = 0] of lights.pools) addSurface(x, y, z, w, d, k, angle, 0);
      for (const [x, y, z, k] of lights.fires) addSurface(x, y + 0.045, z, 6.3 * k, 6.3 * k, 0.51, 0, 1);
      for (const [x, y, z, w, d, k, angle = 0] of lights.reflections) addSurface(x, y, z, w, d, k, angle, 2);
      for (const [x, y, z, w, h] of lights.panes) addSurface(x, y, z, w, h, 0.58, 0, 3);
      setInstances(surfaces, surfaceAt.length / 4, { iAt: [surfaceAt, 4], iStyle: [surfaceStyles, 4] });
      setInstances(posts, lights.posts.length, { iAt: [lights.posts.flatMap(([x, z, scale = 1]) => [x, 0.015, z, scale]), 4] });
      setInstances(fires, lights.fires.length, { iAt: [lights.fires.flat(), 4] });
    },
    show() {
      const lit = U.uGlow.value > 0.01;
      glows.visible = surfaces.visible = posts.visible = lit;
      sky.show();
    },
    drift(time: number, calm: boolean) {
      uDrift.value = calm ? 0 : time;
    },
    dispose() {
      sky.dispose();
      for (const object of [glows, surfaces, posts, fires]) {
        object.removeFromParent();
        object.geometry.dispose();
        object.material.dispose();
      }
    },
  };
}
