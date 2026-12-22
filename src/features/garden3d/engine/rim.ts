import * as THREE from "three";
import { RIM } from "../layout";
import { BANK_MARGIN, WATER_Y, type RiverPlan, type RiverPoint } from "../river";
import { THEMES, type ThemeId } from "../themes";
import { buildCoastalWildlife } from "./animals/coastal";
import { EXTREME_HABITATS } from "./animals/extreme-habitats";
import { FOREST_HABITATS } from "./animals/forest-habitats";
import { GARDEN_HABITATS } from "./animals/garden-habitats";
import { buildRimHabitat, type RimHabitat, type RimPond } from "./animals/rim-habitat";
import { styleOf } from "./draw";
import { ball } from "./kit";
import { CAMP_RIM } from "./rim-camp";
import { FAIRY_RIM } from "./rim-fairy";
import { FARM_RIM } from "./rim-farm";
import { GREENHOUSE_RIM } from "./rim-greenhouse";
import { LAKE_RIM } from "./rim-lake";
import { LIGHTHOUSE_RIM } from "./rim-lighthouse";
import { MEADOW_RIM } from "./rim-meadow";
import { OASIS_RIM } from "./rim-oasis";
import { ORCHARD_RIM } from "./rim-orchard";
import { planRim, WATER_SHORE, type RimForm, type RimGap, type RimKind } from "./rim-plan";
import { SNOW_RIM } from "./rim-snow";
import { TROPICAL_RIM } from "./rim-tropical";
import { FLAT_BEACH, LAWN_LIFT, splitCoast, TUCK } from "./rim-water";
import { ZEN_RIM } from "./rim-zen";
import { coastOf, drawCliffs, drawRiverBank, ribbon, riverToRim } from "./river-island";
import { RNG } from "./rng";
import { boulder, pond } from "./scenery";
import { Sheet } from "./sheet";
import { STYLES } from "./styles";

export type RimDraw = (S: Sheet, Tr: Sheet, f: RimForm, rng: RNG) => void;
export type RimGround = (S: Sheet, inner: Coast, outer: Coast, rng: RNG, mouths?: [west: RiverPoint, east: RiverPoint]) => void;
export type RimTheme = { draw: Partial<Record<RimKind, RimDraw>>; ground?: RimGround };

type Coast = [number, number][];
const { lerp } = THREE.MathUtils;
const themes = new Map<string, RimTheme>([
  ["snow", SNOW_RIM], ["tropical", TROPICAL_RIM], ["oasis", OASIS_RIM],
  ["farm", FARM_RIM], ["orchard", ORCHARD_RIM], ["fairy", FAIRY_RIM],
  ["lake", LAKE_RIM], ["meadow", MEADOW_RIM], ["camp", CAMP_RIM],
  ["zen", ZEN_RIM], ["lighthouse", LIGHTHOUSE_RIM], ["greenhouse", GREENHOUSE_RIM],
]);
const habitats: Partial<Record<string, (habitat: RimHabitat) => void>> = {
  ...EXTREME_HABITATS, ...FOREST_HABITATS, ...GARDEN_HABITATS,
};

/** `tuck` runs the ribbon this far (as a share of its width) under the lawn, hiding the lawn edge's pencil line. */
function coastRibbon(inner: Coast, outer: Coast, innerY: number, outerY: number, closed = false, tuck = 0) {
  const rows = closed ? inner.length : inner.length - 1;
  return ribbon(rows, (t, u) => {
    const i = Math.round(t * rows) % inner.length;
    const [x, z] = outer[i]!, [ix, iz] = inner[i]!;
    return [lerp(x, ix, u * (1 + tuck)), lerp(outerY, innerY, u), lerp(z, iz, u * (1 + tuck))];
  });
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
  ground: string | null, cliff: string[] | null, ponds: readonly RimPond[] = [],
): {
  group: THREE.Group;
  wildlifeFocus: THREE.Vector3 | undefined;
  wildlifeAnchors: readonly THREE.Vector3[];
  update(dt: number, pixelsPerMeter: number): void;
  dispose(): void;
} {
  const group = new THREE.Group();
  const S = new Sheet("rim:" + tid, { capacity: 8192 });
  const Tr = new Sheet("rim-trees:" + tid, { capacity: 2048 });
  const rng = new RNG("rim-draw:" + tid);
  const inside = coastOf(inner, rr);
  const outside = coastOf(inner + RIM, rr + RIM);
  const rimTheme = themes.get(theme);
  // A wet tropical plan retains its original grass crossing.
  const ringGround = river.dry || theme !== "tropical" ? rimTheme?.ground : undefined;
  const meadow = styleOf("meadow") as typeof STYLES.grass;
  const turf = { ...meadow, solid: { ...meadow.solid, color: ground ?? meadow.solid.color } };
  const entry = river.points[0] ?? river.at(-river.half);
  const outerRiver = riverToRim(river, inner);
  const west = { ...entry, x: -inner }, east = { ...river.exit, x: inner };
  const exits = [west, east] as const;

  if (ringGround) {
    ringGround(S, inside, outside, rng, river.dry ? undefined : [west, east]);
    S.addStatic(coastRibbon(outside, outside, WATER_Y, -0.74, true), "cutEarth");
  } else {
    const margin = river.dry ? 0 : BANK_MARGIN;
    const lawns = splitCoast(inside, inner, west, east, margin);
    const shores = splitCoast(outside, outerRiver.half, west, east, margin);
    for (const side of [0, 1] as const) {
      const shore = shores[side];
      S.addStatic(coastRibbon(lawns[side], shore, LAWN_LIFT, 0, false, TUCK), turf, { order: [0, 0.3] });
      S.addStatic(coastRibbon(shore, shore, 0, -0.74), "cutEarth");
    }
  }
  drawCliffs(S, outside, outerRiver, cliff, tid, theme);

  const bed = { solid: { ...turf.solid, color: THEMES[theme as ThemeId]?.path?.[1] ?? "#dcc9a0", fill: 1 } };
  for (const exit of exits) {
    // Water-ring ground already cuts and fills its wet channel up to the waterline.
    if (!river.dry && ringGround) continue;
    const direction = Math.sign(exit.x);
    const end = { ...exit, x: direction * outerRiver.half };
    if (!river.dry) {
      S.addStatic(channelStrip(exit, end, WATER_Y, WATER_Y), { solid: STYLES.water.solid });
      const points = direction < 0 ? [end, exit] : [exit, end];
      for (const side of [-1, 1]) drawRiverBank(S, points, side);
    } else if (ringGround) {
      const slope = { ...exit, x: exit.x + direction * RIM * FLAT_BEACH };
      const shore = { ...exit, x: exit.x + direction * RIM * WATER_SHORE };
      S.addStatic(channelStrip(exit, slope, 0.008, 0.008), bed);
      S.addStatic(channelStrip(slope, shore, 0.008, WATER_Y + 0.008), bed);
    } else {
      S.addStatic(channelStrip(exit, end, 0, 0), bed);
    }
    if (!ringGround) {
      const halfWidth = exit.width + (river.dry ? 0 : BANK_MARGIN);
      S.addStatic(ribbon(1, (t, u) => [
        end.x, lerp(-0.74, river.dry ? 0 : WATER_Y - 0.045, u), end.z + direction * (2 * t - 1) * halfWidth,
      ]), "cutEarth");
    }
  }

  const mound: RimDraw = (sheet, _trees, { x, z, r, h, rot }) => {
    sheet.addStatic(ball(r, { x, z, sx: 0.65, sz: 0.54, sy: h / r, ry: rot }), turf);
  };
  const fallback: Partial<Record<RimKind, RimDraw>> = {
    rock: (sheet, _trees, { x, z, r, h }, random) => boulder(sheet, x, z, Math.min(r * 0.65, h / 1.07), random),
    hill: mound,
  };
  const draw = rimTheme?.draw ?? fallback;
  const forms = planRim(tid, inner, rr, theme, gaps).filter(form => {
    if (exits.some((exit) => Math.sign(form.x) === Math.sign(exit.x) &&
      Math.abs(form.x) + form.r > inner && Math.abs(form.z - exit.z) < exit.width + BANK_MARGIN + form.r)) return false;
    return true;
  });
  for (const form of forms) draw[form.kind]?.(S, Tr, form, rng);

  const habitat = Object.hasOwn(habitats, theme) ? habitats[theme] : undefined;
  const pondOnRim = theme === "zen" || (theme === "farm" && !ponds.length);
  let wildlife: ReturnType<typeof buildRimHabitat> | undefined;
  if (tid !== "main") {
    if (ringGround && (theme === "lake" || theme === "tropical")) {
      wildlife = buildCoastalWildlife(tid, theme, inner, rr, gaps, forms);
    } else if (habitat) {
      wildlife = buildRimHabitat(tid, inner, rr, gaps, forms, !!ringGround, ponds, habitat, pondOnRim ? (x, z) => {
        const a = 2.25, b = 1.75, lift = LAWN_LIFT * 0.8;
        pond(S, Tr, x, z, a, b, rng, null, lift);
        return { x, z, a, b, lift };
      } : undefined);
    }
  }
  for (const sheet of [S, Tr]) {
    sheet.finish();
    sheet.setReveal(1, undefined);
    group.add((sheet as Sheet & { group: THREE.Group }).group);
  }
  if (wildlife) group.add(wildlife.group);
  return {
    group,
    wildlifeFocus: wildlife?.focus,
    wildlifeAnchors: wildlife?.anchors ?? [],
    update(dt, pixelsPerMeter) {
      if (group.visible) wildlife?.update(dt, pixelsPerMeter);
    },
    dispose() {
      wildlife?.dispose();
      S.dispose();
      Tr.dispose();
      group.removeFromParent();
    },
  };
}
