import { MathUtils } from "three";
import { WATER_Y } from "../river";
import { styleOf } from "./draw";
import { ball } from "./kit";
import { rgb } from "./palette";
import type { RimGround, RimTheme } from "./rim";
import { ribbon } from "./river-island";
import { mixHex, tree } from "./scenery";
import { colored, STYLES } from "./styles";

const { lerp } = MathUtils;
const LAWN = "#efd98f";
const SAND = "#f4e1ae";
const SHALLOWS = "#9fe0d8";
const OUTER_WATER = "#58c7c9";
const SHORE = 0.65;
const SURF = 0.8;
const rockStyle = colored("#a8a08a", "#7f7866");

const ground: RimGround = (sheet, inner, outer, rng) => {
  const point = (i: number, across: number, y: number): [number, number, number] => {
    const [ix, iz] = inner[i]!;
    const [ox, oz] = outer[i]!;
    return [lerp(ix, ox, across), y, lerp(iz, oz, across)];
  };
  const strip = (from: number, to: number, fromY: number, toY: number) =>
    ribbon(inner.length, (t, u) =>
      point(Math.round(t * inner.length) % inner.length, lerp(to, from, u), lerp(toY, fromY, u)),
    );

  // Match the lawn's surface at the join and keep the inland sand level under the palms.
  const meadow = styleOf("meadow") as typeof STYLES.grass;
  const flatBeach = 0.42;
  const sandBands = 6;
  for (let i = 0; i < sandBands; i++) {
    const from = i / sandBands, to = (i + 1) / sandBands;
    sheet.addStatic(strip(flatBeach * from, flatBeach * to, 0, 0), {
      solid: { ...meadow.solid, color: mixHex(LAWN, SAND, from) },
    });
  }
  const sand = { ...STYLES.sand, solid: { ...meadow.solid, color: SAND }, line: null };
  sheet.addStatic(strip(flatBeach, SHORE, 0, WATER_Y), sand);
  // The submerged lip reaches the beach's full depth below the flat water plane.
  sheet.addStatic(strip(SHORE, SHORE + 0.04, WATER_Y, -0.3), { solid: sand.solid });

  const waterBands = 12;
  for (let i = 0; i < waterBands; i++) {
    const from = lerp(SHORE, 1, i / waterBands);
    const to = lerp(SHORE, 1, (i + 1) / waterBands);
    const color = mixHex(SHALLOWS, OUTER_WATER, i / (waterBands - 1));
    sheet.addStatic(strip(from, to, WATER_Y, WATER_Y), {
      solid: { ...STYLES.water.solid, color },
    });
  }

  const foam = rgb("#ffffff");
  for (let i = 0; i < inner.length; i++) {
    const y = WATER_Y + 0.02;
    const [x0, , z0] = point(i, SURF, y);
    const next = (i + 1) % inner.length;
    const [x1, , z1] = point(next, SURF, y);
    const count = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 3.2);
    for (let j = 0; j < count; j++) {
      const start = (j + rng.range(0.08, 0.2)) / count;
      const end = (j + rng.range(0.7, 0.96)) / count;
      const middle = (start + end) / 2;
      const across = SURF + rng.range(-0.014, 0.014);
      const [ax, , az] = point(i, across, y);
      const [bx, , bz] = point(next, across, y);
      sheet.stroke("crayon", [
        lerp(x0, x1, start), y, lerp(z0, z1, start),
        lerp(ax, bx, middle), y, lerp(az, bz, middle),
        lerp(x0, x1, end), y, lerp(z0, z1, end),
      ], {
        color: foam, width: rng.range(0.12, 0.21), pressure: 0.9, taper: 0.65,
        seed: rng.f() * 1000, order0: 0.6, order1: 0.95,
      });
    }
  }
};

export const TROPICAL_RIM: RimTheme = {
  ground,
  draw: {
    rock: (sheet, _trees, { x, z, r, h, rot }) => {
      const height = Math.min(h, r * 0.9);
      sheet.addStatic(ball(r, { x, y: height * 0.25, z, sx: 0.85, sy: height * 0.75 / r, sz: 0.65, ry: rot }, 9, 6), rockStyle);
    },
    palm: (_sheet, trees, { x, z, h }, rng) => tree(trees, "palm", x, z, h / 4.4, rng),
  },
};
