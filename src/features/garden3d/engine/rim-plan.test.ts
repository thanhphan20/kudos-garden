import { describe, expect, it } from "vitest";
import { LOT } from "../layout";
import { backness, gapFalloff, inBelt, planRim, RIM_MAX_H, type RimGap } from "./rim-plan";

const themes = ["snow", "tropical", "oasis", "farm", "nonsense"] as const;
const cases = [1, 2, 3, 4].flatMap((ring) => themes.map((theme) => ({ ring, theme })));
const rr = 9.5;
const gaps: RimGap[] = [[0, 0.3], [Math.PI, 0.3]];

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
      const meanHeight = (side: typeof forms) => side.reduce((sum, form) => sum + form.h, 0) / side.length;
      expect(meanHeight(back)).toBeGreaterThan(meanHeight(front));
    }
    if (theme === "snow") expect(kinds).toEqual(expect.arrayContaining(["snowPeak", "iceSpike"]));
    if (theme === "tropical") expect(kinds.every((kind) => kind === "rock" || kind === "palm")).toBe(true);
    if (theme === "oasis") expect(kinds).toEqual(expect.arrayContaining(["dune", "mesa"]));
    if (theme === "farm" || theme === "nonsense") {
      expect(kinds.every((kind) => kind === "hill" || kind === "rock")).toBe(true);
    }
  });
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
