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
import { coastOf, drawCliffs, ribbon } from "./river-island";
import { RNG } from "./rng";
import { boulder, tree } from "./scenery";
import { Sheet } from "./sheet";
import { STYLES } from "./styles";

export type RimDraw = (S: Sheet, Tr: Sheet, f: RimForm, rng: RNG) => void;
export type RimGround = (S: Sheet, inner: [number, number][], outer: [number, number][], rng: RNG) => void;
export type RimTheme = { draw: Partial<Record<RimKind, RimDraw>>; ground?: RimGround };

type Coast = [number, number][];
const { lerp, smoothstep } = THREE.MathUtils;
const themes = new Map<string, RimTheme>([["snow", SNOW_RIM], ["tropical", TROPICAL_RIM], ["oasis", OASIS_RIM]]);

function closedRibbon(inner: Coast, outer: Coast, innerY: number, outerY: number) {
  return ribbon(inner.length, (t, u) => {
    const i = Math.round(t * inner.length) % inner.length;
    const [x, z] = outer[i]!, [ix, iz] = inner[i]!;
    return [lerp(x, ix, u), lerp(outerY, innerY, u), lerp(z, iz, u)];
  });
}

function shoreline(points: Coast) {
  return points.map(([x, z]) => new THREE.Vector2(x, -z));
}

function drawPool(S: Sheet, exit: RiverPoint, half: number): Coast {
  const direction = Math.sign(exit.x);
  const radius = exit.width + 1.5;
  const offset = Math.sqrt(radius ** 2 - exit.width ** 2);
  // Clip the disc at the old coast so its chord matches the river mouth.
  const arc = (width: number): Coast => {
    const angle = Math.PI - Math.atan2(width, offset);
    const r = Math.hypot(width, offset);
    return Array.from({ length: 25 }, (_, i) => {
      const a = lerp(-angle, angle, i / 24);
      return [direction * (half + offset + Math.cos(a) * r), exit.z + direction * Math.sin(a) * r];
    });
  };
  const water = arc(exit.width);
  const bank = arc(exit.width + BANK_MARGIN);
  S.addStatic(new THREE.ShapeGeometry(new THREE.Shape(shoreline(water)))
    .rotateX(-Math.PI / 2).translate(0, WATER_Y, 0), STYLES.water);
  S.addStatic(ribbon(bank.length - 1, (t, u) => {
    const i = Math.round(t * (bank.length - 1));
    const [x, z] = bank[i]!, [wx, wz] = water[i]!;
    return [lerp(x, wx, u), WATER_Y * u, lerp(z, wz, u)];
  }), { solid: { ...STYLES.cutEarth.solid, color: "#d4b58a" } });
  return bank;
}

function drawChannel(S: Sheet, exit: RiverPoint, half: number, ground: typeof STYLES.grass.solid, bed: string) {
  const direction = Math.sign(exit.x);
  const grass = new THREE.Color(ground.color), earth = new THREE.Color(bed);
  const sections = 12;
  for (let i = 0; i < sections; i++) {
    const fade = smoothstep((i + 0.5) / sections, 0, 1);
    const color = "#" + earth.clone().lerp(grass, fade).getHexString();
    S.addStatic(ribbon(1, (t, u) => {
      const progress = (i + t) / sections;
      const width = exit.width * (1 - smoothstep(progress, 0.25, 1));
      return [direction * (half + RIM * 0.88 * progress), 0.012, exit.z + direction * (2 * u - 1) * width];
    }), { solid: { ...ground, color } });
  }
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

  if (rimTheme?.ground) {
    rimTheme.ground(S, inside, outside, rng);
  } else if (river.dry) {
    S.addStatic(closedRibbon(inside, outside, 0, 0), turf, { order: [0, 0.3] });
  } else {
    const west = drawPool(S, entry, inner);
    const east = drawPool(S, river.exit, inner);
    // The river mouths sit on the straight segments between corner arcs.
    const shore = [...inside.slice(0, 18), ...west, ...inside.slice(18), ...east];
    const shape = new THREE.Shape(shoreline(outside));
    shape.holes.push(new THREE.Path(shoreline(shore)));
    S.addStatic(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2), turf, { order: [0, 0.3] });
  }
  // Join the turf surface to the top stratum of drawCliffs.
  S.addStatic(closedRibbon(outside, outside, rimTheme?.ground ? WATER_Y : 0, -0.74), "cutEarth");
  drawCliffs(S, outside, { ...river, half: inner + RIM, dry: true }, cliff, tid, theme);

  if (river.dry) {
    const bed = THEMES[theme as ThemeId]?.path?.[1] ?? "#dcc9a0";
    for (const exit of [entry, river.exit]) drawChannel(S, exit, inner, turf.solid, bed);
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
