import * as THREE from "three";
import { STROKE_LAYER } from "./look";
import { hashStr, RNG } from "./rng";
import { U } from "./shared";

const PAPER = /* glsl */ `
uniform sampler2D uTooth;
uniform vec3 uSky;
uniform float uAspect, uDpr;
varying vec2 vUv;

float disc(float radius, float distanceToCenter, float roughness) {
  return 1.0 - smoothstep(radius - 0.001, radius + 0.002, distanceToCenter + roughness);
}
vec3 gradient(vec3 bottom, vec3 middle, vec3 top) {
  return mix(mix(bottom, middle, smoothstep(0.0, 0.56, vUv.y)),
             top, smoothstep(0.48, 1.0, vUv.y));
}
void main() {
  float tooth = texture2D(uTooth, gl_FragCoord.xy / (512.0 * uDpr)).r - 0.5;
  float roughness = tooth * 0.0025;
  vec2 corner = vec2(mix(0.76, 0.875, step(1.1, uAspect)), 0.89);
  vec2 p = (vUv - corner) * vec2(uAspect, 1.0);
  float compact = clamp(uAspect + 0.32, 0.68, 1.0);

  vec3 morning = gradient(vec3(0.99, 0.86, 0.71), vec3(0.98, 0.79, 0.79), vec3(0.73, 0.85, 0.96));
  vec2 dawn = p + vec2(0.0, 0.036);
  float dawnDistance = length(dawn);
  float rays = pow(0.5 + 0.5 * cos(atan(dawn.y, dawn.x) * 13.0), 16.0);
  morning = mix(morning, vec3(1.0, 0.94, 0.72),
    rays * smoothstep(0.04, 0.057, dawnDistance) * (1.0 - smoothstep(0.065, 0.106, dawnDistance)) * (0.6 + tooth));
  morning = mix(morning, vec3(0.97, 0.69, 0.45), disc(0.047 * compact, dawnDistance, roughness));
  morning = mix(morning, vec3(1.0, 0.93, 0.67), disc(0.044 * compact, dawnDistance, roughness));

  vec3 dusk = gradient(vec3(0.98, 0.69, 0.40), vec3(0.87, 0.48, 0.48), vec3(0.44, 0.39, 0.63));
  vec2 sunset = p + vec2(0.0, 0.033);
  float sunsetDistance = length(sunset);
  float horizon = smoothstep(-0.016, 0.012, sunset.y + roughness);
  dusk = mix(dusk, vec3(0.99, 0.57, 0.31), 0.32 * (1.0 - smoothstep(0.035, 0.18, sunsetDistance)));
  dusk = mix(dusk, vec3(1.0, 0.73, 0.37), horizon * disc(0.071 * compact, sunsetDistance, roughness));
  dusk = mix(dusk, vec3(1.0, 0.55, 0.23), horizon * disc(0.068 * compact, sunsetDistance, roughness));
  float haze = exp(-abs(sunset.y + 0.015) * 63.0) * exp(-abs(sunset.x) * 5.0);
  dusk = mix(dusk, vec3(1.0, 0.72, 0.53), haze * (0.37 + tooth * 0.2));

  vec3 night = gradient(vec3(0.23, 0.26, 0.46), vec3(0.14, 0.17, 0.34), vec3(0.066, 0.088, 0.20));
  p /= compact;
  float moonDistance = length(p);
  float cut = length(p - vec2(0.023, 0.010));
  float crescent = disc(0.049, moonDistance, roughness) * (1.0 - disc(0.043, cut, roughness));
  float chalk = crescent - disc(0.046, moonDistance, roughness) * (1.0 - disc(0.046, cut, roughness));
  night += vec3(0.06, 0.08, 0.15) * exp(-moonDistance * moonDistance * 120.0);
  night = mix(night, mix(vec3(0.98, 0.91, 0.73), vec3(0.74, 0.76, 0.88), clamp(chalk, 0.0, 1.0)), crescent);

  vec3 paper = vec3(1.0) * (1.0 - uSky.x - uSky.y - uSky.z) + morning * uSky.x + dusk * uSky.y + night * uSky.z;
  paper += tooth * (0.10 * uSky.x + 0.13 * uSky.y + 0.09 * uSky.z);
  gl_FragColor = vec4(paper, 1.0);
}`;

const STAR_VERT = /* glsl */ `
uniform float uDpr, uDrift;
uniform vec3 uSky;
attribute float phase;
varying float vLight, vPhase;
void main() {
  gl_Position = vec4(position.xy, 0.999, 1.0);
  gl_PointSize = position.z * uDpr;
  float night = uSky.z * (0.58 + 0.26 * sin(uDrift * (0.9 + phase * 0.13) + phase));
  float dusk = uSky.y * step(5.7, phase) * smoothstep(-0.1, 0.9, position.y) * 0.23;
  vLight = (night + dusk) * min(1.0, position.z / 3.0);
  vPhase = phase;
}`;

const STAR_FRAG = /* glsl */ `
varying float vLight, vPhase;
void main() {
  vec2 p = (gl_PointCoord - 0.5) * 2.0;
  float chalk = fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233)) + vPhase) * 43758.5453);
  float distanceToCenter = length(p) + (chalk - 0.5) * 0.3;
  gl_FragColor = vec4(vec3(0.80, 0.86, 1.0) * vLight * (1.0 - smoothstep(0.1, 1.0, distanceToCenter)), 1.0);
}`;

export function createSky(scene: THREE.Scene, uniforms: {
  uSky: { value: THREE.Vector3 };
  uDrift: { value: number };
}) {
  const uAspect = { value: 1 };
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { ...U, ...uniforms, uAspect },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0.999, 1.0); }
    `,
    fragmentShader: PAPER,
    depthTest: false,
    depthWrite: false,
  }));
  const random = new RNG(hashStr("stars"));
  const dots: number[] = [], phases: number[] = [];
  for (let i = 0; i < 380; i++) {
    dots.push(random.f() * 2 - 1, random.f() * 2 - 1, 1.65 + random.f() ** 3 * 3.6);
    phases.push(random.f() * Math.PI * 2);
  }
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute("position", new THREE.Float32BufferAttribute(dots, 3));
  starGeometry.setAttribute("phase", new THREE.Float32BufferAttribute(phases, 1));
  const stars = new THREE.Points(starGeometry, new THREE.ShaderMaterial({
    vertexShader: STAR_VERT,
    fragmentShader: STAR_FRAG,
    uniforms: { ...U, ...uniforms },
    blending: THREE.AdditiveBlending,
    depthTest: false,
    depthWrite: false,
  }));
  paper.renderOrder = -100;
  stars.renderOrder = -99;
  for (const object of [paper, stars]) {
    object.frustumCulled = false;
    object.layers.set(STROKE_LAYER);
    scene.add(object);
  }

  return {
    resize(w: number, h: number) { uAspect.value = w / h; },
    show() {
      const { x, y, z } = uniforms.uSky.value;
      paper.visible = x + y + z > 0.001;
      stars.visible = y + z > 0.001;
    },
    dispose() {
      for (const object of [paper, stars]) {
        object.removeFromParent();
        object.geometry.dispose();
        object.material.dispose();
      }
    },
  };
}
