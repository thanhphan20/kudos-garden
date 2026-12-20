import { WATER_Y } from "../river";
import { THEMES } from "../themes";
import { styleOf } from "./draw";
import { ball, cone, cyl, merge } from "./kit";
import type { RimDraw, RimTheme } from "./rim";
import { waterRingGround } from "./rim-water";
import { reed, tree } from "./scenery";
import { colored } from "./styles";

const meadow = styleOf("meadow");
const lawn = THEMES.lake.ground ?? "#8fc0a0";
const turf = { solid: { ...meadow.solid, color: lawn } };

const padGreen = colored("#4f9a45", "#2c6a2e", { plain: true });

const hill: RimDraw = (S, _Tr, { x, z, r, h, rot }) => {
  S.addStatic(ball(r, { x, z, sx: 0.65, sy: h / r * 0.6, sz: 0.5, ry: rot }, 14, 8), turf);
};

const willow: RimDraw = (S, Tr, form, rng) => {
  const { x, z, r, h } = form;
  hill(S, Tr, { ...form, h: h * 0.25 }, rng);
  // The mound covers the foot of the trunk while leaving the hanging canopy clear.
  tree(Tr, "willow", x, z, Math.min(h / 3.47, r * 0.72), rng);
};

const reeds: RimDraw = (S, _Tr, { x, z, r, h, rot }, rng) => {
  for (let i = 0; i < 11; i++) {
    const angle = rot + i * 2.4;
    const spread = r * rng.range(0.12, 0.6);
    reed(S, x + Math.cos(angle) * spread, z + Math.sin(angle) * spread, h * rng.range(0.55, 1), rng, WATER_Y - 0.04);
  }
};

const lilyPads: RimDraw = (S, _Tr, { x, z, r, h, rot }, rng) => {
  const y = WATER_Y + 0.015;
  const pads = [];
  for (let i = 0; i < 3; i++) {
    const angle = rot + i * Math.PI * 2 / 3;
    const radius = r * rng.range(0.28, 0.38);
    pads.push(cyl(radius, 0.025, {
      x: x + Math.cos(angle) * r * 0.33,
      y,
      z: z + Math.sin(angle) * r * 0.33,
      sz: 0.85,
      ry: -angle,
    }, 10));
  }
  S.addStatic(merge(pads), padGreen);

  if (rng.chance(0.55)) {
    const cx = x + Math.cos(rot) * r * 0.33;
    const cz = z + Math.sin(rot) * r * 0.33;
    S.addStatic(merge([
      ball(r * 0.13, { x: cx, y: y + 0.025, z: cz, sy: 0.35 }, 8, 5),
      cone(r * 0.085, h, { x: cx, y: y + 0.025, z: cz, ry: rot }, 6),
    ]), "blush");
  }
};

export const LAKE_RIM: RimTheme = {
  ground: waterRingGround({
    lawn, sand: "#cfe0c0", shallows: "#78c0da", deep: "#3f86b8", foam: "#ffffff",
  }),
  draw: { willow, reeds, lilyPads, hill },
};
