/* eslint-disable */
// @ts-nocheck
// Small bits that drift through a band of air and loop round (snowflakes, warm motes): one instanced mesh.
import * as THREE from "three";
import { STROKE_LAYER } from "../look";
import { col } from "../palette";

/**
 * `bits` are { x, z, height, speed, phase, size, tilt? }. Each bit moves `rise` (+1 up, -1 down) through
 * `span` metres above `low`, swaying `sway` metres sideways at `rate`; `flat` squashes its height.
 */
export function buildDrift(name, color, bits, { low, span, rise, sway, rate, swayZ = 1, flat = 1 }) {
  const geometry = new THREE.IcosahedronGeometry(1);
  const material = new THREE.MeshBasicMaterial({ color: col(color), toneMapped: false });
  const mesh = new THREE.InstancedMesh(geometry, material, bits.length);
  mesh.name = name;
  mesh.layers.set(STROKE_LAYER);
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const o = new THREE.Object3D();
  let elapsed = 0;
  const place = () => {
    bits.forEach((b, i) => {
      const s = Math.sin(b.phase + elapsed * rate) * sway;
      o.position.set(b.x + s, low + THREE.MathUtils.euclideanModulo(b.height + rise * elapsed * b.speed, span), b.z - s * swayZ);
      o.rotation.z = b.tilt ?? 0;
      o.scale.set(b.size, b.size * flat, b.size);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  place();
  return { mesh, update(dt) { elapsed += dt; place(); }, dispose() { geometry.dispose(); material.dispose(); mesh.dispose(); } };
}
