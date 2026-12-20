import { RIM } from "../layout";
import { RNG } from "./rng";

export type RimKind =
  | "snowPeak" | "iceSpike" | "pine" | "drift" | "rock" | "palm" | "dune" | "mesa" | "cactus" | "hill"
  | "fieldHill" | "hedge" | "hayBale"
  | "orchardHill" | "fruitTree" | "autumnTree"
  | "mossMound" | "giantMushroom" | "crystal"
  | "willow" | "reeds" | "lilyPads"
  | "flowerHill" | "loneTree"
  | "granitePeak"
  | "karst" | "bamboo"
  | "headland" | "seaStack"
  | "terrace" | "cropRows";
export type RimForm = { kind: RimKind; x: number; z: number; r: number; h: number; rot: number };
export type RimGap = [angle: number, halfWidth: number];
export type RimBand = "land" | "shore" | "water";
type SampledKind = Exclude<RimKind, "loneTree">;

export const WATER_THEMES: ReadonlySet<string> = new Set(["tropical", "lake", "lighthouse"]);
export const WATER_SHORE = 0.65;

export function bandOf(kind: RimKind): RimBand {
  if (kind === "lilyPads" || kind === "seaStack") return "water";
  return kind === "reeds" ? "shore" : "land";
}

export const RIM_MAX_H = {
  snowPeak: 18,
  iceSpike: 12,
  mesa: 10,
  dune: 6,
  rock: 4,
  hill: 3,
  granitePeak: 15,
  karst: 16,
  giantMushroom: 9,
  headland: 6,
  seaStack: 5,
  terrace: 5,
  fieldHill: 4,
  orchardHill: 4,
  flowerHill: 4,
  mossMound: 3,
};

const FORM_HEIGHT: Record<RimKind, number> = {
  ...RIM_MAX_H,
  pine: 5,
  drift: 1.4,
  palm: 4,
  cactus: 3,
  hedge: 2.2,
  hayBale: 1.8,
  fruitTree: 3.2,
  autumnTree: 3.8,
  crystal: 2.7,
  willow: 5.5,
  reeds: 1.9,
  lilyPads: 0.2,
  loneTree: 6,
  bamboo: 4.2,
  cropRows: 0.8,
};

const FORM_RADIUS: Record<SampledKind, [min: number, max: number]> = {
  snowPeak: [3, 5.5],
  iceSpike: [1.6, 3],
  pine: [0.7, 1.4],
  drift: [1.4, 3.4],
  rock: [0.7, 1.8],
  palm: [0.6, 1.3],
  dune: [2.2, 4.6],
  mesa: [2.5, 4.8],
  cactus: [0.6, 1.2],
  hill: [2, 4],
  fieldHill: [2.6, 4.8],
  hedge: [1.4, 2.6],
  hayBale: [0.9, 1.5],
  orchardHill: [2.6, 4.8],
  fruitTree: [0.9, 1.5],
  autumnTree: [1.2, 2],
  mossMound: [1.8, 3.6],
  giantMushroom: [1.6, 3.2],
  crystal: [0.7, 1.6],
  willow: [1.5, 2.7],
  reeds: [0.9, 1.7],
  lilyPads: [1.0, 1.9],
  flowerHill: [2.5, 4.5],
  granitePeak: [2.8, 5],
  karst: [1.5, 3.4],
  bamboo: [0.8, 1.6],
  headland: [2.6, 4.8],
  seaStack: [0.7, 1.6],
  terrace: [2.5, 4.6],
  cropRows: [1.2, 2.2],
};

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

/** Back is toward negative x and negative z in the garden view. */
export function backness(x: number, z: number, outer: number): number {
  return clamp01(0.5 - (x + z) / (2 * Math.SQRT2 * outer));
}

export function gapFalloff(angle: number, gaps: RimGap[]): number {
  let falloff = 1;
  for (const [centre, halfWidth] of gaps) {
    const delta = angle - centre;
    const distance = Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta)));
    const t = clamp01((distance - halfWidth) / 0.25);
    falloff = Math.min(falloff, t * t * (3 - 2 * t));
  }
  return falloff;
}

export function inBelt(x: number, z: number, inner: number, rr: number, margin: number): boolean {
  // The inner and outer corner arcs share a centre. On a straight side only one axis contributes.
  const corner = inner - rr;
  const dx = Math.abs(x) - corner, dz = Math.abs(z) - corner;
  const distance = Math.hypot(Math.max(0, dx), Math.max(0, dz)) + Math.min(0, Math.max(dx, dz));
  return distance >= rr + margin && distance <= rr + RIM - margin;
}

function chooseKind(theme: string, back: number, pick: number): SampledKind | null {
  switch (theme) {
    case "snow":
      if (back <= 0.5) return "drift";
      if (pick < 0.4) return "snowPeak";
      if (pick < 0.66) return "iceSpike";
      if (pick < 0.76) return "pine";
      // The rest is a saddle between mountains.
      return pick < 0.88 ? "drift" : null;
    case "tropical":
      if (back <= 0.5 || pick >= 0.3) return null;
      return pick < 0.1 ? "palm" : "rock";
    case "oasis":
      if (pick < 0.07) return "cactus";
      return back > 0.5 && pick < 0.4 ? "mesa" : "dune";
    case "farm":
      if (pick < (back > 0.5 ? 0.5 : 0.28)) return "fieldHill";
      if (pick < 0.63) return "hedge";
      return pick < 0.82 ? "hayBale" : null;
    case "orchard":
      if (back > 0.5 && pick < 0.2) return "autumnTree";
      if (pick < 0.48) return "orchardHill";
      return pick < 0.8 ? "fruitTree" : null;
    case "fairy":
      if (back > 0.5 && pick < 0.28) return "giantMushroom";
      if (pick < 0.55) return "mossMound";
      return pick < 0.8 ? "crystal" : null;
    case "lake":
      if (back > 0.5 && pick < 0.23) return "willow";
      if (pick < 0.34) return "hill";
      if (pick < 0.56) return "reeds";
      return pick < 0.76 ? "lilyPads" : null;
    case "meadow":
      return pick < 0.62 ? "flowerHill" : null;
    case "camp":
      if (back > 0.5 && pick < 0.26) return "granitePeak";
      if (pick < (back > 0.5 ? 0.66 : 0.36)) return "pine";
      return pick < 0.8 ? "rock" : null;
    case "zen":
      if (back > 0.5 && pick < 0.22) return "karst";
      return pick < 0.68 ? "bamboo" : null;
    case "lighthouse":
      if (back > 0.5 && pick < 0.38) return "headland";
      return pick < 0.62 ? "seaStack" : null;
    case "greenhouse":
      if (pick < (back > 0.5 ? 0.56 : 0.22)) return "terrace";
      return pick < 0.8 ? "cropRows" : null;
    default:
      return back > 0.5 && pick < 0.12 ? "rock" : "hill";
  }
}

/** Walk the rounded-square mid-line at roughly three metres per sample. */
export function planRim(tid: string, inner: number, rr: number, theme: string, gaps: RimGap[]): RimForm[] {
  const rng = new RNG("rim:" + tid);
  const corner = inner - rr;
  const straight = 2 * corner;
  const midRadius = rr + RIM / 2;
  const quarterLength = straight + midRadius * Math.PI / 2;
  const samples = Math.max(1, Math.round(quarterLength / 3));
  const outer = inner + RIM;
  const water = WATER_THEMES.has(theme);
  const forms: RimForm[] = [];

  for (let q = 0; q < 4; q++) {
    const turn = q * Math.PI / 2;
    const cos = Math.cos(turn), sin = Math.sin(turn);
    for (let i = 0; i < samples; i++) {
      const distance = (i + 0.5) * quarterLength / samples;
      // Dry forms stay on level sand. Shore and water forms move out after choosing the kind.
      const radius = midRadius + (water ? rng.range(-4, -2) : rng.range(-2, 2));
      const arc = Math.max(0, (distance - straight) / midRadius);
      const localX = corner + radius * Math.cos(arc);
      const localZ = Math.min(distance, straight) - corner + radius * Math.sin(arc);
      let x = localX * cos - localZ * sin;
      let z = localX * sin + localZ * cos;
      const kind = chooseKind(theme, backness(x, z, outer), rng.f());
      if (kind === null) continue;
      // Sea stacks come in small clusters with open water between, not in a row.
      if (kind === "seaStack" && (i + q * 5) % 12 > 2) continue;
      const r = rng.range(...FORM_RADIUS[kind]);
      const rot = rng.f() * Math.PI * 2;
      if (water) {
        const band = bandOf(kind);
        if (band !== "land") {
          const across = band === "shore" ? WATER_SHORE : rng.range(0.73, 0.88);
          const shift = rr + RIM * across - radius;
          x += shift * Math.cos(turn + arc);
          z += shift * Math.sin(turn + arc);
        }
      }
      // Snow peaks vary: a few tall summits among low shoulders.
      const vary = kind === "snowPeak" ? (rng.f() < 0.3 ? 1 : 0.3 + 0.35 * rng.f()) : 1;
      // Meadow and orchard hills mix tall and low, and keep some height at the front.
      const soft = kind === "flowerHill" || kind === "orchardHill";
      const tall = soft ? (0.45 + 0.55 * backness(x, z, outer)) * (0.6 + 0.4 * rng.f()) : 0.35 + 0.65 * backness(x, z, outer);
      const h = FORM_HEIGHT[kind] * vary * tall * gapFalloff(Math.atan2(z, x), gaps);
      if (h > 0 && inBelt(x, z, inner, rr, r * 0.5)) forms.push({ kind, x, z, r, h, rot });
    }
  }
  // Crop plots never overlap a neighbouring form.
  const clear = theme === "greenhouse"
    ? forms.filter((f) => f.kind !== "cropRows" || forms.every((o) => o === f || Math.hypot(o.x - f.x, o.z - f.z) > f.r * 0.8 + o.r * 0.9))
    : forms;
  forms.splice(0, forms.length, ...clear);
  if (theme === "meadow" && forms.length > 0) {
    // Plant a single tree on the tallest hill clear of the crossings.
    const tallest = forms.reduce((best, form) => form.h > best.h ? form : best);
    tallest.kind = "loneTree";
    tallest.h *= FORM_HEIGHT.loneTree / FORM_HEIGHT.flowerHill;
  }
  return forms;
}
