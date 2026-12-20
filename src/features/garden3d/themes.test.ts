import { describe, expect, it, vi } from "vitest";
import { wildFeature } from "./model";
import { lotCells } from "./layout";
import { THEME_IDS, THEMES, themeOf } from "./themes";

// The features the scenery draws on the countryside (engine/scenery.ts, the `f === ...` branches).
const KNOWN_FEATURES = [
  "paddock", "farmyard", "flowers", "pond", "picnic", "orchard", "woods",
  "hives", "shed", "well", "fairy", "rocks",
];

// The hard-coded list the farm had before themes: the farm must still give exactly this.
function legacyWildFeature(a: number, b: number, ring: number) {
  if (b === ring && Math.abs(a) === ring) return a > 0 ? "paddock" : "farmyard";
  if (Math.abs(a) === ring && Math.abs(b) === ring) return "flowers";
  if (a === ring && b === 0) return "pond";
  if (b === ring && a === 0) return "picnic";
  if (a === -ring && b === 0) return "orchard";
  if (b === -ring && a === 0) return "woods";
  const side = a === ring ? 0 : b === ring ? 1 : a === -ring ? 2 : 3;
  const along = [b, -a, -b, a][side]!;
  const list = [["hives", "flowers"], ["shed", "well"], ["fairy", "woods"], ["pond", "rocks"]][side]!;
  return list[(Math.abs(along) + (along < 0 ? 1 : 0)) % list.length]!;
}

describe("island themes", () => {
  it("has all twelve themes, each with four sides", () => {
    expect(THEME_IDS).toHaveLength(12);
    for (const id of THEME_IDS) expect(THEMES[id].sides).toHaveLength(4);
  });

  it("gives non-farm islands their own cliffs and paths without the farm pond", () => {
    for (const id of THEME_IDS.filter((theme) => theme !== "farm")) {
      expect(THEMES[id].cliff, id).toHaveLength(6);
      expect(THEMES[id].path, id).toHaveLength(2);
      expect(THEMES[id].sides.flat(), id).not.toContain("pond");
    }
  });

  it("gives the farm exactly the countryside it had before", () => {
    for (let ring = 1; ring <= 4; ring++) {
      for (const { a, b } of lotCells(ring + 1)) {
        const cell = Math.max(Math.abs(a), Math.abs(b));
        if (cell !== ring + 1) continue;
        expect(wildFeature(a, b, ring + 1, "farm")).toBe(legacyWildFeature(a, b, ring + 1));
      }
    }
  }, 60_000);

  it("only uses countryside features the scenery or the theme's kit knows, for every theme", async () => {
    vi.stubGlobal("window", { matchMedia: () => ({ matches: false }) });
    const { KITS } = await import("./engine/themes/kits");
    for (const id of THEME_IDS) {
      const known = [...KNOWN_FEATURES, ...Object.keys(KITS[id]?.features ?? {})];
      for (const name of THEMES[id].sides.flat()) expect(known, id).toContain(name);
      for (const { a, b } of lotCells(4)) {
        expect(known, id).toContain(wildFeature(a, b, 4, id));
      }
    }
  }, 60_000);

  it.each(THEME_IDS)("builds scenery for the %s island", async (id) => {
    vi.stubGlobal("window", { matchMedia: () => ({ matches: false }) });
    const { buildScenery } = await import("./engine/scenery");
    const lots = lotCells(2).map(({ a, b, ring }) => ring === 0
      ? { a, b, kind: "plaza" }
      : ring === 1
        ? { a, b, kind: "meadow" }
        : { a, b, kind: "wild", feature: wildFeature(a, b, 2, id, `test:${id}`) });
    const scenery = buildScenery(1, 2, lots, `test:${id}`, null, null, true, id);
    const motion = (scenery as unknown as { motion: { dispose(): void } }).motion;
    expect(motion).toBeDefined();
    for (const name of ["main", "plants", "trees"] as const) scenery[name].dispose();
    motion.dispose();
  });

  it("deals out every feature of a long side, never the same twice in a row", () => {
    const sides = THEMES.zen.sides;
    try {
      THEMES.zen.sides = [["p", "q", "r", "s"], ["p", "q", "r"], ["p", "q", "r", "s", "t"], ["p", "q"]];
      const ring = 4;
      for (let side = 0; side < 4; side++) {
        const along = Array.from({ length: 2 * ring - 1 }, (_, i) => i - ring + 1);
        const cell = (t: number) => [[ring, t], [-t, ring], [-ring, -t], [t, -ring]][side]!;
        const got = along.map((t) => wildFeature(cell(t)[0]!, cell(t)[1]!, ring, "zen", "island"));
        expect(new Set(got)).toEqual(new Set(THEMES.zen.sides[side]));
        for (let i = 1; i < got.length; i++) expect(got[i]).not.toBe(got[i - 1]);
      }
    } finally {
      THEMES.zen.sides = sides;
    }
  });

  it("falls back to the farm for anything unknown", () => {
    expect(themeOf("nope")).toBe("farm");
    expect(themeOf(undefined)).toBe("farm");
    expect(themeOf(3)).toBe("farm");
    expect(themeOf("snow")).toBe("snow");
  });
});
