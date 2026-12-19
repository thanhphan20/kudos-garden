import * as THREE from "three";
import { describe, expect, it, vi } from "vitest";
import { THEME_IDS } from "../themes";
import { bridgeDeck, bridgeShear } from "./bridge-lean";

describe("hub bridges between islands at different heights", () => {
  it("runs the deck from one island's height to the other's, sagging only in between", () => {
    const deck = bridgeDeck(0, 7.5, 1.2);
    expect(deck(0)).toBeCloseTo(0);
    expect(deck(1)).toBeCloseTo(7.5);
    expect(deck(0.5)).toBeCloseTo(3.75 - 1.2);
    expect(bridgeDeck(-6, 0, 0)(0)).toBeCloseTo(-6);
  });

  it("leans with both islands as they bob, each end by its own island", () => {
    const P0 = [3, -4], P1 = [-10, -20];
    const m = bridgeShear(P0, P1, 0.25, -0.4);
    const at = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(m);
    expect(at(P0[0]!, 1, P0[1]!).toArray().map((v) => +v.toFixed(6))).toEqual([3, 1.25, -4]);
    expect(at(P1[0]!, 6, P1[1]!).toArray().map((v) => +v.toFixed(6))).toEqual([-10, 5.6, -20]);
    // halfway along, and to one side of the deck: half of each
    const side = at((P0[0]! + P1[0]!) / 2 + 0.8, 2, (P0[1]! + P1[1]!) / 2 - 0.65);
    expect(side.y).toBeCloseTo(2 + (0.25 - 0.4) / 2);
  });
});

describe("themed hub bridges", () => {
  it("has a bridge and gate look for every theme, and no tiers by thank-yous", async () => {
    vi.stubGlobal("window", {});
    const scenery = await import("./scenery");
    for (const id of THEME_IDS) expect(scenery.BRIDGE_LOOK[id]).toMatchObject({ deck: expect.anything(), gate: expect.any(String) });
    expect("bridgeTier" in scenery).toBe(false);
  });
});
