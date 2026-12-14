import type { BufferGeometry } from "three";
import { describe, expect, it, vi } from "vitest";
import { VIEW_F } from "./engine/shared";
import { BED_SPOTS, BED_W, LOT, lotCells } from "./layout";
import { buildModel } from "./model";
import { ROOM, countrysideReserved, lotLayout } from "./placement";
import { VIGNETTES, VIGNETTE_H, VIGNETTE_R, vignetteFor } from "./vignettes";

const meadow = (a: number, b: number) => ({ a, b, kind: "meadow" });
const GRID = lotCells(10); // 440 cells

describe("cell vignettes", () => {
  it("depends only on where the cell is", () => {
    const first = GRID.map(({ a, b }) => vignetteFor(meadow(a, b)));
    const again = [...GRID].reverse().map(({ a, b }) => vignetteFor(meadow(a, b)));
    expect(again.reverse()).toEqual(first);
  });

  it("leaves about one cell in four as plain lawn", () => {
    const calm = GRID.filter(({ a, b }) => !vignetteFor(meadow(a, b))).length / GRID.length;
    expect(calm).toBeGreaterThan(0.18);
    expect(calm).toBeLessThan(0.32);
  });

  it("uses every vignette, never the same one in neighbouring cells", () => {
    const used = new Set(GRID.map(({ a, b }) => vignetteFor(meadow(a, b))));
    for (const vignette of VIGNETTES) expect(used).toContain(vignette);
    for (const { a, b } of GRID) {
      const here = vignetteFor(meadow(a, b));
      if (!here) continue;
      for (const [da, db] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
        expect(vignetteFor(meadow(a + da!, b + db!)), `${a},${b}`).not.toBe(here);
      }
    }
  });

  it("goes on bare lawn only: no plots, square, countryside or pond lots", () => {
    for (const { a, b } of GRID) {
      for (const kind of ["plot", "plaza", "wild"]) expect(vignetteFor({ a, b, kind })).toBeNull();
      expect(vignetteFor({ ...meadow(a, b), pond: true })).toBeNull();
    }
  });

  it("decorates some of the empty lots of a real garden", () => {
    const members = Array.from({ length: 30 }, (_, i) => ({ id: `p${i}`, display_name: `P ${i}`, palette: ["#f2c14e"], hidden: false }));
    const lots = buildModel(members, [], 0).islands[0]!.lots;
    expect(lots.filter((lot) => vignetteFor(lot)).length).toBeGreaterThan(5);
  });
});

describe("vignette footprint", () => {
  it("stays off the paths round its cell", () => {
    expect(VIGNETTE_R).toBeLessThanOrEqual(ROOM - 1);
  });

  it.each([1, 2, 3, 4, 6])("keeps clear of the stream and windmill (%i rings of lots)", (ring) => {
    for (let seed = 0; seed < 20; seed++) {
      const reserved = countrysideReserved(`g${seed}`, ring + 1);
      for (const { a, b } of lotCells(ring)) {
        for (const c of reserved) expect(Math.hypot(c.x - a * LOT, c.z - b * LOT)).toBeGreaterThan(c.r + VIGNETTE_R);
      }
    }
  });

  it("never hides a neighbour's name sign or bed", () => {
    // walk from a point towards the camera: does it pass through the vignette's cylinder?
    const hidden = (x: number, y: number, z: number) => {
      for (let t = 0; y - VIEW_F.y * t <= VIGNETTE_H; t += 0.1) {
        if (Math.hypot(x - VIEW_F.x * t, z - VIEW_F.z * t) < VIGNETTE_R) return true;
      }
      return false;
    };
    for (let da = -1; da <= 1; da++) {
      for (let db = -1; db <= 1; db++) {
        if (!da && !db) continue;
        for (const beds of [1, 2, 3, 4]) {
          const { sign } = lotLayout(beds);
          // the board is 4.4 wide, across the picture, from 0.35 to 1.6 up
          for (const u of [-2.2, 0, 2.2]) {
            const x = da * LOT + sign.x + u * Math.SQRT1_2;
            const z = db * LOT + sign.z - u * Math.SQRT1_2;
            expect(hidden(x, 0.35, z), `sign at ${da},${db}, ${beds} beds`).toBe(false);
          }
          for (const [bx, bz] of BED_SPOTS[beds]!) {
            for (const [cx, cz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
              const x = da * LOT + bx! + (cx! * BED_W) / 2;
              const z = db * LOT + bz! + (cz! * BED_W) / 2;
              expect(hidden(x, 0.45, z), `bed at ${da},${db}, ${beds} beds`).toBe(false);
            }
          }
        }
      }
    }
  });
});

describe("vignette drawing", () => {
  it.each(VIGNETTES)("%s stays inside its cylinder", async (kind) => {
    // the engine asks the browser about motion and pointing as it loads
    vi.stubGlobal("window", { matchMedia: () => ({ matches: false }) });
    const { buildVignette } = await import("./engine/vignettes");
    let reach = 0;
    let top = 0;
    const note = (x: number, y: number, z: number) => {
      reach = Math.max(reach, Math.hypot(x, z));
      top = Math.max(top, y);
    };
    const notes = (points: ArrayLike<number>) => {
      for (let i = 0; i < points.length; i += 3) note(points[i]!, points[i + 1]!, points[i + 2]!);
    };
    // stands in for the island's three sheets, keeping only where things are
    const sheet = {
      addStatic: (geo: BufferGeometry) => notes(geo.getAttribute("position").array),
      stroke: (_tool: string, points: number[]) => notes(points),
      addWire: (points: number[][]) => notes(points.flat()),
    };
    buildVignette(kind, { S: sheet, P: sheet, Tr: sheet, block: () => {} }, 0, 0);
    expect(reach).toBeGreaterThan(1);
    expect(reach).toBeLessThanOrEqual(VIGNETTE_R);
    expect(top).toBeLessThanOrEqual(VIGNETTE_H);
  });
});
