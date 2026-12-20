import { MathUtils } from "three";
import { BANK_MARGIN, WATER_Y, type RiverPoint } from "../river";
import { styleOf } from "./draw";
import { rgb } from "./palette";
import type { RimGround } from "./rim";
import { WATER_SHORE } from "./rim-plan";
import { ribbon } from "./river-island";
import { mixHex } from "./scenery";
import { colored, STYLES } from "./styles";

type Coast = [number, number][];
export type WaterRing = { lawn: string; sand: string; shallows: string; deep: string; foam: string; shore?: number; surf?: number };

const { lerp } = MathUtils;
export const FLAT_BEACH = 0.42;
/** The rim's first ribbon runs `TUCK` (a share of its width) under the lawn and sits `LAWN_LIFT` above it, hiding the lawn edge's pencil line. */
export const TUCK = 0.03, LAWN_LIFT = 0.15;
const bankStyle = colored("#d4b58a", "#a28265", {
  fill: { angle: 18, spacing: 0.19, dash: 0.32, gap: 0.22, skip: 0.3, pressure: 0.42 },
});

/** Split the coast at the mouths on its straight west and east edges. */
export function splitCoast(coast: Coast, half: number, west: RiverPoint, east: RiverPoint, margin: number): [Coast, Coast] {
  return [
    [[-half, west.z - west.width - margin], ...coast.slice(18), [half, east.z - east.width - margin]],
    [[half, east.z + east.width + margin], ...coast.slice(0, 18), [-half, west.z + west.width + margin]],
  ];
}

export function waterRingGround(colours: WaterRing): RimGround {
  const { lawn, sand: sandColor, shallows, deep, foam: foamColor, shore = WATER_SHORE, surf = 0.8 } = colours;
  return (sheet, inner, outer, rng, mouths) => {
    const point = (inside: Coast, outside: Coast, i: number, across: number, y: number): [number, number, number] => {
      const [ix, iz] = inside[i]!;
      const [ox, oz] = outside[i]!;
      return [lerp(ix, ox, across), y, lerp(iz, oz, across)];
    };
    const strip = (inside: Coast, outside: Coast, rows: number, from: number, to: number, fromY: number, toY: number) =>
      ribbon(rows, (t, u) =>
        point(inside, outside, Math.round(t * rows) % inside.length, lerp(to, from, u), lerp(toY, fromY, u)),
      );

    const innerHalf = inner[0]![0], outerHalf = outer[0]![0];
    const lawns = mouths ? splitCoast(inner, innerHalf, ...mouths, BANK_MARGIN) : [inner];
    const coasts = mouths ? splitCoast(outer, outerHalf, ...mouths, BANK_MARGIN) : [outer];
    const meadow = styleOf("meadow") as typeof STYLES.grass;
    const sand = { ...STYLES.sand, solid: { ...meadow.solid, color: sandColor }, line: null };
    for (const [side, inside] of lawns.entries()) {
      const outside = coasts[side]!;
      const rows = mouths ? inside.length - 1 : inside.length;
      // Match the lawn at the join and keep the inland sand level under the props.
      const sandBands = 6;
      for (let i = 0; i < sandBands; i++) {
        const from = i / sandBands, to = (i + 1) / sandBands;
        sheet.addStatic(strip(inside, outside, rows, FLAT_BEACH * from - (i ? 0 : TUCK), FLAT_BEACH * to, i ? 0 : LAWN_LIFT, 0), {
          solid: { ...meadow.solid, color: mixHex(lawn, sandColor, from) },
        });
      }
      sheet.addStatic(strip(inside, outside, rows, FLAT_BEACH, shore, 0, WATER_Y), sand);
      // The submerged lip reaches the beach's full depth below the flat water plane.
      sheet.addStatic(strip(inside, outside, rows, shore, shore + 0.04, WATER_Y, -0.3), { solid: sand.solid });
    }

    for (const { x, z, width } of mouths ?? []) {
      const direction = Math.sign(x);
      const at = (across: number) => lerp(x, direction * outerHalf, across);
      const channelWidth = width + BANK_MARGIN;
      sheet.addStatic(ribbon(1, (t, u) => [at(t * shore), WATER_Y, z + direction * (2 * u - 1) * channelWidth]), {
        solid: { ...STYLES.water.solid, color: mixHex(shallows, deep, 0) },
      });
      // Continue the sloping riverbanks until their tops meet the ring's water.
      const profile = [[0, 0], [FLAT_BEACH, 0], [shore, WATER_Y]] as const;
      for (const side of [-1, 1]) {
        sheet.addStatic(ribbon(2, (t, u) => {
          const edge = direction * side > 0 ? u : 1 - u;
          const [across, beachY] = profile[Math.round(t * 2)]!;
          return [at(across), lerp(WATER_Y - 0.045, beachY, edge), z + side * (width + lerp(-0.09, BANK_MARGIN, edge))];
        }), bankStyle, { order: [0.08, 0.4] });
      }
    }

    const waterBands = 12;
    for (let i = 0; i < waterBands; i++) {
      const from = lerp(shore, 1, i / waterBands);
      const to = lerp(shore, 1, (i + 1) / waterBands);
      const color = mixHex(shallows, deep, i / (waterBands - 1));
      sheet.addStatic(strip(inner, outer, inner.length, from, to, WATER_Y, WATER_Y), {
        solid: { ...STYLES.water.solid, color },
      });
    }

    const foam = rgb(foamColor);
    for (const [side, inside] of lawns.entries()) {
      const outside = coasts[side]!;
      const rows = mouths ? inside.length - 1 : inside.length;
      for (let i = 0; i < rows; i++) {
        const y = WATER_Y + 0.02;
        const [x0, , z0] = point(inside, outside, i, surf, y);
        const next = (i + 1) % inside.length;
        const [x1, , z1] = point(inside, outside, next, surf, y);
        const count = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 3.2);
        for (let j = 0; j < count; j++) {
          const start = (j + rng.range(0.08, 0.2)) / count;
          const end = (j + rng.range(0.7, 0.96)) / count;
          const middle = (start + end) / 2;
          const across = surf + rng.range(-0.014, 0.014);
          const [ax, , az] = point(inside, outside, i, across, y);
          const [bx, , bz] = point(inside, outside, next, across, y);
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
    }
  };
}
