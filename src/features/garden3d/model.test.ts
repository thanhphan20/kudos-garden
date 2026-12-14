import { describe, expect, it } from "vitest";
import { randomFlower, type Flower } from "../../lib/ai/flower";
import type { GardenKudos, GardenMember } from "../garden2d/data";
import { BIG_KINDS, CENTRE_HEX, FLOWER_HEX, KINDS } from "./crayons";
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

const member = (i: number, hidden = false): GardenMember => ({ id: `m${i}`, display_name: `M${i}`, palette: [], hidden });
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
