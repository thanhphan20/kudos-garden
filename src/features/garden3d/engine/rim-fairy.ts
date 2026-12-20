import { Quaternion, Vector3 } from "three";
import { ball, cone, cyl, merge, tf } from "./kit";
import type { RimDraw, RimTheme } from "./rim";
import type { RimForm } from "./rim-plan";
import type { Sheet } from "./sheet";
import { colored } from "./styles";

const moss = colored("#6f987c", "#4f745d", { line: { width: 0.045, pressure: 0.6 } });
const mossLight = colored("#82aa80", "#607d5c", { plain: true, line: { width: 0.035, pressure: 0.5 } });
const spots = { solid: { color: "card", fill: 1, lit: 1, deep: 0.1 } };
const crystalColors = [
  colored("#b590ec", "#7555ad", { plain: true, solid: { lit: 0.96 } }),
  colored("#8a6bd0", "#60438f", { plain: true, solid: { lit: 0.96 } }),
  colored("#cfb0f3", "#8a6bb8", { plain: true, solid: { lit: 0.96 } }),
];

function drawMossMound(S: Sheet, { x, z, r, rot }: RimForm, h: number) {
  S.addStatic(ball(r, { x, z, sx: 0.5, sz: 0.37, sy: h / r, ry: -rot }, 14, 8), moss);
  S.addStatic(ball(r, {
    x: x + Math.cos(rot) * r * 0.23,
    z: z + Math.sin(rot) * r * 0.23,
    sx: 0.26, sz: 0.27, sy: 0.7 * h / r, ry: -rot,
  }, 12, 7), mossLight);
}

const mossMound: RimDraw = (S, _Tr, form) => drawMossMound(S, form, form.h);

const giantMushroom: RimDraw = (S, _Tr, form, rng) => {
  const { x, z, r, h, rot } = form;
  const moundHeight = h * 0.22;
  drawMossMound(S, form, moundHeight);

  // Use the fairy kit's tapered card stem and red/blush cap, sized separately to fit the belt.
  const stemBase = moundHeight * 0.85;
  const capY = h * 0.79;
  // A wide, flat dome: the rise stays well under the radius so it never reads as an upright oval.
  const capRadius = r * 0.8;
  const capRise = Math.min(h * 0.2, capRadius * 0.45);
  S.addStatic(cyl(r * 0.15, capY - stemBase, { x, y: stemBase, z, ry: rot }, 9, r * 0.105), "card");
  S.addStatic(ball(capRadius, { x, y: capY, z, sy: capRise / capRadius, ry: rot }, 20, 12), rng.chance(0.5) ? "red" : "blush");

  // Lay the spots along the curved top so they remain visible from the garden camera.
  const up = new Vector3(0, 1, 0);
  const dots = Array.from({ length: 8 }, (_, i) => {
    const angle = rot + i * 2.4;
    const distance = i < 3 ? 0.35 : 0.75;
    const dx = distance * Math.cos(angle);
    const dz = distance * Math.sin(angle);
    const dy = Math.sqrt(1 - distance ** 2);
    const normal = new Vector3(dx / capRadius, dy / capRise, dz / capRadius).normalize();
    const size = capRadius * rng.range(0.095, 0.15);
    return ball(size, { sy: Math.min(0.25, h * 0.03 / size) }, 8, 5)
      .applyQuaternion(new Quaternion().setFromUnitVectors(up, normal))
      .translate(x + capRadius * dx, capY + capRise * dy, z + capRadius * dz);
  });
  S.addStatic(merge(dots), spots);
};

const crystal: RimDraw = (S, _Tr, { x, z, r, h, rot }, rng) => {
  // A tall central shard with three shorter points fanning out around it.
  for (let i = 0; i < 4; i++) {
    const angle = rot + i * Math.PI * 2 / 3;
    const offset = i === 0 ? 0 : r * 0.23;
    const height = i === 0 ? h : h * rng.range(0.42, 0.7);
    const radius = r * (i === 0 ? 0.19 : 0.12);
    const shoulder = height * 0.7;
    const lean = i === 0 ? 0 : Math.min(0.24, r * 0.12 / height, height * 0.12 / radius);
    const shard = merge([
      cyl(radius * 0.67, shoulder, {}, 5, radius),
      cone(radius, height - shoulder, { y: shoulder }, 5),
    ]);
    S.addStatic(tf(shard, {
      x: x + Math.cos(angle) * offset,
      z: z + Math.sin(angle) * offset,
      ry: -angle, rz: -lean,
    }), crystalColors[i % crystalColors.length]!);
  }
};

export const FAIRY_RIM: RimTheme = { draw: { mossMound, giantMushroom, crystal } };
