import { RIM } from "../layout";
import { RNG } from "./rng";

export type RimKind = "snowPeak" | "iceSpike" | "pine" | "drift" | "rock" | "palm" | "dune" | "mesa" | "cactus" | "hill";
export type RimForm = { kind: RimKind; x: number; z: number; r: number; h: number; rot: number };
export type RimGap = [angle: number, halfWidth: number];

export const RIM_MAX_H: Record<"snowPeak" | "iceSpike" | "mesa" | "dune" | "rock" | "hill", number> = {
  snowPeak: 18,
  iceSpike: 12,
  mesa: 10,
  dune: 6,
  rock: 4,
  hill: 3,
};

const FORM_HEIGHT: Record<RimKind, number> = {
  ...RIM_MAX_H,
  pine: 5,
  drift: 1.4,
  palm: 4,
  cactus: 3,
};

const FORM_RADIUS: Record<RimKind, [min: number, max: number]> = {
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

function chooseKind(theme: string, back: number, pick: number): RimKind | null {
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
  const forms: RimForm[] = [];

  for (let q = 0; q < 4; q++) {
    const turn = q * Math.PI / 2;
    const cos = Math.cos(turn), sin = Math.sin(turn);
    for (let i = 0; i < samples; i++) {
      const distance = (i + 0.5) * quarterLength / samples;
      // Move tropical props toward the lawn, where the beach is still dry.
      const radius = midRadius + (theme === "tropical" ? rng.range(-4, -2) : rng.range(-2, 2));
      const arc = Math.max(0, (distance - straight) / midRadius);
      const localX = corner + radius * Math.cos(arc);
      const localZ = Math.min(distance, straight) - corner + radius * Math.sin(arc);
      const x = localX * cos - localZ * sin;
      const z = localX * sin + localZ * cos;
      const back = backness(x, z, outer);
      const kind = chooseKind(theme, back, rng.f());
      if (kind === null) continue;
      const r = rng.range(...FORM_RADIUS[kind]);
      const rot = rng.f() * Math.PI * 2;
      // Snow peaks vary: a few tall summits among low shoulders.
      const vary = kind === "snowPeak" ? (rng.f() < 0.3 ? 1 : 0.3 + 0.35 * rng.f()) : 1;
      const h = FORM_HEIGHT[kind] * vary * (0.35 + 0.65 * back) * gapFalloff(Math.atan2(z, x), gaps);
      if (h > 0 && inBelt(x, z, inner, rr, r * 0.5)) forms.push({ kind, x, z, r, h, rot });
    }
  }
  return forms;
}
