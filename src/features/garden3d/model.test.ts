import { describe, expect, it } from "vitest";
import { randomFlower, type Flower } from "../../lib/ai/flower";
import type { GardenKudos, GardenMember } from "../garden2d/data";
import { BIG_KINDS, CENTRE_HEX, FLOWER_HEX, KINDS } from "./crayons";
import type { GardenIsland } from "../garden2d/data";
import { buildModel, flowerSpec } from "./model";

const daisy: Flower = {
  species: "daisy",
  petals: 12,
  petalShape: "round",
  colors: ["#f46c48", "#ffffff"],
  height: 0.8,
  center: "dotted",
  seed: 1,
};
const spec = (change: Partial<Flower> = {}) => flowerSpec({ ...daisy, ...change })!;

describe("flowerSpec", () => {
  it("skips JSON that is not a flower", () => {
    for (const bad of [null, 3, "daisy", {}, { ...daisy, petals: 999 }, { ...daisy, colors: ["red"] }]) {
      expect(flowerSpec(bad)).toBeNull();
    }
  });

  it("maps colours to the nearest crayon and height to three sizes", () => {
    expect(spec()).toMatchObject({ petal: "coral", accent: "white" });
    expect(spec({ colors: ["#000000"] }).accent).toBe(spec({ colors: ["#000000"] }).petal);
    expect([0.3, 0.9, 1.5].map((height) => spec({ height }).height)).toEqual([1, 2, 3]);
  });

  it("makes sunflowers and beanstalks of exactly those species", () => {
    for (let seed = 0; seed < 200; seed++) {
      expect(spec({ species: "sunflower", seed }).kind).toBe("sunflower");
      expect(spec({ species: "beanstalk", seed }).kind).toBe("beanstalk");
      expect(BIG_KINDS).not.toContain(spec({ species: "poppy", seed }).kind);
    }
  });

  it("only ever asks for plants and crayons the builders have", () => {
    const kinds = new Set<string>();
    for (let seed = 0; seed < 2000; seed++) {
      const s = flowerSpec(randomFlower({ seed, kind: seed % 9 ? "thanks" : "shout" }))!;
      expect([...KINDS, ...BIG_KINDS]).toContain(s.kind);
      expect(Object.keys(FLOWER_HEX)).toContain(s.petal);
      expect(Object.keys(CENTRE_HEX)).toContain(s.center);
      kinds.add(s.kind);
    }
    expect(kinds).toContain("pumpkin");
    expect(spec()).toEqual(spec());
  });
});

const member = (i: number, hidden = false, island = "main"): GardenMember => ({ id: `m${i}`, display_name: `M${i}`, palette: [], hidden, island_id: island });
const kudos = (i: number, to: string, flower: unknown = daisy): GardenKudos => ({
  id: `k${i}`,
  to_member: to,
  from_member: "m9",
  note: null,
  flower,
  created_at: new Date(Date.UTC(2026, 0, 1, i)).toISOString(),
});

describe("buildModel", () => {
  const members = [member(0), member(1, true), member(2)];
  const rows = [kudos(0, "m0"), kudos(1, "m1"), kudos(2, "m0", { nope: 1 }), kudos(3, "m2"), kudos(4, "ghost")];
  const model = buildModel(members, rows, Date.UTC(2026, 0, 2));

  it("leaves a hidden member's lot as lawn without moving anyone", () => {
    expect(model.plots.map((p) => p.pid)).toEqual(["m0", "m2"]);
    const shown = buildModel(members.map((m) => ({ ...m, hidden: false })), rows, 0);
    expect(model.plots[1]).toMatchObject({ a: shown.plots[2]!.a, b: shown.plots[2]!.b });
    expect(model.islands[0]!.lots.filter((l) => l.kind === "plot")).toHaveLength(2);
  });

  it("skips invalid flowers and flowers for people who have no plot", () => {
    expect(model.flowers.map((f) => f.id)).toEqual(["k0", "k3"]);
  });

  it("keeps the newest when a patch overflows", () => {
    const many = Array.from({ length: 200 }, (_, i) => kudos(i, "m0"));
    const ids = buildModel([member(0)], many, Date.UTC(2026, 2, 1)).flowers.map((f) => f.id);
    expect(ids).toHaveLength(144);
    expect(ids).toContain("k199");
    expect(ids).not.toContain("k0");
  });
});

const island = (id: string, name = id): GardenIsland => ({
  id,
  name,
  colour: "#123456",
  theme: "farm",
  created_at: new Date(Date.UTC(2026, 0, 1, 0, id.charCodeAt(0))).toISOString(),
});

describe("buildModel with islands", () => {
  const now = Date.UTC(2026, 0, 2);

  it("draws one island exactly as before", () => {
    const members = [member(0), member(1, true), member(2)];
    const rows = [kudos(0, "m0"), kudos(1, "m1"), kudos(3, "m2")];
    const old = buildModel(members, rows, now);
    const one = buildModel(members, rows, now, [island("A", "Ours")]);
    expect(one.islands).toHaveLength(1);
    expect(one.islands[0]).toMatchObject({ tid: "main", ox: 0, oz: 0, ring: old.islands[0]!.ring, wild: old.islands[0]!.wild });
    expect(one.plots).toEqual(old.plots);
    expect(one.flowers).toEqual(old.flowers);
    expect(one.islands[0]!.lots).toEqual(old.islands[0]!.lots);
    expect(one.bridges).toEqual([]);
  });

  it("puts each team's plots and flowers on its own island; the first island is main at the origin", () => {
    const members = [member(0, false, "A"), member(1, false, "A"), member(2, false, "B"), member(3, false, "B"), member(4, false, "C"), member(5, false, "C")];
    const rows = [kudos(0, "m0"), kudos(1, "m1"), kudos(2, "m2"), kudos(3, "m4")];
    const model = buildModel(members, rows, now, [island("A"), island("B"), island("C")]);
    expect(model.islands.map((I) => I.tid)).toEqual(["main", "B", "C"]);
    expect(model.islands[0]).toMatchObject({ ox: 0, oz: 0 });
    expect(model.islands[1]!.oz).toBeLessThan(0);
    expect(model.plots.find((p) => p.pid === "m2")!.tid).toBe("B");
    expect(model.plots.find((p) => p.pid === "m4")!.tid).toBe("C");
    expect(model.flowers.find((f) => f.pid === "m2")!.tid).toBe("B");
    expect(model.isle.get("B")).toBe(model.islands[1]);
  });

  it("counts thank-yous both ways between two islands as one bridge", () => {
    const members = [member(0, false, "A"), member(1, false, "B")];
    const rows = [
      ...Array.from({ length: 7 }, (_, i) => ({ ...kudos(i, "m1"), from_member: "m0" })),
      { ...kudos(10, "m0"), from_member: "m1" },
      { ...kudos(11, "m0"), from_member: "m1" },
    ];
    const model = buildModel(members, rows, now, [island("A"), island("B")]);
    expect(model.bridges).toEqual([{ a: "main", b: "B", n: 9 }]);
  });

  it("keeps the small farm (paddock, farmyard, corral) to farm islands, and gives others their theme's cliff", () => {
    const members = [member(0, false, "A"), member(1, false, "B")];
    const model = buildModel(members, [], now, [island("A"), { ...island("B"), theme: "snow" }]);
    const features = (tid: string) => model.isle.get(tid)!.lots.map((l) => l.feature);
    expect(features("main")).toEqual(expect.arrayContaining(["paddock", "farmyard", "corral"]));
    for (const farmOnly of ["paddock", "farmyard", "corral"]) expect(features("B")).not.toContain(farmOnly);
    expect(model.isle.get("main")!.cliff).toBeNull();
    expect(model.isle.get("B")!.cliff).toHaveLength(6);
  });

  it("hangs every other island on one bridge to the main one, counting all its thank-yous", () => {
    const members = [member(0, false, "A"), member(1, false, "B"), member(2, false, "C"), member(3, false, "D")];
    const rows = [
      ...Array.from({ length: 3 }, (_, i) => ({ ...kudos(i, "m2"), from_member: "m1" })),
      { ...kudos(10, "m0"), from_member: "m1" },
      { ...kudos(11, "m1"), from_member: "m1" },
    ];
    const model = buildModel(members, rows, now, [island("A"), island("B"), island("C"), island("D")]);
    expect(model.bridges).toEqual([
      { a: "main", b: "B", n: 4 },
      { a: "main", b: "C", n: 3 },
      { a: "main", b: "D", n: 0 },
    ]);
  });

  it("does not draw an island with no members, but always draws the main one", () => {
    const members = [member(0, false, "A")];
    const model = buildModel(members, [], now, [island("A"), island("B")]);
    expect(model.islands.map((I) => I.tid)).toEqual(["main"]);
    const empty = buildModel([], [], now, [island("A")]);
    expect(empty.islands.map((I) => I.tid)).toEqual(["main"]);
  });

  it("leaves out kudos to or from anyone not among the members", () => {
    const members = [member(0, false, "A"), member(1, false, "B")];
    const rows = [{ ...kudos(0, "m1"), from_member: "m0" }, { ...kudos(1, "ghost"), from_member: "m0" }, { ...kudos(2, "m0"), from_member: "gone" }];
    const model = buildModel(members, rows, now, [island("A"), island("B")]);
    expect(model.bridges).toEqual([{ a: "main", b: "B", n: 1 }]);
  });
});
