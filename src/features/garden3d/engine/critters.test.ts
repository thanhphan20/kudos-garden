import type * as Engine from "./critters";
import * as THREE from "three";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { buildModel } from "../model";
import { countrysideReserved, FIELD_HALF, FIELDS, isField } from "../placement";
import { clock } from "./moods";
import { LOT } from "../layout";

/* eslint-disable @typescript-eslint/no-explicit-any */
let engine: any;
beforeAll(async () => {
  vi.stubGlobal("window", {});
  engine = (await import("./critters")) as typeof Engine;
  vi.unstubAllGlobals();
});

const members = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ id: `m${i}`, display_name: `M ${i}`, palette: ["#d9623b"], hidden: false, island_id: "main" }));
const islandFor = (n: number) => buildModel(members(n), [], Date.now()).islands[0]!;

describe("the small farm", () => {
  it("updates hidden animals and rebuilds their pose and shadows when they reappear", () => {
    const nav = new engine.NavGrid(30);
    nav.each(() => 1);
    const critters = new engine.Critters(new THREE.Group());
    critters.populate({ half: 30, ponds: [], home: null }, nav, 2);
    const update = vi.spyOn(critters.list[0], "update");
    const paint = vi.spyOn(critters, "paint");
    const flush = vi.spyOn(critters.shadow, "flush");

    critters.visible = false;
    critters.update(0.05, 0.05, true);
    expect(update).toHaveBeenCalledTimes(1);
    expect(paint).not.toHaveBeenCalled();
    expect(flush).not.toHaveBeenCalled();

    critters.visible = true;
    critters.update(0.05, 0.1, true);
    expect(update).toHaveBeenCalledTimes(2);
    expect(paint).toHaveBeenCalledTimes(1);
    expect(flush).toHaveBeenCalledTimes(1);
    critters.dispose();
  });

  it("has one paddock, farmyard and corral, clear of the river and the windmill", () => {
    for (const n of [1, 10, 30, 60]) {
      const island = islandFor(n);
      const fields = island.lots.filter((lot) => isField(lot.feature));
      expect(fields.map((lot) => lot.feature).sort()).toEqual(["corral", "farmyard", "paddock"]);
      for (const lot of fields)
        for (const c of countrysideReserved(island.tid, island.wild)) {
          const dx = Math.max(0, Math.abs(c.x - lot.a * LOT) - FIELD_HALF),
            dz = Math.max(0, Math.abs(c.z - lot.b * LOT) - FIELD_HALF);
          expect(Math.hypot(dx, dz)).toBeGreaterThan(c.r);
        }
    }
  });

  it("keeps every animal where it belongs while they go about", () => {
    const island = islandFor(30);
    const nav = new engine.NavGrid(island.half);
    nav.each(() => 1);
    const fields = island.lots.filter((lot) => isField(lot.feature));
    for (const lot of fields)
      nav.box(lot.a * LOT - FIELD_HALF, lot.b * LOT - FIELD_HALF, lot.a * LOT + FIELD_HALF, lot.b * LOT + FIELD_HALF);
    const critters = new engine.Critters(new THREE.Group());
    critters.populate({ half: island.half, ponds: [], home: null }, nav, island.wild, false, 5, island.lots);

    const kinds = (kind: string) => critters.list.filter((c: any) => c.kind === kind);
    expect(new Set(kinds("cat").map((c: any) => c.look.coat))).toEqual(
      new Set(["tuxedo", "ginger", "tabby", "siamese"]),
    );
    expect(kinds("dog").filter((c: any) => c.look.pom)).toHaveLength(1);
    expect(kinds("sheep")).toHaveLength(5);
    expect(kinds("goat")).toHaveLength(3);
    expect(kinds("pig").length + kinds("piglet").length + kinds("cow").length).toBe(6);
    expect(new Set(kinds("horse").map((c: any) => c.look.name))).toEqual(new Set(["Conker", "Rusty", "Misty"]));
    expect(kinds("foal")).toHaveLength(1);

    const seen = new Set<string>(),
      strayed = new Set<string>();
    for (let step = 0; step < 12000; step++) {
      critters.update(0.05, step * 0.05, true);
      if (step % 10) continue;
      for (const c of critters.list) {
        seen.add(`${c.kind}:${c.mode}`);
        if (c.field?.kind === "corral")
          for (const o of Object.values(FIELDS.corral))
            if (Math.hypot(c.x - o.x, c.z - o.z) < o.r - 0.4) strayed.add(`${c.kind} in the furniture`);
        if (c.lapping) seen.add("horse:trot");
        if (c.field) {
          if (Math.max(Math.abs(c.x), Math.abs(c.z)) > FIELD_HALF - 0.3) strayed.add(c.kind);
        } else
          for (const lot of fields)
            if (Math.max(Math.abs(c.x - lot.a * LOT), Math.abs(c.z - lot.b * LOT)) < FIELD_HALF - 0.6) strayed.add(c.kind);
      }
    }
    expect([...strayed]).toEqual([]);
    for (const what of ["cat:sit", "cat:groom", "cat:stretch", "cat:loaf", "sheep:lie", "sheep:sniff", "goat:stand", "horse:sniff", "horse:trot", "horse:nose", "foal:sniff"])
      expect(seen).toContain(what);
  }, 60_000);
});

describe("after dark", () => {
  const parts = () => (parent: THREE.Object3D) => {
    const part = new THREE.Object3D();
    parent.add(part);
    return part;
  };
  const nav = { pick: () => [6, 0], route: () => [[0, 0], [6, 0]] };

  it.each(["horse", "foal"])("a resting %s keeps its legs under it and lowers its head", (kind) => {
    const animal = new engine.Critter(kind, {}, () => 0.5, parts);
    clock.night = true;
    try {
      animal.update(0.1, 0, nav, null, null, false);
      expect(animal.mode).toBe("doze");
      expect(animal.lie).toBe(0);
      expect(animal.legs.map((leg: THREE.Object3D) => leg.rotation.z)).toEqual([0, 0, 0, 0]);
      expect(animal.head.rotation.z).toBeLessThan(-0.4);
    } finally {
      clock.night = false;
    }
  });

  it.each(["sheep", "cat"])("a %s lies down where it is, and gets up in the morning", (kind) => {
    const animal = new engine.Critter(kind, {}, () => 0.5, parts);
    const run = (seconds: number) => {
      for (let t = 0; t < seconds; t += 0.1) animal.update(0.1, t, nav, null, null, true);
    };

    clock.night = true;
    run(30);
    expect(animal.x).toBe(0);
    expect(animal.lie).toBeCloseTo(1);

    clock.night = false;
    run(30);
    expect(animal.x).toBeGreaterThan(0);
  });
});
