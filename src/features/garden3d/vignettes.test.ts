import type { BufferGeometry, Object3D } from "three";
import { describe, expect, it, vi } from "vitest";
import { VIEW_F } from "./engine/shared";
import { BED_SPOTS, BED_W, LOT, lotCells } from "./layout";
import { buildModel } from "./model";
import { ROOM, countrysideReserved, lotLayout } from "./placement";
import {
  ACCENTS,
  SIDE_SCALES,
  VIGNETTES,
  VIGNETTE_BASE_R,
  VIGNETTE_H,
  VIGNETTE_LOW,
  VIGNETTE_R,
  VIGNETTE_SCALE,
  VIGNETTE_TALL_R,
  islandScenes,
  vignetteFor,
  wildVignetteFor,
} from "./vignettes";

const meadow = (a: number, b: number) => ({ a, b, kind: "meadow" });
const wild = (a: number, b: number, feature: string) => ({ a, b, kind: "wild", feature });
const GRID = lotCells(10); // 440 cells
const isAccent = (name: unknown) => (ACCENTS as readonly unknown[]).includes(name);

describe("cell vignettes", () => {
  it("depends only on where the cell is", () => {
    const first = GRID.map(({ a, b }) => vignetteFor(meadow(a, b)));
    const again = [...GRID].reverse().map(({ a, b }) => vignetteFor(meadow(a, b)));
    expect(again.reverse()).toEqual(first);
  });

  it("gives about one cell in seven just a small accent, never bare grass", () => {
    const all = GRID.map(({ a, b }) => vignetteFor(meadow(a, b)));
    expect(all).not.toContain(null);
    const calm = all.filter(isAccent).length / GRID.length;
    expect(calm).toBeGreaterThan(0.09);
    expect(calm).toBeLessThan(0.2);
    for (const accent of ACCENTS) expect(all).toContain(accent);
  });

  it("uses every vignette, never the same one in neighbouring cells", () => {
    const used = new Set(GRID.map(({ a, b }) => vignetteFor(meadow(a, b))));
    for (const vignette of VIGNETTES) expect(used).toContain(vignette);
    for (const { a, b } of GRID) {
      const here = vignetteFor(meadow(a, b));
      if (isAccent(here)) continue;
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

  it("puts a second scene on countryside lots that have no large prop", () => {
    for (const { a, b } of GRID) {
      for (const feature of ["pond", "woods", "orchard", "shed", "paddock", "farmyard", "corral"]) expect(wildVignetteFor(wild(a, b, feature))).toBeNull();
      for (const feature of ["picnic", "flowers", "hives", "well", "fairy", "rocks"]) expect(VIGNETTES).toContain(wildVignetteFor(wild(a, b, feature)));
      // no second picnic, and nothing a snail could take for its stone
      expect(["picnic", "bench"]).not.toContain(wildVignetteFor(wild(a, b, "picnic")));
      expect(wildVignetteFor(wild(a, b, "rocks"))).not.toBe("birdbath");
      expect(wildVignetteFor(meadow(a, b))).toBeNull();
    }
  });

  it("fills every countryside lot of a 12-person garden", () => {
    const members = Array.from({ length: 12 }, (_, i) => ({ id: `p${i}`, display_name: `P ${i}`, palette: ["#f2c14e"], hidden: false, island_id: "main" }));
    const lots = buildModel(members, [], 0).islands[0]!.lots;
    for (const lot of lots.filter((l) => l.kind === "wild")) {
      expect(["pond", "woods", "orchard", "shed", "paddock", "farmyard", "corral"].includes(lot.feature!) || !!wildVignetteFor(lot), lot.feature).toBe(true);
    }
    for (const lot of lots.filter((l) => l.kind === "meadow" && !l.pond)) expect(vignetteFor(lot)).not.toBeNull();
  });
});

describe("themed island scenes", () => {
  const SIX = ["a", "b", "c", "d", "e", "f"];
  const lawn = (ring: number) => lotCells(ring).map(({ a, b }) => meadow(a, b));
  const rows = (picks: Map<string, string>, ring: number) =>
    Array.from({ length: 2 * ring + 1 }, (_, i) => Array.from({ length: 2 * ring + 1 }, (_, j) => picks.get(`${j - ring},${i - ring}`) ?? ""));

  it.each([5, 6])("never repeats a neighbour, a row or a column, whatever the seed (%i scenes)", (n) => {
    const names = SIX.slice(0, n);
    for (let seed = 0; seed < 30; seed++) {
      const picks = islandScenes(lawn(4), names, `t${seed}`);
      for (const [key, here] of picks) {
        if (isAccent(here)) continue;
        const [a, b] = key.split(",").map(Number);
        for (const [da, db] of [[1, 0], [0, 1]]) expect(picks.get(`${a! + da!},${b! + db!}`), key).not.toBe(here);
      }
      const grid = rows(picks, 4), cols = grid[0]!.map((_, j) => grid.map((row) => row[j]).join());
      for (let i = 1; i < grid.length; i++) expect(grid[i]!.join()).not.toBe(grid[i - 1]!.join());
      for (let j = 1; j < cols.length; j++) expect(cols[j]).not.toBe(cols[j - 1]);
    }
  });

  it("uses every scene before any comes twice", () => {
    for (let seed = 0; seed < 30; seed++) {
      const counts = new Map<string, number>();
      for (const name of islandScenes(lawn(3), SIX, `t${seed}`).values()) if (!isAccent(name)) counts.set(name, (counts.get(name) ?? 0) + 1);
      expect(counts.size).toBe(SIX.length);
      const n = [...counts.values()];
      expect(Math.max(...n) - Math.min(...n)).toBeLessThanOrEqual(1);
    }
  });

  it("is the same every time for one island, and differs between islands of a theme", () => {
    const lots = lawn(3);
    expect(islandScenes([...lots].reverse(), SIX, "x")).toEqual(islandScenes(lots, SIX, "x"));
    expect([...islandScenes(lots, SIX, "x")].sort()).not.toEqual([...islandScenes(lots, SIX, "y")].sort());
  });

  it("skips ponds, plots and large countryside props, and keeps a side scene off what its prop rules out", () => {
    const picks = islandScenes(
      [{ ...meadow(0, 0), pond: true }, { a: 1, b: 0, kind: "plot" }, wild(2, 0, "woods"), wild(3, 0, "picnic"), wild(4, 0, "igloo")],
      ["picnic", "bench", "kite"],
      "s",
    );
    expect([...picks.keys()]).toEqual(["3,0", "4,0"]);
    expect(picks.get("3,0")).toBe("kite");
  });
});

// walk from a point towards the camera: does it pass through the cylinder standing at (cx, cz)?
function hidden(x: number, y: number, z: number, cx: number, cz: number, r: number, h: number) {
  for (let t = 0; y - VIEW_F.y * t <= h; t += 0.1) {
    if (Math.hypot(x - VIEW_F.x * t - cx, z - VIEW_F.z * t - cz) < r) return true;
  }
  return false;
}

/** No sign board or bed of a plot lot beside this cell is behind a scene of this size at (cx, cz). */
function expectNeighboursSeen(cx: number, cz: number, scale: number) {
  const k = scale / VIGNETTE_SCALE;
  // the low, wide part and the tall part in the middle of it
  const blocked = (x: number, y: number, z: number) =>
    hidden(x, y, z, cx, cz, VIGNETTE_R * k, VIGNETTE_LOW * k) || hidden(x, y, z, cx, cz, VIGNETTE_TALL_R * k, VIGNETTE_H * k);
  for (let da = -1; da <= 1; da++) {
    for (let db = -1; db <= 1; db++) {
      if (!da && !db) continue;
      for (const beds of [1, 2, 3, 4]) {
        const { sign } = lotLayout(beds);
        // the board is 4.4 wide, across the picture, from 0.35 to 1.6 up
        for (const u of [-2.2, 0, 2.2]) {
          const x = da * LOT + sign.x + u * Math.SQRT1_2;
          const z = db * LOT + sign.z - u * Math.SQRT1_2;
          expect(blocked(x, 0.35, z), `sign at ${da},${db}, ${beds} beds`).toBe(false);
        }
        for (const [bx, bz] of BED_SPOTS[beds]!) {
          for (const [ex, ez] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
            const x = da * LOT + bx! + (ex! * BED_W) / 2;
            const z = db * LOT + bz! + (ez! * BED_W) / 2;
            expect(blocked(x, 0.45, z), `bed at ${da},${db}, ${beds} beds`).toBe(false);
          }
        }
      }
    }
  }
}

describe("vignette footprint", () => {
  it("is big enough to read, and still off the paths round its cell", () => {
    expect(VIGNETTE_SCALE).toBeGreaterThanOrEqual(1.5);
    expect(VIGNETTE_R).toBeCloseTo(VIGNETTE_BASE_R * VIGNETTE_SCALE);
    expect(VIGNETTE_R).toBeLessThanOrEqual(ROOM - 1);
  });

  it.each([1, 2, 3, 4, 6])("keeps clear of the river and windmill (%i rings of lots)", (ring) => {
    for (let seed = 0; seed < 20; seed++) {
      const reserved = countrysideReserved(`g${seed}`, ring + 1);
      for (const { a, b } of lotCells(ring)) {
        expect(reserved.every((c) => Math.hypot(c.x - a * LOT, c.z - b * LOT) > c.r + VIGNETTE_R)).toBe(true);
      }
    }
  });

  it("never hides a neighbour's name sign or bed from the middle of a cell", () => {
    expectNeighboursSeen(0, 0, VIGNETTE_SCALE);
  });

  it.each(SIDE_SCALES)("never does from a corner of a countryside lot either (scale %s)", (scale) => {
    const e = ROOM - 0.25 - VIGNETTE_BASE_R * scale;
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      expectNeighboursSeen(sx! * e, sz! * e, scale);
    }
  });
});

describe("vignette drawing", () => {
  it.each([...VIGNETTES, ...ACCENTS])("%s stays inside its cylinder", async (kind) => {
    // the engine asks the browser about motion and pointing as it loads
    vi.stubGlobal("window", { matchMedia: () => ({ matches: false }) });
    const { buildVignette } = await import("./engine/vignettes");
    for (const [x, z] of [[0, 0], [40.2, -13.4], [-26.8, 53.6]]) {
      let reach = 0;
      let top = 0;
      let tall = 0;
      const note = (px: number, y: number, pz: number) => {
        reach = Math.max(reach, Math.hypot(px - x!, pz - z!));
        if (y > VIGNETTE_LOW) tall = Math.max(tall, Math.hypot(px - x!, pz - z!));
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
      buildVignette(kind, { S: sheet, P: sheet, Tr: sheet, block: () => {} }, x, z);
      expect(reach).toBeGreaterThan(2);
      expect(reach).toBeLessThanOrEqual(VIGNETTE_R);
      expect(top).toBeLessThanOrEqual(VIGNETTE_H);
      expect(tall).toBeLessThanOrEqual(VIGNETTE_TALL_R);
    }
  });
});

describe("a kit's props and countryside features", () => {
  it("draws them into the island's own sheets, clear of each other and the scenes", async () => {
    vi.stubGlobal("window", { matchMedia: () => ({ matches: false }) });
    const { buildScenery } = await import("./engine/scenery");
    const { KITS } = await import("./engine/themes/kits");
    const calls: { kind: string; x: number; z: number; room?: number }[] = [];
    const stub = (kind: string) => (ctx: { x: number; z: number; room?: number; block: (u: number, v: number, r: number) => void }) => {
      calls.push({ kind, x: ctx.x, z: ctx.z, room: ctx.room });
      ctx.block(0, 0, kind === "feature" ? 1.5 : 0.5);
    };
    const lots: { a: number; b: number; kind: string; feature?: string }[] = [
      { a: 0, b: 0, kind: "plaza" },
      ...lotCells(1).filter(({ a, b }) => a || b).map(({ a, b }) => meadow(a, b)),
      ...lotCells(2).filter(({ ring }) => ring === 2).map(({ a, b }, i) => wild(a, b, ["glade", "woods", "nowhere"][i % 3]!)),
    ];
    const meshes = (s: ReturnType<typeof buildScenery>) =>
      [s.main, s.plants, s.trees].reduce((n, sheet) => {
        let k = 0;
        (sheet as unknown as { group: Object3D }).group.traverse(() => k++);
        return n + k;
      }, 0);
    const saved = KITS.zen;
    try {
      KITS.zen = { scenes: { one: stub("scene"), two: stub("scene"), three: stub("scene") }, dressing: false };
      const plain = buildScenery(1, 2, lots, "t", null, null, true, "zen");
      calls.length = 0;
      KITS.zen = { ...KITS.zen, props: [stub("prop"), stub("prop2")], features: { glade: stub("feature") } };
      const dressed = buildScenery(1, 2, lots, "t", null, null, true, "zen");
      expect(meshes(dressed)).toBe(meshes(plain)); // no more draw calls

      const features = calls.filter((c) => c.kind === "feature");
      expect(features.length).toBeGreaterThan(0);
      expect(features.length).toBe(lots.filter((l) => l.feature === "glade").length);
      for (const f of features) expect(f.room).toBeGreaterThan(5);
      const props = calls.filter((c) => c.kind.startsWith("prop"));
      expect(new Set(props.map((c) => c.kind)).size).toBe(2);
      for (const { a, b } of lots.filter((l) => l.kind === "meadow")) {
        const [x, z] = [a * LOT, b * LOT];
        const here = props.filter((c) => Math.abs(c.x - x) < LOT / 2 && Math.abs(c.z - z) < LOT / 2);
        expect(here.length).toBeGreaterThanOrEqual(2);
        expect(here.length).toBeLessThanOrEqual(4);
        for (const c of here) expect(Math.hypot(c.x - x, c.z - z)).toBeGreaterThanOrEqual(VIGNETTE_R + 1);
      }
      // nothing overlaps: every prop is a metre clear of every other drawn thing
      for (const p of props) for (const q of calls) if (q !== p) expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThanOrEqual(q.kind === "feature" ? 2.5 : 2);
    } finally {
      KITS.zen = saved;
    }
  });
});
