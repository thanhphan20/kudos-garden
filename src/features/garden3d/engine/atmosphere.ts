import * as THREE from "three";
import { RNG } from "./rng";
import { VIEW_R, VIEW_U } from "./shared";

type AtmosphereTheme = "snow" | "fairy" | "zen" | "lighthouse";

type Particle = {
  x: number;
  y: number;
  z: number;
  size: number;
  phase: number;
  speed: number;
};

const SETTINGS: Record<AtmosphereTheme, { count: number; colour: number; opacity: number; size: [number, number]; height: [number, number] }> = {
  snow: { count: 84, colour: 0xf4faff, opacity: 0.72, size: [0.27, 0.62], height: [1.2, 10] },
  fairy: { count: 32, colour: 0xffe685, opacity: 0.82, size: [0.38, 0.75], height: [1.2, 7] },
  zen: { count: 48, colour: 0xffb6c8, opacity: 0.68, size: [0.35, 0.8], height: [1.5, 8] },
  lighthouse: { count: 24, colour: 0xe8f5f5, opacity: 0.27, size: [3.8, 7.5], height: [0.4, 3.8] },
};

function isAtmosphereTheme(theme: string): theme is AtmosphereTheme {
  return Object.hasOwn(SETTINGS, theme);
}

/** Stable local coordinates: the island's position and sync order do not affect the weather. */
export function planAtmosphere(tid: string, half: number, theme: string): Particle[] {
  if (!isAtmosphereTheme(theme)) return [];
  const setting = SETTINGS[theme];
  const rng = new RNG(`atmosphere:${theme}:${tid}`);
  const particles: Particle[] = [];
  for (let i = 0; i < setting.count; i++) {
    const angle = rng.range(0, Math.PI * 2);
    const radius = Math.sqrt(rng.f()) * half * 0.88;
    particles.push({
      x: Math.cos(angle) * radius,
      z: Math.sin(angle) * radius,
      y: rng.range(...setting.height),
      size: rng.range(...setting.size),
      phase: rng.range(0, Math.PI * 2),
      speed: rng.range(0.55, 1.35),
    });
  }
  return particles;
}

function softDiscTexture() {
  const n = 32;
  const pixels = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const r = Math.hypot((x + 0.5 - n / 2) / (n / 2), (y + 0.5 - n / 2) / (n / 2));
    const alpha = Math.round(255 * Math.pow(Math.max(0, 1 - r * r), 2));
    const at = (y * n + x) * 4;
    pixels[at] = 255; pixels[at + 1] = 255; pixels[at + 2] = 255; pixels[at + 3] = alpha;
  }
  const texture = new THREE.DataTexture(pixels, n, n, THREE.RGBAFormat);
  texture.needsUpdate = true;
  return texture;
}

export function buildAtmosphere(tid: string, half: number, theme: string) {
  if (!isAtmosphereTheme(theme)) return null;
  const particles = planAtmosphere(tid, half, theme);
  const setting = SETTINGS[theme];
  const geometry = new THREE.PlaneGeometry(1, 1);
  const texture = softDiscTexture();
  const material = new THREE.MeshBasicMaterial({
    color: setting.colour, map: texture, transparent: true, opacity: setting.opacity,
    depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
  });
  const mesh = new THREE.InstancedMesh(geometry, material, particles.length);
  mesh.name = `atmosphere:${theme}:${tid}`;
  mesh.frustumCulled = false; // The parent island group is culled with its own visible bounds.
  const group = new THREE.Group();
  group.add(mesh);
  const pose = new THREE.Object3D();
  const facing = new THREE.Matrix4().makeBasis(VIEW_R, VIEW_U, new THREE.Vector3().crossVectors(VIEW_R, VIEW_U));
  pose.quaternion.setFromRotationMatrix(facing);
  let time = 0;
  const wrap = (value: number, period: number) => ((value % period) + period) % period;

  function draw() {
    particles.forEach((p, i) => {
      const wave = time * p.speed + p.phase;
      let x = p.x; let y = p.y; let z = p.z;
      if (theme === "snow") {
        x += Math.sin(wave * 0.7) * 0.55;
        y = 0.8 + wrap(p.y - time * p.speed * 0.75, 9.5);
      } else if (theme === "fairy") {
        x += Math.sin(wave) * 0.7;
        z += Math.cos(wave * 0.8) * 0.5;
        y += Math.sin(wave * 1.3) * 0.55;
      } else if (theme === "zen") {
        x += Math.sin(wave * 0.7) * 0.45 + wrap(time * 0.22, 2);
        z += Math.cos(wave * 0.9) * 0.45;
        y = 0.9 + wrap(p.y - time * p.speed * 0.35, 8);
      } else {
        x += Math.sin(wave * 0.3) * 1.6;
        y += Math.sin(wave * 0.4) * 0.18;
      }
      pose.position.set(x, y, z);
      const stretch = theme === "zen" ? 0.6 : theme === "lighthouse" ? 0.45 : 1;
      pose.scale.set(p.size, p.size * stretch, 1);
      pose.updateMatrix();
      mesh.setMatrixAt(i, pose.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }
  draw();
  return {
    group,
    mesh,
    update(dt: number, calm: boolean) {
      if (calm || !group.visible || dt <= 0) return;
      time += dt;
      draw();
    },
    dispose() {
      group.removeFromParent();
      mesh.dispose();
      geometry.dispose();
      material.dispose();
      texture.dispose();
    },
  };
}
