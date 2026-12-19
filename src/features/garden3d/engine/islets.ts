/* eslint-disable */
// @ts-nocheck
// Small empty floating islets round some islands (see islets-plan.ts), topped with a little of the parent theme.
import * as THREE from "three";
import { ball, cone, cyl, merge } from "./kit";
import { GOUACHE_FRAG, GOUACHE_VERT, STROKE_LAYER, gouacheUniforms } from "./look";
import { rgb } from "./palette";
import { RNG } from "./rng";
import { Sheet } from "./sheet";
import { boulder, mushroom, tree } from "./scenery";
import { THEMES } from "../themes";
import { planIslets, type Islet } from "./islets-plan";

// what each theme puts on a islet: [kind, size] picks, chosen by seed
const DECOR = {
  farm: ['fruit', 'hay', 'round'], orchard: ['fruit', 'blossom', 'hay'], fairy: ['mushroom', 'mushroom', 'birch'],
  lake: ['birch', 'rock', 'round'], meadow: ['round', 'birch', 'rock'], camp: ['pine', 'rock', 'round'],
  zen: ['blossom', 'rock', 'rock'], tropical: ['round', 'rock', 'poplar'], lighthouse: ['rock', 'rock', 'pine'],
  greenhouse: ['blossom', 'round', 'mushroom'], snow: ['pine', 'snowman', 'rock'], oasis: ['cactus', 'rock', 'poplar'],
};

// the shared builders only know x and z, so lift their output onto the islet
function lifted(S, dx, dy, dz) {
  return {
    addStatic: (g, style, o) => S.addStatic(g.translate(dx, dy, dz), style, o),
    stroke: (tool, pts, o) => S.stroke(tool, pts.map((v, i) => v + [dx, dy, dz][i % 3]), o),
  };
}

function decorate(S, kind, s, rng) {
  if (kind === 'mushroom') { for (let i = 0; i < 3; i++) mushroom(S, (i - 1) * 0.5, (i % 2) * 0.4 - 0.2, 2.6 - i * 0.5, i % 2 ? 'red' : 'sky'); }
  else if (kind === 'rock') { boulder(S, 0, 0, 0.5 * s, rng); boulder(S, 0.7 * s, 0.3, 0.28 * s, rng); }
  else if (kind === 'hay') S.addStatic(cyl(0.6 * s, 0.7 * s, { rx: Math.PI / 2 }, 12), 'oat');
  else if (kind === 'cactus') S.addStatic(merge([cyl(0.2 * s, 1.3 * s, {}, 8), cyl(0.12 * s, 0.5 * s, { x: 0.3 * s, y: 0.6 * s }, 8)]), 'moss');
  else if (kind === 'snowman') S.addStatic(merge([ball(0.45 * s, { y: 0.4 * s }, 10, 8), ball(0.3 * s, { y: 1.0 * s }, 10, 8), cone(0.05 * s, 0.2 * s, { y: 1.0 * s, rx: Math.PI / 2, z: 0.3 * s }, 5)]), 'card');
  else tree(S, kind, 0, 0, 0.55 * s, rng);
}

export function buildIslets(tid, half, theme, blocked, overridePlan: Islet[] | null = null) {
  const plan = overridePlan ?? planIslets(tid, half, blocked);
  if (!plan.length) return null;
  const rng = new RNG('islets-decor:' + tid);
  const turf = rgb(THEMES[theme]?.ground || '#94af6c'), earth = rgb('#98736c');
  const parts = [new THREE.CylinderGeometry(1.17, 0.13, 1.9, 7, 2).toNonIndexed().translate(0, -0.96, 0), new THREE.CylinderGeometry(1.15, 1.19, 0.16, 7).toNonIndexed().translate(0, 0.03, 0)];
  const geometry = merge(parts);
  const colors = new Float32Array(geometry.attributes.position.count * 3);
  let off = 0;
  parts.forEach((p, i) => { for (let k = 0; k < p.attributes.position.count; k++, off += 3) colors.set(i ? turf : earth, off); p.dispose(); });
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const material = new THREE.ShaderMaterial({ uniforms: gouacheUniforms({}), vertexColors: true, vertexShader: GOUACHE_VERT, fragmentShader: GOUACHE_FRAG });
  const mesh = new THREE.InstancedMesh(geometry, material, plan.length);
  mesh.layers.set(STROKE_LAYER);
  const S = new Sheet('islets:' + tid, { capacity: 2048 });
  const pose = new THREE.Object3D(), picks = DECOR[theme] || DECOR.farm;
  plan.forEach((p, i) => {
    const s = p.w / 2.34;
    pose.position.set(p.x, p.y, p.z); pose.rotation.y = p.rot; pose.scale.set(s, s * p.sy, s * (0.8 + 0.4 * rng.f())); pose.updateMatrix();
    mesh.setMatrixAt(i, pose.matrix);
    decorate(lifted(S, p.x, p.y + 0.11 * s * p.sy, p.z), picks[p.pick % picks.length], p.w / 3, rng);
  });
  S.finish(); S.setReveal(1);
  mesh.computeBoundingSphere();
  const bob = new THREE.Group(), group = new THREE.Group();
  bob.add(mesh, S.group); group.add(bob);
  // one slow bob per island, phased by tid (ponytail: per-islet phase would need a sheet per islet)
  const phase = new RNG('bob' + tid).f() * 6.28;
  return {
    group, positions: plan.map(p => [p.x, p.y, p.z, p.w]),
    update(t, calm) { bob.position.y = calm ? 0 : 0.3 * Math.sin(t * 0.55 + phase); bob.updateMatrixWorld(true); },
    dispose() { S.dispose(); geometry.dispose(); material.dispose(); mesh.dispose(); group.removeFromParent(); },
  };
}

/** The free floating cluster shares the same instanced ground and decorative Sheet as attached islets. */
export function buildLostIslets(plan: Islet[], key: string) {
  return buildIslets('lost:' + key, 0, 'meadow', [], plan);
}
