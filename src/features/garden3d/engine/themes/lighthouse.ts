/* eslint-disable */
// @ts-nocheck
import * as THREE from "three";
import { windmillSpot } from "../../placement";
import { ball, boxC, cone, cyl, merge, prismGeo } from "../kit";
import { STROKE_LAYER } from "../look";
import { rgb } from "../palette";
import { RNG } from "../rng";
import { boulder } from "../scenery";
import { U } from "../shared";
import { Sheet } from "../sheet";

const FACE = Math.PI / 4;
const H = Math.SQRT1_2;
const TURN = Math.PI * 2;
const LAMP_Y = 5.62;

function drawTower(seed, x, z) {
  const tower = new Sheet(`lighthouse:${seed}`);
  const at = (forward, y, side = 0) => ({ x: x + (forward + side) * H, y, z: z + (forward - side) * H, ry: FACE });
  tower.addStatic(cyl(1.4, 0.3, { x, z }, 14, 1.31), 'stone');
  for (let band = 0; band < 5; band++) {
    const radius = 1.16 - band * 0.092;
    tower.addStatic(cyl(radius, 0.95, { x, y: 0.28 + band * 0.95, z }, 16, radius - 0.092), band % 2 ? 'red' : 'card');
  }

  tower.addStatic(boxC(0.59, 0.94, 0.13, at(1.09, 0.8)), 'bay');
  tower.addStatic(ball(0.295, { ...at(1.09, 1.27), sy: 0.75, sz: 0.26 }, 10, 6), 'bay');
  tower.addStatic(boxC(0.77, 0.13, 0.31, at(1.24, 0.33)), 'stone');
  tower.addStatic(boxC(0.25, 0.38, 0.06, at(0.94, 2.7, 0.27)), 'ink');
  tower.addStatic(boxC(0.28, 0.055, 0.11, at(0.95, 2.48, 0.27)), 'stone');
  tower.addStatic(boxC(0.2, 0.32, 0.06, at(0.79, 3.99, -0.22)), 'ink');
  tower.addStatic(boxC(0.24, 0.055, 0.11, at(0.8, 3.8, -0.22)), 'stone');

  tower.addStatic(cyl(0.73, 0.25, { x, y: 4.86, z }, 16, 1.0), 'stone');
  tower.addStatic(cyl(1.0, 0.14, { x, y: 5.09, z }, 16), 'brick');
  tower.addStatic(cyl(0.57, 0.73, { x, y: 5.23, z }, 12), 'mist');
  tower.addStatic(ball(0.28, { ...at(0.55, LAMP_Y), sz: 0.25 }, 12, 8), 'butter');

  const metal = [new THREE.TorusGeometry(0.93, 0.033, 5, 20).rotateX(Math.PI / 2).translate(x, 5.55, z)];
  for (let post = 0; post < 8; post++) {
    const angle = post * TURN / 8;
    const dx = Math.sin(angle), dz = Math.cos(angle);
    metal.push(cyl(0.032, 0.34, { x: x + 0.93 * dx, y: 5.23, z: z + 0.93 * dz }, 5));
    metal.push(cyl(0.031, 0.73, { x: x + 0.56 * dx, y: 5.23, z: z + 0.56 * dz }, 5));
  }
  tower.addStatic(merge(metal), 'graphite');
  tower.addStatic(cyl(0.71, 0.1, { x, y: 5.93, z }, 12), 'brick');
  tower.addStatic(cone(0.72, 0.68, { x, y: 6.02, z }, 12), 'red');
  tower.addStatic(ball(0.09, { x, y: 6.71, z }, 8, 6), 'graphite');

  const rng = new RNG(`lighthouse-rocks:${seed}`);
  const blocks = [[x, z, 1.48]];
  // Keep the tower and its boulders inside the existing three-metre mill clearing.
  for (const [side, forward, radius] of [[-1.8, 0.34, 0.73], [1.62, -0.52, 0.89], [1.65, 0.86, 0.52], [-0.82, 1.76, 0.46]]) {
    const rock = at(forward, 0, side);
    boulder(tower, rock.x, rock.z, radius, rng);
    blocks.push([rock.x, rock.z, radius]);
  }
  return { tower: tower.finish(), blocks };
}

function drawGull(seed, scale) {
  const gull = new Sheet(seed, { capacity: 512 });
  gull.addStatic(ball(0.19, { sx: 0.74, sy: 0.56, sz: 1.79 }, 10, 6), 'card');
  gull.addStatic(ball(0.113, { z: 0.235, y: 0.044 }, 8, 6), 'card');
  gull.addStatic(cone(0.045, 0.14, { y: 0.025, z: 0.31, rx: Math.PI / 2 }, 6), 'mustard');
  for (const side of [-1, 1]) {
    const wing = (outline) => prismGeo(outline.map(([x, z]) => [x * side, -z]), 0.035, { rx: -Math.PI / 2, rz: side * 0.14, y: 0.035 });
    gull.addStatic(wing([[0.07, 0.13], [0.46, 0.26], [0.76, 0.12], [0.68, -0.01], [0.35, -0.12], [0.09, -0.11]]), 'card');
    gull.addStatic(wing([[0.76, 0.12], [1.08, -0.12], [0.68, -0.01]]), 'graphite');
  }
  const pivot = new THREE.Group();
  pivot.name = 'Seagull';
  pivot.scale.setScalar(scale);
  pivot.add(gull.finish().group);
  return { gull, pivot };
}

function makeBeam(x, z) {
  const length = 11;
  const geometry = new THREE.PlaneGeometry(length, 3.6).rotateX(-Math.PI / 2).translate(0.56 + length / 2, 0, 0);
  const material = new THREE.ShaderMaterial({
    uniforms: { uNight: U.uNight, uTint: { value: new THREE.Vector3(...rgb('butter')) } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uNight;
      uniform vec3 uTint;
      void main() {
        float reach = vUv.x;
        float width = mix(0.065, 0.49, reach);
        float edge = abs(vUv.y - 0.5 + 0.009 * sin(reach * 24.0)) / width;
        float feather = 1.0 - smoothstep(0.16, 1.0, edge);
        float fade = 1.0 - smoothstep(0.1, 1.0, reach);
        gl_FragColor = vec4(uTint, 0.48 * uNight * feather * fade);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const beam = new THREE.Mesh(geometry, material);
  beam.name = 'Lighthouse beam';
  beam.layers.set(STROKE_LAYER);
  beam.position.set(x, LAMP_Y, z);
  beam.rotation.y = FACE;
  beam.visible = U.uNight.value > 0;
  return beam;
}

function buildLighthouseLandmark(seed: string, wild: number) {
  const { x, z } = windmillSpot(seed, wild);
  const { tower, blocks } = drawTower(seed, x, z);
  const beam = makeBeam(x, z);
  const group = new THREE.Group();
  group.add(tower.group, beam);
  const sheets = [tower];
  const rng = new RNG(`lighthouse-gulls:${seed}`);
  const start = rng.range(-0.3, 0.3);
  const flock = [0, 1, 2].map((i) => {
    const { gull, pivot } = drawGull(`lighthouse-gull:${seed}:${i}`, 0.6 + rng.f() * 0.15);
    sheets.push(gull);
    group.add(pivot);
    return { pivot, radius: 3.2 + i * 0.58, phase: start + i * 1.8, height: 4.3 + i * 0.45 };
  });
  let flight = 0;
  function poseGulls() {
    for (const { pivot, radius, phase, height } of flock) {
      const angle = flight + phase;
      pivot.position.set(x + Math.cos(angle) * radius, height + Math.sin(angle * 2) * 0.27, z + Math.sin(angle) * radius);
      pivot.rotation.set(0, -angle, -0.13 + Math.sin(angle * 3) * 0.1, 'YXZ');
    }
  }
  poseGulls();

  return {
    group, sheets, blocks,
    glows: [[x + 0.56 * H, LAMP_Y, z + 0.56 * H, 2.2, 1.15]],
    update(dt, _t, calm) {
      beam.visible = U.uNight.value > 0;
      if (calm) return;
      if (beam.visible) beam.rotation.y = (beam.rotation.y + dt * 0.65) % TURN;
      flight = (flight + dt * 0.43) % TURN;
      poseGulls();
    },
    dispose() {
      for (const sheet of sheets) sheet.dispose();
      beam.geometry.dispose();
      beam.material.dispose();
      group.removeFromParent();
    },
  };
}

export { buildLighthouseLandmark };
