/**
 * What comes out after dark, in two draws: the glow of every lamp and window
 * together with the fireflies (instanced, facing the page), and the stars on
 * the paper behind the island. Both only add light.
 */
import * as THREE from "three";
import { STROKE_LAYER } from "./look";
import type { Mood } from "./moods";
import { hashStr, RNG } from "./rng";
import { U } from "./shared";

/** Where a lamp or a window is, and how wide its glow. */
export type Glow = [x: number, y: number, z: number, size: number];
/** A pond or a piece of meadow for fireflies to drift over. */
export type Patch = [x: number, z: number, radius: number];

const FIREFLIES = 48;
const BY_THE_SQUARE = 10; // and a few more round each team's square
const STARS = 260;

const GLOW_VERT = /* glsl */ `
uniform vec3 uViewR, uViewU, uViewF;
uniform float uUpp, uDpr, uDrift, uGlow, uNight;
attribute vec2 corner;
attribute vec4 iAt;                    // where, and how wide (metres)
attribute float iSeed;                 // below 0: a lamp; otherwise a firefly
varying vec2 vP;
varying float vK, vFly;
void main(){
  vec3 p = iAt.xyz;
  float size = iAt.w, k = uGlow;
  vFly = step(0.0, iSeed);
  if (vFly > 0.5) {
    float t = uDrift, s = iSeed * 6.283;
    p += vec3(sin(t * 0.31 + s) * 0.9 + sin(t * 0.83 + s * 2.7) * 0.35, sin(t * 0.57 + s * 1.9) * 0.3,
              cos(t * 0.26 + s * 1.3) * 0.9 + sin(t * 0.71 + s * 3.1) * 0.35);
    size = max(size, 8.0 * uDpr * uUpp);                   // still a speck of light from far away
    k = uNight * (0.65 + 0.35 * sin(t * 2.3 + s * 5.0));
  }
  vP = corner; vK = k;
  vec3 wp = p + (uViewR * corner.x + uViewU * corner.y) * size * 0.5 - uViewF * 0.35;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}`;

const GLOW_FRAG = /* glsl */ `
uniform float uNight;
varying vec2 vP;
varying float vK, vFly;
void main(){
  float d = length(vP);
  if (d > 1.0) discard;
  float halo = (1.0 - d) * (1.0 - d), core = 1.0 - smoothstep(0.12, 0.26, d);
  vec3 lamp = mix(vec3(1.0, 0.46, 0.1), vec3(1.0, 0.66, 0.24), uNight);       // warmer at dusk
  vec3 c = vFly > 0.5 ? vec3(0.82, 1.0, 0.34) * (halo * 0.7 + core * 0.9) : lamp * (halo * 0.8 + core * 0.4);
  gl_FragColor = vec4(c * vK, 1.0);
}`;

const STAR_VERT = /* glsl */ `
uniform float uDpr;
varying float vSize;
void main(){
  vSize = position.z;
  gl_Position = vec4(position.xy, 0.999, 1.0);             // on the sheet, behind everything
  gl_PointSize = position.z * uDpr;
}`;

const STAR_FRAG = /* glsl */ `
uniform float uNight;
varying float vSize;
void main(){
  float d = length(gl_PointCoord - 0.5) * 2.0;
  gl_FragColor = vec4(vec3(0.82, 0.86, 1.0) * (1.0 - smoothstep(0.35, 1.0, d)) * uNight * min(1.0, vSize / 2.4), 1.0);
}`;

export function createNight(scene: THREE.Scene) {
  const uniforms = {
    ...U,
    uGlow: { value: 0 },
    uNight: { value: 0 },
    uDrift: { value: 0 },
  };
  const added = { blending: THREE.AdditiveBlending, depthWrite: false };

  const glowMaterial = new THREE.ShaderMaterial({
    vertexShader: GLOW_VERT,
    fragmentShader: GLOW_FRAG,
    uniforms,
    transparent: true,
    ...added,
  });
  const glows = new THREE.Mesh(
    new THREE.InstancedBufferGeometry(),
    glowMaterial,
  );
  glows.renderOrder = 40;

  const rng = new RNG(hashStr("stars"));
  const starGeometry = new THREE.BufferGeometry();
  const sky = Array.from({ length: STARS }, () => [
    rng.f() * 2 - 1,
    rng.f() * 2 - 1,
    1.4 + rng.f() ** 3 * 3,
  ]);
  starGeometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(sky.flat(), 3),
  );
  // not "transparent": so that it is drawn before the strokes, and they lie over it
  const stars = new THREE.Points(
    starGeometry,
    new THREE.ShaderMaterial({
      vertexShader: STAR_VERT,
      fragmentShader: STAR_FRAG,
      uniforms,
      ...added,
    }),
  );
  stars.renderOrder = 1000;

  for (const object of [glows, stars]) {
    object.frustumCulled = false;
    object.visible = false;
    object.layers.set(STROKE_LAYER); // the sun need not see them
    scene.add(object);
  }

  return {
    /** Puts the lamps where they stand and lets the fireflies out. */
    place(lamps: Glow[], ponds: Patch[], meadows: Patch[], squares: Patch[]) {
      const random = new RNG(hashStr("fireflies"));
      const at = lamps.flat();
      const seeds: number[] = lamps.map(() => -1);
      const firefly = (x: number, z: number) => {
        at.push(x, 0.5 + random.f() * 1.3, z, 0.45);
        seeds.push(random.f());
      };
      for (const [x, z, r] of squares)
        for (let i = 0; i < BY_THE_SQUARE; i++) {
          const a = random.f() * Math.PI * 2,
            d = r * (0.75 + random.f() * 0.5);
          firefly(x + Math.cos(a) * d, z + Math.sin(a) * d);
        }
      for (let i = 0; i < FIREFLIES; i++) {
        // half of them by the water, where there is any
        const patches =
          (i % 2 === 0 && ponds.length) || !meadows.length ? ponds : meadows;
        const patch = patches[Math.floor(random.f() * patches.length)];
        if (!patch) break;
        const [x, z, r] = patch;
        firefly(
          x + (random.f() - 0.5) * r * 1.6,
          z + (random.f() - 0.5) * r * 1.6,
        );
      }
      const geometry = new THREE.InstancedBufferGeometry();
      geometry.setAttribute(
        "corner",
        new THREE.Float32BufferAttribute([-1, -1, 1, -1, 1, 1, -1, 1], 2),
      );
      geometry.setIndex([0, 1, 2, 0, 2, 3]);
      geometry.setAttribute(
        "iAt",
        new THREE.InstancedBufferAttribute(new Float32Array(at), 4),
      );
      geometry.setAttribute(
        "iSeed",
        new THREE.InstancedBufferAttribute(new Float32Array(seeds), 1),
      );
      geometry.instanceCount = seeds.length;
      glows.geometry.dispose();
      glows.geometry = geometry;
    },
    show(mood: Mood) {
      uniforms.uGlow.value = mood.glow;
      uniforms.uNight.value = mood.night;
      glows.visible = mood.glow > 0.01;
      stars.visible = mood.night > 0.01;
    },
    /** Fireflies stay where they are when motion is off. */
    drift(time: number, calm: boolean) {
      uniforms.uDrift.value = calm ? 0 : time;
    },
    dispose() {
      for (const object of [glows, stars]) {
        object.removeFromParent();
        object.geometry.dispose();
        (object.material as THREE.Material).dispose();
      }
    },
  };
}
