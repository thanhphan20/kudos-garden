import * as THREE from "three";
import { GLSL_BRUSH, STROKE_LAYER, SUN } from "./look";
import { MOODS, type Vec3 } from "./moods";
import { cliffDepth } from "./river-island";
import { hashStr, RNG } from "./rng";
import { GLSL_COMMON, GLSL_TOOTH, U, VIEW_F, VIEW_R, VIEW_U } from "./shared";
import {
  BANK_DRIFT,
  CLOUD_LAYOUT,
  cloudWrap,
  lowerClouds,
  type LowerCloud,
  type SkyIsland,
  SHOOT_DURATION,
  shootingStarSchedule,
  skyPose,
} from "./sky-motion";
import {
  cloudShape,
  meteorShape,
  moonShape,
  rayShape,
  starShape,
  sunShape,
} from "./sky-shapes";
import { TOOLS } from "./strokes";

const PAPER = /* glsl */ `
uniform sampler2D uTooth;
uniform vec3 uSky;
uniform float uDpr;
varying vec2 vUv;
vec3 gradient(vec3 bottom, vec3 middle, vec3 top) {
  return mix(mix(bottom, middle, smoothstep(0.0, 0.56, vUv.y)),
             top, smoothstep(0.48, 1.0, vUv.y));
}
void main() {
  float tooth = texture2D(uTooth, gl_FragCoord.xy / (512.0 * uDpr)).r - 0.5;
  vec3 day = gradient(vec3(1.0), vec3(0.94, 0.97, 0.99), vec3(0.74, 0.85, 0.95));
  vec3 morning = gradient(vec3(0.99, 0.86, 0.71), vec3(0.98, 0.79, 0.79), vec3(0.73, 0.85, 0.96));
  vec3 dusk = gradient(vec3(0.98, 0.69, 0.40), vec3(0.87, 0.48, 0.48), vec3(0.44, 0.39, 0.63));
  vec3 night = gradient(vec3(0.23, 0.26, 0.46), vec3(0.14, 0.17, 0.34), vec3(0.066, 0.088, 0.20));
  float dayWeight = 1.0 - uSky.x - uSky.y - uSky.z;
  vec3 paper = day * dayWeight + morning * uSky.x + dusk * uSky.y + night * uSky.z;
  paper += tooth * (0.045 * dayWeight + 0.10 * uSky.x + 0.13 * uSky.y + 0.09 * uSky.z);
  gl_FragColor = vec4(paper, 1.0);
}`;

const PAINT_VERT = /* glsl */ `
uniform vec3 uSky;
uniform float uElapsed, uOpacity;
attribute vec3 aRound;
attribute float aPaint, aTrail;
#ifdef STAR
attribute vec2 aStyle;
#endif
#ifdef CLOUD
varying float vFeather;
#endif
varying vec3 vNormal, vRound, vWorld;
varying float vPaint, vOpacity, vY;
void main() {
  vec3 p = position;
  vOpacity = uOpacity * aTrail;
#ifdef CLOUD
  vOpacity *= instanceColor.r;
  vFeather = instanceColor.g;
#endif
#ifdef STAR
  float phase = aStyle.y;
  float pulse = sin(uElapsed * (1.05 + phase * 0.20) + phase);
  p *= 0.9 + 0.13 * pulse;
  vOpacity *= aStyle.x * (uSky.z * (0.72 + 0.23 * pulse) + uSky.y * step(5.35, phase) * 0.38);
#endif
  mat4 world = modelMatrix;
#ifdef USE_INSTANCING
  world *= instanceMatrix;
#endif
  vWorld = (world * vec4(p, 1.0)).xyz;
  mat3 rotation = mat3(viewMatrix * world);
#ifdef CLOUD
  // Correct the normals on puffs stretched into wide, flat banks.
  vec3 scaleSquared = vec3(dot(rotation[0], rotation[0]), dot(rotation[1], rotation[1]), dot(rotation[2], rotation[2]));
  vNormal = normalize(rotation * (normal / scaleSquared));
  vRound = normalize(rotation * (aRound / scaleSquared));
#else
  vNormal = normalize(rotation * normal);
  vRound = normalize(rotation * aRound);
#endif
  vPaint = aPaint;
  vY = p.y;
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
}`;

const PAINT_FRAG =
  /* glsl */ `
` +
  GLSL_COMMON +
  GLSL_TOOTH +
  GLSL_BRUSH +
  /* glsl */ `
uniform vec3 uColor, uSky;
uniform float uRim, uHaze, uChalkRag;
varying vec3 vNormal, vRound, vWorld;
varying float vPaint, vOpacity, vY;
#ifdef CLOUD
varying float vFeather;
#endif
void main() {
  if (vOpacity < 0.005) discard;
  vec2 picture = pictureOf(vWorld);
  float tooth = toothAt(picture);
  vec3 n = normalize(vNormal);
  float shade = 0.77 + 0.23 * max(0.0, dot(n, vec3(-0.43, 0.76, 0.49)));
  vec3 pigment = uColor * vPaint * shade;
#ifndef STAR
  vec2 bristle = brush(picture, vec2(0.6, 0.8), uUpp * uDpr * 14.0, 4.0);
  pigment *= 1.0 + bristle.x * 0.8;
#endif
#ifdef CLOUD
  float underside = smoothstep(-0.65, 0.30, n.y);
  vec3 lower = mix(vec3(0.71, 0.76, 0.90), vec3(0.56, 0.49, 0.74), uSky.y + uSky.z * 0.35);
  pigment *= mix(lower, vec3(1.08, 1.04, 1.03), underside);
#endif
  vec3 roundNormal = normalize(vRound);
  float rim = 1.0 - smoothstep(0.04, 0.31, roundNormal.z + (tooth - 0.5) * uChalkRag);
  float edgeLight = smoothstep(-0.76, 0.92, roundNormal.y);
  vec3 chalk = mix(vec3(0.98, 0.95, 0.94), vec3(0.64, 0.77, 1.0), uSky.z);
  pigment = mix(pigment, chalk, rim * (0.24 + 0.76 * edgeLight) * uRim);
  float coverage = vOpacity;
#ifdef CLOUD
  if (vFeather > 0.0) {
    float edge = roundNormal.z + (tooth - 0.5) * 0.15;
    coverage *= smoothstep(0.0, 0.31 + vFeather * 0.58, edge);
    pigment = mix(pigment, uColor, vFeather * 0.68);
  }
#endif
  float haze = (1.0 - smoothstep(-0.9, 0.24, vY)) * uHaze;
  pigment = mix(pigment, vec3(1.0, 0.63, 0.48), haze * 0.58);
  gl_FragColor = vec4(pigment * (0.88 + 0.23 * tooth), coverage * (1.0 - haze * 0.85));
}`;

const HALO_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity, uHaze;
varying vec2 vUv;
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float light = pow(max(0.0, 1.0 - dot(p, p)), 3.4);
  float haze = pow(max(0.0, 1.0 - abs(p.x)), 1.5) * exp(-pow((p.y + 0.18) * 7.0, 2.0));
  gl_FragColor = vec4(uColor, uOpacity * (light + uHaze * haze * 0.72));
}`;

const BODY_UV = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

type SkyView = {
  camera: THREE.OrthographicCamera;
  target: THREE.Vector3;
  w: number;
  h: number;
  ppm: number;
};

const STARS = 154;
const TAU = Math.PI * 2;
const paintColor = (r: number, g: number, b: number) => ({
  value: new THREE.Vector3(r, g, b),
});

export function createSky(gardenScene: THREE.Scene) {
  const scene = new THREE.Scene();
  const elapsed = { value: 0 };
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const track = shootingStarSchedule("garden meteors");
  const anchor = new THREE.Vector3();
  const world = new THREE.Vector3();
  const offset = new THREE.Vector3();
  const temp = new THREE.Object3D();
  const starBasis = new THREE.Quaternion();
  const viewAxis = new THREE.Vector3(0, 0, 1);
  const tint = new THREE.Vector3();
  const cloudCenter = new THREE.Vector3();
  const light = new THREE.Vector3();
  const cloudColor = paintColor(1, 1, 1);
  let referencePpm = 9;
  let windDistance = 0;
  let starView = "";

  function add<M extends THREE.Mesh>(mesh: M, order: number) {
    mesh.renderOrder = order;
    mesh.raycast = () => {};
    mesh.frustumCulled = false;
    geometries.add(mesh.geometry);
    materials.add(mesh.material as THREE.Material);
    scene.add(mesh);
    return mesh;
  }

  const quad = new THREE.PlaneGeometry(2, 2);
  add(
    new THREE.Mesh(
      quad,
      new THREE.ShaderMaterial({
        uniforms: U,
        vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0.999, 1.0); }
    `,
        fragmentShader: PAPER,
        depthTest: false,
        depthWrite: false,
      }),
    ),
    0,
  );

  function paint(
    color: ReturnType<typeof paintColor>,
    rim: number,
    defines = {},
  ) {
    return new THREE.ShaderMaterial({
      vertexShader: PAINT_VERT,
      fragmentShader: PAINT_FRAG,
      defines,
      uniforms: {
        ...U,
        uElapsed: elapsed,
        uColor: color,
        uRim: { value: rim },
        uChalkRag: { value: TOOLS.chalk.uRag },
        uOpacity: { value: 1 },
        uHaze: { value: 0 },
      },
      transparent: true,
    });
  }

  function halo(color: ReturnType<typeof paintColor>) {
    return add(
      new THREE.Mesh(
        quad,
        new THREE.ShaderMaterial({
          uniforms: {
            uColor: color,
            uOpacity: { value: 0 },
            uHaze: { value: 0 },
          },
          vertexShader: BODY_UV,
          fragmentShader: HALO_FRAG,
          blending: THREE.AdditiveBlending,
          transparent: true,
          depthWrite: false,
        }),
      ),
      2,
    );
  }

  const sunHalo = halo(paintColor(1, 0.52, 0.17));
  const moonHalo = halo(paintColor(0.46, 0.63, 1));
  const sunPaint = paint(paintColor(1, 0.85, 0.43), 0.66);
  const sun = add(new THREE.Mesh(sunShape(), sunPaint), 3);
  const rays = add(new THREE.Mesh(rayShape(), sunPaint), 3);
  const moon = add(
    new THREE.Mesh(moonShape(), paint(paintColor(0.92, 0.92, 0.82), 0.45)),
    3,
  );
  const meteor = add(
    new THREE.Mesh(meteorShape(), paint(paintColor(0.79, 0.89, 1), 0.08)),
    4,
  );
  const cloudGeometry = cloudShape();
  const cloudPaint = paint(cloudColor, 0.82, { CLOUD: 1 });
  const lowerPaint = cloudPaint.clone();
  lowerPaint.uniforms = cloudPaint.uniforms;
  lowerPaint.depthWrite = false;
  materials.add(lowerPaint);

  // instanceColor carries (opacity, softness, unused). It belongs to the mesh,
  // not the geometry, so both cloud batches can share one geometry.
  function cloudBatch(count: number, material: THREE.ShaderMaterial) {
    const mesh = new THREE.InstancedMesh(cloudGeometry, material, count);
    mesh.instanceColor = new THREE.InstancedBufferAttribute(
      new Float32Array(count * 3),
      3,
    );
    mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.raycast = () => {};
    return mesh;
  }
  const clouds = add(cloudBatch(CLOUD_LAYOUT.length, cloudPaint), 5);
  let lower: ReturnType<typeof cloudBatch> | null = null;
  let banks: LowerCloud[] = [];

  const stars = add(
    new THREE.InstancedMesh(
      starShape(),
      paint(paintColor(0.82, 0.89, 1), 0, { STAR: 1 }),
      STARS,
    ),
    1,
  );
  const starStyle = new THREE.InstancedBufferAttribute(
    new Float32Array(STARS * 2),
    2,
  );
  stars.geometry.setAttribute("aStyle", starStyle);
  const rng = new RNG(hashStr("garden star dome"));
  const constellation = Array.from({ length: STARS }, (_, i) => {
    starStyle.setXY(i, rng.range(0.46, 1), rng.range(0, TAU));
    const x = rng.range(-1.11, 1.11),
      y = rng.range(-0.06, 1.12);
    const depth = 207 - 30 * (x * x + y * y) + rng.range(-22, 22);
    return {
      x,
      y,
      depth,
      twist: rng.range(-0.55, 0.55),
      radius: 0.002 + rng.f() ** 3 * 0.0053,
    };
  });

  // The fixed-angle orthographic camera has no depth parallax. Ease the sky
  // layers' pan by different amounts to keep the most distant shapes on screen.
  function position(
    view: SkyView,
    x: number,
    y: number,
    depth: number,
    parallax: number,
    out: THREE.Vector3,
  ) {
    return out
      .copy(view.target)
      .addScaledVector(offset, parallax)
      .addScaledVector(VIEW_R, ((x * view.w) / view.ppm) * 0.5)
      .addScaledVector(VIEW_U, ((y * view.h) / view.ppm) * 0.5)
      .addScaledVector(VIEW_F, depth);
  }

  function body(
    view: SkyView,
    mesh: typeof sun,
    glow: typeof sunHalo,
    pose: ReturnType<typeof skyPose>["sun"],
    depth: number,
    tilt: number,
    bob: number,
    strength: number,
    haze: number,
  ) {
    mesh.visible = glow.visible = pose.opacity > 0.004;
    if (!mesh.visible) return;
    const diameter = pose.size * Math.min(view.h, view.w * 1.35);
    const xLimit = 1 - (diameter / view.w) * (mesh === sun ? 1.65 : 1);
    const x = THREE.MathUtils.clamp(pose.x, -xLimit, xLimit);
    position(view, x, pose.y + bob, depth, 0.18, mesh.position);
    mesh.quaternion.copy(view.camera.quaternion);
    mesh.rotateY(tilt);
    const size = (diameter * 0.5) / view.ppm;
    mesh.scale.setScalar(size);
    mesh.material.uniforms.uOpacity.value = pose.opacity;
    mesh.material.uniforms.uHaze.value = haze;
    glow.position.copy(mesh.position).addScaledVector(VIEW_F, size * 1.2);
    glow.quaternion.copy(view.camera.quaternion);
    glow.scale.set(size * (2.8 + haze * 1.2), size * 2.8, 1);
    glow.material.uniforms.uOpacity.value = pose.opacity * strength;
    glow.material.uniforms.uHaze.value = haze;
  }

  return {
    scene,
    place(islands: SkyIsland[]) {
      banks = islands.flatMap((island) =>
        lowerClouds(island, cliffDepth(island.half)),
      );
      if (lower && lower.count === banks.length) return;
      lower?.removeFromParent();
      lower?.dispose();
      lower = null;
      if (banks.length) {
        lower = cloudBatch(banks.length, lowerPaint);
        // Draw over the fall and cliff hatching with terrain depth still
        // active. The shadow camera skips the stroke layer.
        lower.layers.set(STROKE_LAYER);
        lower.renderOrder = 32;
        for (const [i, bank] of banks.entries()) {
          lower.instanceColor!.setXYZ(i, bank.opacity, bank.feather, 0);
        }
        gardenScene.add(lower);
      }
    },
    frame(center: { x: number; z: number }, ppm: number) {
      anchor.set(center.x, 0, center.z);
      referencePpm = ppm;
    },
    update(view: SkyView, dt: number, wind: number, calm: boolean) {
      if (!calm) {
        elapsed.value += dt;
        windDistance += dt * wind * 0.017;
      }
      const t = elapsed.value;
      const weights = U.uSky.value.toArray() as Vec3;
      const [dawn, dusk, night] = weights;
      const day = 1 - dawn - dusk - night;
      offset.subVectors(anchor, view.target);
      // Keep distant subjects in frame even when inspecting an individual plot.
      const panLimit = (Math.min(view.w, view.h) * 0.55) / view.ppm;
      offset.clampLength(0, panLimit);

      const pose = skyPose(weights);
      sunPaint.uniforms.uColor.value.set(
        1,
        0.85 - dusk * 0.28,
        0.43 - dusk * 0.19,
      );
      body(
        view,
        sun,
        sunHalo,
        pose.sun,
        105,
        0.06 * t,
        0.044 * dawn * Math.sin(t * 0.13),
        0.29,
        dusk * 0.83,
      );
      rays.visible = sun.visible;
      if (rays.visible) {
        rays.position.copy(sun.position);
        rays.quaternion.copy(view.camera.quaternion);
        rays.rotateZ(0.09 * t);
        rays.scale
          .copy(sun.scale)
          .multiplyScalar(1 + 0.055 * Math.sin(t * 1.4));
      }
      body(
        view,
        moon,
        moonHalo,
        pose.moon,
        122,
        0.22 * Math.sin(t * 0.18),
        0.027 * Math.sin(t * 0.66),
        0.32,
        0,
      );

      stars.visible = night + dusk > 0.004;
      if (stars.visible) {
        const key = [
          view.target.x,
          view.target.z,
          view.w,
          view.h,
          view.ppm,
          anchor.x,
          anchor.z,
        ].join();
        if (key !== starView) {
          starView = key;
          for (let i = 0; i < constellation.length; i++) {
            const { x, y, depth, twist, radius } = constellation[i];
            position(
              view,
              x,
              y,
              depth,
              0.08 + (212 - depth) * 0.003,
              temp.position,
            );
            starBasis.setFromAxisAngle(viewAxis, twist);
            temp.quaternion.copy(view.camera.quaternion).multiply(starBasis);
            temp.scale.setScalar((radius * view.h) / view.ppm);
            temp.updateMatrix();
            stars.setMatrixAt(i, temp.matrix);
          }
          stars.instanceMatrix.needsUpdate = true;
        }
      }

      const shot = track(t);
      meteor.visible = !!shot && night > 0.15 && !calm;
      if (meteor.visible && shot) {
        const progress = (t - shot.start) / SHOOT_DURATION;
        position(
          view,
          shot.x + progress * 0.44,
          shot.y - progress * 0.32,
          144,
          0.12,
          meteor.position,
        );
        meteor.quaternion.copy(view.camera.quaternion);
        meteor.rotateZ(Math.atan2(-0.32 * view.h, 0.44 * view.w));
        meteor.scale.setScalar((0.0045 * view.h) / view.ppm);
        meteor.material.uniforms.uOpacity.value =
          Math.sin(progress * Math.PI) * night;
      }

      tint
        .set(0.99, 0.99, 1)
        .multiplyScalar(day)
        .addScaledVector(world.set(1, 0.79, 0.72), dawn)
        .addScaledVector(world.set(0.99, 0.59, 0.48), dusk)
        .addScaledVector(world.set(0.37, 0.44, 0.59), night);
      cloudColor.value.copy(tint);
      light
        .set(...MOODS.day.sun)
        .multiplyScalar(day)
        .addScaledVector(world.set(...MOODS.morning.sun), dawn)
        .addScaledVector(world.set(...MOODS.dusk.sun), dusk)
        .addScaledVector(world.set(...MOODS.night.sun), night);
      const halfW = (view.w * 0.5) / referencePpm;
      const halfH = (view.h * 0.5) / referencePpm;
      for (let i = 0; i < CLOUD_LAYOUT.length; i++) {
        const [start, row, height, span] = CLOUD_LAYOUT[i];
        const { x, opacity } = cloudWrap(
          start + windDistance * (0.8 + i * 0.075),
        );
        // Solve for depth at the chosen altitude. This keeps the visual cloud
        // and the center of its projected ground shadow in the same world.
        cloudCenter
          .copy(anchor)
          .addScaledVector(VIEW_R, x * halfW)
          .addScaledVector(
            VIEW_U,
            (row + 0.017 * Math.sin(t * 0.35 + i)) * halfH,
          );
        cloudCenter.addScaledVector(
          VIEW_F,
          (height - cloudCenter.y) / VIEW_F.y,
        );
        temp.position.copy(cloudCenter);
        temp.quaternion.copy(view.camera.quaternion);
        temp.rotateY(i * 0.97 + 0.08 * Math.sin(t * 0.18 + i));
        const size = Math.min(halfH, halfW * 1.4) * 0.123 * span;
        temp.scale.setScalar(size);
        temp.updateMatrix();
        clouds.setMatrixAt(i, temp.matrix);
        clouds.instanceColor!.setXYZ(i, opacity, 0, 0);

        const fall = height / light.y;
        SUN.uCloudShadows.value[i].set(
          cloudCenter.x - light.x * fall,
          cloudCenter.z - light.z * fall,
          1 / Math.max(5, size * 2.8),
          opacity * (0.15 - dusk * 0.045 - night * 0.1),
        );
      }
      clouds.instanceMatrix.needsUpdate = true;
      clouds.instanceColor!.needsUpdate = true;
      if (lower) {
        // Bounded drift keeps the wisps in reach of the fall.
        for (const [i, bank] of banks.entries()) {
          const drift =
            windDistance * (bank.feather > 0.8 ? 4.2 : 2.4) + i * 0.83;
          temp.position
            .copy(bank.center)
            .addScaledVector(
              VIEW_R,
              Math.sin(drift) * bank.scale.x * BANK_DRIFT.x,
            )
            .addScaledVector(
              VIEW_U,
              Math.sin(drift * 1.43) * bank.scale.y * BANK_DRIFT.y,
            );
          temp.quaternion.copy(view.camera.quaternion);
          temp.rotateZ(Math.sin(drift * 0.66) * BANK_DRIFT.roll);
          temp.scale.copy(bank.scale);
          temp.updateMatrix();
          lower.setMatrixAt(i, temp.matrix);
        }
        lower.instanceMatrix.needsUpdate = true;
      }
    },
    dispose() {
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => material.dispose());
      clouds.dispose();
      stars.dispose();
      lower?.removeFromParent();
      lower?.dispose();
      scene.clear();
      for (const shadow of SUN.uCloudShadows.value) shadow.set(0, 0, 0, 0);
    },
  };
}
