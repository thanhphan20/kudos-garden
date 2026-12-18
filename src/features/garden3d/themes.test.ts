import { describe, expect, it } from "vitest";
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

  it("gives the farm exactly the countryside it had before", () => {
    for (let ring = 1; ring <= 4; ring++) {
      for (const { a, b } of lotCells(ring + 1)) {
        const cell = Math.max(Math.abs(a), Math.abs(b));
        if (cell !== ring + 1) continue;
        expect(wildFeature(a, b, ring + 1, "farm")).toBe(legacyWildFeature(a, b, ring + 1));
      }
    }
  });

  it("only uses countryside features the scenery knows, for every theme", () => {
    for (const id of THEME_IDS) {
      for (const [first, second] of THEMES[id].sides) {
        expect(KNOWN_FEATURES).toContain(first);
        expect(KNOWN_FEATURES).toContain(second);
      }
      for (const { a, b } of lotCells(4)) {
        expect(KNOWN_FEATURES).toContain(wildFeature(a, b, 4, id));
      }
    }
  });

  it("falls back to the farm for anything unknown", () => {
    expect(themeOf("nope")).toBe("farm");
    expect(themeOf(undefined)).toBe("farm");
    expect(themeOf(3)).toBe("farm");
    expect(themeOf("snow")).toBe("snow");
  });
});
