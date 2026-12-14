// Gouache/riso look in two passes: `paint*` shades each mesh, `paper*` then
// wobbles every edge and lays paper grain over the whole frame (background too).
// Colours are raw sRGB end to end: no tone mapping, no colour-space conversion.

const noise = /* glsl */ `
float hash(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.11, 0.23, 0.37));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float noise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x),
        mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x),
        mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}
`;

export const paintVertex = /* glsl */ `
uniform float uTime;
uniform float uWind;    // 0 under prefers-reduced-motion
uniform float uSway;    // tip displacement in world units
uniform float uBaseY;
uniform float uHeight;
varying vec3 vNormalW;
varying vec3 vPos;

void main() {
  vec3 p = position;
  float h = clamp((p.y - uBaseY) / uHeight, 0.0, 1.0);
  float bend = h * h * uSway * uWind;
  p.x += (sin(uTime * 1.6 + position.x * 0.7) + 0.35 * sin(uTime * 3.7 + position.z)) * bend;
  p.z += cos(uTime * 1.1 + position.x * 0.5) * 0.6 * bend;
  vPos = position;
  vNormalW = mat3(modelMatrix) * normal;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`;

export const paintFragment = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uShade;
uniform float uHalftone;  // riso dot strength, 0 = none
uniform float uDotsOnly;  // 1 = draw only the dots (shadow printed on the paper)
uniform float uDpr;
varying vec3 vNormalW;
varying vec3 vPos;
${noise}
void main() {
  vec3 n = normalize(vNormalW);
  if (!gl_FrontFacing) n = -n;
  float light = dot(n, normalize(vec3(-0.5, 0.75, 0.45))) * 0.5 + 0.5;

  // Brush strokes: noise stretched sideways, breaking up the tone boundaries.
  float brush = 0.65 * noise(vPos * vec3(5.0, 14.0, 5.0)) + 0.35 * noise(vPos * 17.0);
  float tone = light + (brush - 0.5) * 0.42;

  vec3 col = mix(uShade, uColor, smoothstep(0.54, 0.57, tone));
  col = mix(col, mix(uColor, vec3(1.0, 0.97, 0.88), 0.28), smoothstep(0.9, 0.92, tone));
  col *= 0.9 + 0.2 * noise(vPos * 2.3);  // uneven pigment

  if (uHalftone > 0.0) {
    vec2 px = gl_FragCoord.xy / uDpr;
    vec2 cell = mat2(0.906, 0.423, -0.423, 0.906) * px / 4.6;
    float d = length(fract(cell) - 0.5);
    float radius = sqrt(clamp(1.02 - light + (brush - 0.5) * 0.3, 0.1, 0.8)) * 0.56;
    float dots = 1.0 - smoothstep(radius - 0.11, radius + 0.11, d);
    if (uDotsOnly > 0.5) {
      if (dots < 0.5) discard;
      col = uColor;
    } else {
      col *= mix(vec3(1.0), vec3(0.46, 0.55, 0.62), dots * uHalftone);
    }
  }
  gl_FragColor = vec4(col, 1.0);
}
`;

export const paperVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const paperFragment = /* glsl */ `
uniform sampler2D uScene;
uniform vec2 uSize;  // CSS pixels, so grain and wobble look the same at any dpr
varying vec2 vUv;
${noise}
float n2(vec2 p) { return noise(vec3(p, 0.5)); }

void main() {
  vec2 px = vUv * uSize;

  // Hand-wobbled edges (same idea as the reference's feTurbulence #hand filter).
  vec2 wob = (vec2(n2(px * 0.055), n2(px * 0.055 + 17.3)) - 0.5) * 5.0
           + (vec2(n2(px * 0.21), n2(px * 0.21 + 5.1)) - 0.5) * 2.2;
  vec2 uv = vUv + wob / uSize;
  vec3 c = texture2D(uScene, uv).rgb;

  // Pigment pools along the edge of each painted shape.
  vec2 e = 1.3 / uSize;
  float edge = length(texture2D(uScene, uv + vec2(e.x, 0.0)).rgb - texture2D(uScene, uv - vec2(e.x, 0.0)).rgb)
             + length(texture2D(uScene, uv + vec2(0.0, e.y)).rgb - texture2D(uScene, uv - vec2(0.0, e.y)).rgb);
  float onPaint = smoothstep(0.02, 0.2, 1.0 - min(c.r, min(c.g, c.b)));  // no grey halo on bare paper
  c *= 1.0 - 0.22 * smoothstep(0.2, 0.9, edge) * onPaint;

  // Paper tooth: faint on blank paper, stronger where there is paint.
  float grain = 0.55 * n2(px * 0.85) + 0.3 * n2(px * 0.3) + 0.15 * n2(px * vec2(0.05, 0.6));
  float paint = clamp((1.0 - dot(c, vec3(0.333))) * 1.6, 0.0, 1.0);
  c *= 1.0 - (grain - 0.4) * (0.05 + 0.2 * paint);
  c = mix(c, vec3(0.99, 0.98, 0.95), smoothstep(0.64, 0.84, grain) * paint * 0.3);  // dry brush

  gl_FragColor = vec4(c, 1.0);
}
`;
