import { describe, expect, it } from "vitest";
import { LOT, RIM } from "../layout";
import { backness, bandOf, gapFalloff, inBelt, planRim, RIM_MAX_H, WATER_THEMES, type RimGap } from "./rim-plan";

const themes = ["snow", "tropical", "oasis", "nonsense"] as const;
const rings = [1, 2, 3, 4];
const cases = rings.flatMap((ring) => themes.map((theme) => ({ ring, theme })));
// First entry is the tallest kind in each mix.
const themeKinds = {
  farm: ["fieldHill", "hedge", "hayBale"],
  orchard: ["orchardHill", "fruitTree", "autumnTree"],
  fairy: ["giantMushroom", "mossMound", "crystal"],
  lake: ["willow", "reeds", "lilyPads", "hill"],
  meadow: ["loneTree", "flowerHill"],
  camp: ["granitePeak", "pine", "rock"],
  zen: ["karst", "bamboo"],
  lighthouse: ["headland", "seaStack"],
  greenhouse: ["terrace", "cropRows"],
};
const newCases = rings.flatMap((ring) => Object.entries(themeKinds).map(([theme, allowed]) => ({ ring, theme, allowed })));
const rr = 9.5;
const gaps: RimGap[] = [[0, 0.3], [Math.PI, 0.3]];
const meanHeight = (forms: ReturnType<typeof planRim>) => forms.reduce((sum, form) => sum + form.h, 0) / forms.length;

describe("planRim", () => {
  it.each(cases)("plans $theme terrain for ring $ring", ({ ring, theme }) => {
    const inner = (ring + 1.5) * LOT + 2;
    const tid = `rim-${ring}-${theme}`;
    const forms = planRim(tid, inner, rr, theme, []);
    expect(forms).toEqual(planRim(tid, inner, rr, theme, []));
    expect(forms.length).toBeGreaterThan(0);

    const withGaps = planRim(tid, inner, rr, theme, gaps);
    for (const { x, z, r, h, kind } of [...forms, ...withGaps]) {
      expect(inBelt(x, z, inner, rr, r * 0.5)).toBe(true);
      const cap = RIM_MAX_H[kind as keyof typeof RIM_MAX_H];
      if (cap !== undefined) expect(h).toBeLessThanOrEqual(cap);
    }

    for (const { x, z, h } of withGaps) {
      const angle = Math.atan2(z, x);
      if (Math.abs(angle) <= 0.3 || Math.PI - Math.abs(angle) <= 0.3) {
        expect(h).toBeLessThanOrEqual(1);
      }
    }

    const kinds = forms.map((form) => form.kind);
    if (theme === "snow" || theme === "oasis") {
      const outer = inner + LOT;
      const back = forms.filter(({ x, z }) => backness(x, z, outer) > 0.5);
      const front = forms.filter(({ x, z }) => backness(x, z, outer) < 0.5);
      expect(meanHeight(back)).toBeGreaterThan(meanHeight(front));
    }
    if (theme === "snow") expect(kinds).toEqual(expect.arrayContaining(["snowPeak", "iceSpike"]));
    if (theme === "tropical") expect(kinds.every((kind) => kind === "rock" || kind === "palm")).toBe(true);
    if (theme === "oasis") expect(kinds).toEqual(expect.arrayContaining(["dune", "mesa"]));
    if (theme === "nonsense") {
      expect(kinds.every((kind) => kind === "hill" || kind === "rock")).toBe(true);
    }
  });

  it.each(newCases)("plans distinct $theme terrain for ring $ring", ({ ring, theme, allowed }) => {
    const inner = (ring + 1.5) * LOT + 2;
    const tid = `rim-${ring}-${theme}`;
    const forms = planRim(tid, inner, rr, theme, []);
    const withGaps = planRim(tid, inner, rr, theme, gaps);
    expect(forms.map(({ kind }) => kind)).toContain(allowed[0]);
    for (const { kind, x, z, h, r } of [...forms, ...withGaps]) {
      expect(allowed).toContain(kind);
      expect(inBelt(x, z, inner, rr, r * 0.5)).toBe(true);
      const cap = RIM_MAX_H[kind as keyof typeof RIM_MAX_H];
      if (cap !== undefined) expect(h).toBeLessThanOrEqual(cap);
    }
    if (["camp", "zen", "fairy"].includes(theme)) {
      const back = forms.filter(({ x, z }) => backness(x, z, inner + RIM) > 0.5);
      const front = forms.filter(({ x, z }) => backness(x, z, inner + RIM) < 0.5);
      expect(meanHeight(back)).toBeGreaterThan(meanHeight(front));
    }
  });

  it.each(rings.flatMap((ring) => ["lake", "lighthouse"].map((theme) => ({ ring, theme }))))(
    "places $theme forms in their bands for ring $ring", ({ ring, theme }) => {
      const inner = (ring + 1.5) * LOT + 2;
      const forms = planRim(`rim-${ring}-${theme}`, inner, rr, theme, []);
      const corner = inner - rr;
      expect(WATER_THEMES.has(theme)).toBe(true);
      expect(forms.some(({ kind }) => bandOf(kind) === "water")).toBe(true);
      expect(forms.some(({ kind }) => bandOf(kind) === "land")).toBe(true);
      for (const { kind, x, z } of forms) {
        const depth = Math.hypot(Math.max(0, Math.abs(x) - corner), Math.max(0, Math.abs(z) - corner)) - rr;
        const band = bandOf(kind);
        if (band === "water") expect(depth).toBeGreaterThanOrEqual(RIM * 0.65);
        if (band === "land") expect(depth).toBeLessThanOrEqual(RIM * 0.6);
        if (band === "shore") expect(depth / RIM).toBeCloseTo(0.65, 1);
      }
    },
  );
});

describe("gapFalloff", () => {
  it("wraps angles and eases from the edge of the gap", () => {
    expect(gapFalloff(-Math.PI + 0.2, gaps)).toBe(0);
    expect(gapFalloff(0.3625, gaps)).toBeCloseTo(0.15625);
    expect(gapFalloff(0.425, gaps)).toBeCloseTo(0.5);
    expect(gapFalloff(0.55, gaps)).toBe(1);
  });
});

describe("inBelt", () => {
  it("applies the margin at the straight sides and rounded corners", () => {
    const inner = 35.5;
    const corner = inner - rr;
    expect(inBelt(inner + 1, corner, inner, rr, 2)).toBe(false);
    expect(inBelt(inner + 2, corner, inner, rr, 2)).toBe(true);
    expect(inBelt(inner + LOT - 1, corner, inner, rr, 2)).toBe(false);
    const diagonal = corner + (rr + LOT / 2) * Math.SQRT1_2;
    expect(inBelt(diagonal, diagonal, inner, rr, 2)).toBe(true);
    expect(inBelt(inner + LOT - 1, inner + LOT - 1, inner, rr, 0)).toBe(false);
    expect(inBelt(0, 0, inner, 0, 0)).toBe(false);
  });
});
