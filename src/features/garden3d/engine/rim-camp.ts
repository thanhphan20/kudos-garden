import { ball, cone } from "./kit";
import type { RimDraw, RimTheme } from "./rim";
import { tree } from "./scenery";
import { colored } from "./styles";

const granite = colored("#a3a7ad", "#6c7078", { plain: true, solid: { fill: 0.99, lit: 0.98, deep: 0.2 }, line: { width: 0.045, pressure: 0.58, over: 0, again: 0.08 } });
const graniteDark = colored("#8b8f97", "#5d616a", { plain: true });
const cap = colored("#f1f5f8", "#c4d2e0", { plain: true, solid: { fill: 0.99, lit: 0.98, deep: 0.2 } });
const boulderMat = colored("#9c9a94", "#6a6862", { plain: true });

const granitePeak: RimDraw = (S, _Tr, { x, z, r, h, rot }) => {
  // A blunt faceted granite massif, a darker shoulder beside it and a light snow dusting on top.
  S.addStatic(cone(r * 1.2, h, { x, y: 0, z, ry: rot }, 6), granite);
  S.addStatic(cone(r * 0.75, h * 0.6, { x: x + Math.cos(rot) * r * 0.85, y: 0, z: z + Math.sin(rot) * r * 0.85, ry: rot + 0.5 }, 5), graniteDark);
  S.addStatic(cone(r * 1.2 * 0.26, h * 0.26, { x, y: h * 0.74, z, ry: rot }, 6), cap);
};

const pine: RimDraw = (_S, Tr, { x, z, h }, rng) => tree(Tr, "pine", x, z, h / 3.9, rng);

const rock: RimDraw = (S, _Tr, { x, z, r, rot }) => {
  S.addStatic(ball(r, { x, y: r * 0.3, z, sx: 1.15, sz: 0.9, sy: 0.65, ry: rot }, 9, 6), boulderMat);
};

export const CAMP_RIM: RimTheme = { draw: { granitePeak, pine, rock } };
