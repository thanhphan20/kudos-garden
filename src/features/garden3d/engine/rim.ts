import * as THREE from "three";
import { RIM } from "../layout";
import { BANK_MARGIN, WATER_Y, type RiverPlan, type RiverPoint } from "../river";
import { THEMES, type ThemeId } from "../themes";
import { styleOf } from "./draw";
import { ball } from "./kit";
import { OASIS_RIM } from "./rim-oasis";
import { planRim, type RimForm, type RimGap, type RimKind } from "./rim-plan";
import { SNOW_RIM } from "./rim-snow";
import { TROPICAL_RIM } from "./rim-tropical";
import { coastOf, drawCliffs, drawRiverBank, ribbon, riverToRim } from "./river-island";
import { RNG } from "./rng";
import { boulder, tree } from "./scenery";
import { Sheet } from "./sheet";
import { STYLES } from "./styles";

export type RimDraw = (S: Sheet, Tr: Sheet, f: RimForm, rng: RNG) => void;
export type RimGround = (S: Sheet, inner: [number, number][], outer: [number, number][], rng: RNG) => void;
export type RimTheme = { draw: Partial<Record<RimKind, RimDraw>>; ground?: RimGround };

type Coast = [number, number][];
const { lerp } = THREE.MathUtils;
const themes = new Map<string, RimTheme>([["snow", SNOW_RIM], ["tropical", TROPICAL_RIM], ["oasis", OASIS_RIM]]);

function coastRibbon(inner: Coast, outer: Coast, innerY: number, outerY: number, closed = false) {
  const rows = closed ? inner.length : inner.length - 1;
  return ribbon(rows, (t, u) => {
    const i = Math.round(t * rows) % inner.length;
    const [x, z] = outer[i]!, [ix, iz] = inner[i]!;
    return [lerp(x, ix, u), lerp(outerY, innerY, u), lerp(z, iz, u)];
  });
}

/** Split the coast at the mouths on its straight west and east edges. */
function splitCoast(coast: Coast, half: number, west: RiverPoint, east: RiverPoint, margin: number): [Coast, Coast] {
  return [
    [[-half, west.z - west.width - margin], ...coast.slice(18), [half, east.z - east.width - margin]],
    [[half, east.z + east.width + margin], ...coast.slice(0, 18), [-half, west.z + west.width + margin]],
  ];
}

function channelStrip(start: RiverPoint, end: RiverPoint, fromY: number, toY: number) {
  const direction = Math.sign(end.x - start.x);
  return ribbon(1, (t, u) => [
    lerp(start.x, end.x, t),
    lerp(fromY, toY, t),
    start.z + direction * (2 * u - 1) * start.width,
  ]);
}

export function buildRim(
  tid: string, inner: number, rr: number, theme: string, gaps: RimGap[], river: RiverPlan,
  ground: string | null, cliff: string[] | null,
): { group: THREE.Group; dispose(): void } {
  const group = new THREE.Group();
  const S = new Sheet("rim:" + tid, { capacity: 8192 });
  const Tr = new Sheet("rim-trees:" + tid, { capacity: 2048 });
  const rng = new RNG("rim-draw:" + tid);
  const inside = coastOf(inner, rr);
  const outside = coastOf(inner + RIM, rr + RIM);
  const rimTheme = themes.get(theme);
  const meadow = styleOf("meadow") as typeof STYLES.grass;
  const turf = { ...meadow, solid: { ...meadow.solid, color: ground ?? meadow.solid.color } };
  const entry = river.points[0] ?? river.at(-river.half);
  const outerRiver = riverToRim(river, inner);
  const exits = [entry, river.exit].map((p) => ({ ...p, x: Math.sign(p.x) * inner }));

  if (river.dry && rimTheme?.ground) {
    rimTheme.ground(S, inside, outside, rng);
    S.addStatic(coastRibbon(outside, outside, WATER_Y, -0.74, true), "cutEarth");
  } else {
    const margin = river.dry ? 0 : BANK_MARGIN;
    const west = exits[0]!, east = exits[1]!;
    const lawns = splitCoast(inside, inner, west, east, margin);
    const shores = splitCoast(outside, outerRiver.half, west, east, margin);
    for (const side of [0, 1] as const) {
      const shore = shores[side];
      S.addStatic(coastRibbon(lawns[side], shore, 0, 0), turf, { order: [0, 0.3] });
      S.addStatic(coastRibbon(shore, shore, 0, -0.74), "cutEarth");
    }
  }
  drawCliffs(S, outside, outerRiver, cliff, tid, theme);

  const bed = { solid: { ...turf.solid, color: THEMES[theme as ThemeId]?.path?.[1] ?? "#dcc9a0", fill: 1 } };
  for (const exit of exits) {
    const direction = Math.sign(exit.x);
    const end = { ...exit, x: direction * outerRiver.half };
    if (!river.dry) {
      S.addStatic(channelStrip(exit, end, WATER_Y, WATER_Y), { solid: STYLES.water.solid });
      const points = direction < 0 ? [end, exit] : [exit, end];
      for (const side of [-1, 1]) drawRiverBank(S, points, side);
    } else if (rimTheme?.ground) {
      // Match the flat sand and the waterline in rim-tropical.ts.
      const slope = { ...exit, x: exit.x + direction * RIM * 0.42 };
      const shore = { ...exit, x: exit.x + direction * RIM * 0.65 };
      S.addStatic(channelStrip(exit, slope, 0.008, 0.008), bed);
      S.addStatic(channelStrip(slope, shore, 0.008, WATER_Y + 0.008), bed);
    } else {
      S.addStatic(channelStrip(exit, end, 0, 0), bed);
    }
    if (!rimTheme?.ground || !river.dry) {
      const halfWidth = exit.width + (river.dry ? 0 : BANK_MARGIN);
      S.addStatic(ribbon(1, (t, u) => [
        end.x, lerp(-0.74, river.dry ? 0 : WATER_Y - 0.045, u), end.z + direction * (2 * t - 1) * halfWidth,
      ]), "cutEarth");
    }
  }

  const mound: RimDraw = (sheet, _trees, { x, z, r, h, rot }) => {
    sheet.addStatic(ball(r, { x, z, sx: 0.65, sz: 0.54, sy: h / r, ry: rot }), turf);
  };
  const draw: Record<RimKind, RimDraw> = {
    snowPeak: mound,
    iceSpike: mound,
    pine: (_sheet, trees, { x, z, h }, random) => tree(trees, "snowpine", x, z, h / 3.9, random),
    drift: mound,
    rock: (sheet, _trees, { x, z, r, h }, random) => boulder(sheet, x, z, Math.min(r * 0.65, h / 1.07), random),
    palm: (_sheet, trees, { x, z, h }, random) => tree(trees, "palm", x, z, h / 4.4, random),
    dune: mound,
    mesa: mound,
    cactus: (sheet, _trees, { x, z, h }, random) => tree(sheet, "cactus", x, z, h / 1.9, random),
    hill: mound,
  };
  for (const form of planRim(tid, inner, rr, theme, gaps)) {
    if (exits.some((exit) => Math.sign(form.x) === Math.sign(exit.x) &&
      Math.abs(form.x) + form.r > inner && Math.abs(form.z - exit.z) < exit.width + BANK_MARGIN + form.r)) continue;
    const drawForm = rimTheme?.draw[form.kind] ?? draw[form.kind];
    drawForm(S, Tr, form, rng);
  }

  for (const sheet of [S, Tr]) {
    sheet.finish();
    sheet.setReveal(1, undefined);
    group.add((sheet as Sheet & { group: THREE.Group }).group);
  }
  return {
    group,
    dispose() {
      S.dispose();
      Tr.dispose();
      group.removeFromParent();
    },
  };
}
