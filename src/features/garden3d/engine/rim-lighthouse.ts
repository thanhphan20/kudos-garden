import * as THREE from "three";
import { WATER_Y } from "../river";
import { rgb } from "./palette";
import type { RimDraw, RimTheme } from "./rim";
import { waterRingGround } from "./rim-water";
import { colored } from "./styles";

const slate = colored("#777d83", "#45474d", { plain: true, line: { width: 0.045, pressure: 0.66 } });
const darkSlate = colored("#62656b", "#45474d", { plain: true, line: { width: 0.04, pressure: 0.58 } });
const turf = colored("#89a17d", "#526c58", { plain: true, line: { width: 0.04, pressure: 0.58 } });
const foam = rgb("#ffffff");
const turn = Math.PI * 2;
const sides = 8;

type Point = [x: number, y: number, z: number];

function ledge(lower: Point[], upper: Point[], summit?: Point) {
  const positions: number[] = [];
  for (let i = 0; i < sides; i++) {
    const next = (i + 1) % sides;
    positions.push(...lower[i]!, ...upper[i]!, ...upper[next]!);
    positions.push(...lower[i]!, ...upper[next]!, ...lower[next]!);
    if (summit) positions.push(...summit, ...upper[next]!, ...upper[i]!);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}

const headland: RimDraw = (S, _Tr, { x, z, r, h, rot }, rng) => {
  const tangent = Math.atan2(z, x) + Math.PI / 2;
  const dx = Math.cos(tangent), dz = Math.sin(tangent);
  const outline = Array.from({ length: sides }, (_, i) => {
    const angle = i * turn / sides + rot;
    const width = r * rng.range(0.8, 1);
    return {
      along: Math.cos(angle) * width * 0.73,
      across: Math.sin(angle) * width * 0.48,
      rise: rng.range(-0.1, 0.08),
    };
  });
  // Wider at the foot, with a broken grey face below the sloping turf.
  const ring = (scale: number, level: number, relief: number): Point[] =>
    outline.map(({ along, across, rise }) => [
      x + scale * (along * dx - across * dz),
      level + rise * relief,
      z + scale * (along * dz + across * dx),
    ]);
  const foot = ring(1, -0.22, 0);
  const shelf = ring(0.84, h * 0.39, h);
  const grassLine = ring(0.69, h * 0.75, h);
  const shoulder = ring(0.48, h * 0.88, h);
  S.addStatic(ledge(foot, shelf), darkSlate, { creaseDeg: 35 });
  S.addStatic(ledge(shelf, grassLine), slate, { creaseDeg: 35 });
  S.addStatic(ledge(grassLine, shoulder, [x, h, z]), turf, { creaseDeg: 35 });
};

const seaStack: RimDraw = (S, _Tr, { x, z, r, h, rot }, rng) => {
  const outline = Array.from({ length: sides }, (_, i) => {
    const angle = i * turn / sides + rot;
    const radius = r * rng.range(0.45, 0.61);
    return { dx: Math.cos(angle) * radius, dz: Math.sin(angle) * radius, rise: rng.range(0.77, 0.96) };
  });
  const lean = r * rng.range(0.06, 0.16);
  const ring = (scale: number, level: number, shift: number): Point[] =>
    outline.map(({ dx, dz, rise }) => [
      x + scale * dx + shift * Math.cos(rot),
      WATER_Y + level * rise,
      z + scale * dz + shift * Math.sin(rot),
    ]);
  const foot = ring(1, -0.24, 0);
  const neck = ring(0.63, h * 0.37, lean * 0.45);
  const crown = ring(0.51, h, lean);
  S.addStatic(ledge(foot, neck), darkSlate, { creaseDeg: 35 });
  S.addStatic(ledge(neck, crown, [x + lean * Math.cos(rot), WATER_Y + h, z + lean * Math.sin(rot)]), slate, { creaseDeg: 35 });

  if (h < 0.7) return;
  // Broken foam arcs trace the base where the stack meets the sea.
  for (const start of [rot, rot + Math.PI]) {
    const points = [];
    for (let i = 0; i < 5; i++) {
      const angle = start + i * 0.33;
      points.push(x + Math.cos(angle) * r * 0.66, WATER_Y + 0.02, z + Math.sin(angle) * r * 0.66);
    }
    S.stroke("crayon", points, {
      color: foam, width: 0.08, pressure: 0.72, taper: 0.8, seed: rng.f() * 1000, order0: 0.6, order1: 0.95,
    });
  }
};

export const LIGHTHOUSE_RIM: RimTheme = {
  ground: waterRingGround({
    lawn: "#8fa6a0", sand: "#b9b9af", shallows: "#5f95b8", deep: "#2f6f9e", foam: "#ffffff",
  }),
  draw: { headland, seaStack },
};
