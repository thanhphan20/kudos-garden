import { beforeAll, describe, expect, it, vi } from "vitest";
import type { KITS as Kits, SceneBuilder } from "./kits";
import type { Sheet as SheetT } from "../sheet";
import { emptyLights } from "../light-layout";
import { RNG } from "../rng";
import { THEMES } from "../../themes";

// The zen, snow, tropical and oasis kits: plenty of scenes, props and countryside features, a centrepiece, and
// every builder draws into a real sheet, inside the room it is given.
let KITS: typeof Kits;
let Sheet: typeof SheetT;
beforeAll(async () => {
  vi.stubGlobal("window", {});
  try {
    ({ KITS } = await import("./kits"));
    ({ Sheet } = await import("../sheet"));
  } finally {
    vi.unstubAllGlobals();
  }
});

const H = Math.SQRT1_2;
// The features the farm's scenery draws itself (engine/scenery.ts, the `f === ...` branches).
const GENERIC = ["pond", "woods", "orchard", "picnic", "flowers", "hives", "shed", "well", "fairy", "rocks"];

/** Runs a builder at (3, -2) and returns how far what it draws on S and Tr reaches from there, and its block count. */
function draw(name: string, build: SceneBuilder, extra: object = {}) {
  const S = new Sheet(`s:${name}`), P = new Sheet(`p:${name}`), Tr = new Sheet(`t:${name}`);
  const x = 3, z = -2, at = (u: number, v: number) => [x + (u + v) * H, z + (v - u) * H];
  let blocks = 0;
  expect(() => build({ S, P, Tr, x, z, at, block: () => blocks++, rng: new RNG(name), lights: emptyLights(), scale: 1, ...extra }), name).not.toThrow();
  const corners = [...S.corners(), ...Tr.corners()];
  expect(corners.length, name).toBeGreaterThan(0);
  const reach = Math.max(...corners.map(([cx, , cz]) => Math.max(Math.abs(cx! - x), Math.abs(cz! - z))));
  return { reach, blocks };
}

describe.each(["zen", "snow", "tropical", "oasis"] as const)("%s kit", (id) => {
  it("has 9+ scenes and a centre that draw without throwing", () => {
    const kit = KITS[id]!;
    expect(Object.keys(kit.scenes).length).toBeGreaterThanOrEqual(9);
    expect(kit.centre).toBeTypeOf("function");
    for (const [name, build] of Object.entries(kit.scenes)) {
      const { reach, blocks } = draw(name, build);
      expect(reach, name).toBeLessThan(3.3);
      expect(blocks, name).toBeGreaterThan(0);
    }
    for (const thanks of [0, 80]) {
      const T = new Sheet(`c:${id}:${thanks}`, { capacity: 8192 }) as SheetT & { glows: number[][] };
      T.glows = [];
      kit.centre!(T, { colour: "#e05a8a", thanks, g: 0.92 + 0.28 * Math.min(1, thanks / 60), rng: new RNG(id) });
      expect(T.corners().length).toBeGreaterThan(0);
      expect(() => T.finish()).not.toThrow();
    }
  });

  it("has 8+ small props that keep within a metre", () => {
    const props = KITS[id]!.props ?? [];
    expect(props.length).toBeGreaterThanOrEqual(8);
    props.forEach((build, i) => expect(draw(`${id}:prop${i}`, build).reach, `prop ${i}`).toBeLessThan(1.1));
  });

  it("has 3+ countryside features that fill their lot and stay inside it", () => {
    const features = KITS[id]!.features ?? {};
    expect(Object.keys(features).length).toBeGreaterThanOrEqual(3);
    for (const [name, build] of Object.entries(features)) {
      const { reach, blocks } = draw(name, build, { room: 5 });
      expect(reach, name).toBeLessThan(5.2);
      expect(reach, name).toBeGreaterThan(2.5);
      expect(blocks, name).toBeGreaterThan(0);
    }
  });

  it("only names features its kit or the scenery can draw in its sides", () => {
    const own = Object.keys(KITS[id]!.features ?? {});
    for (const list of THEMES[id].sides) for (const name of list) expect([...own, ...GENERIC], name).toContain(name);
    expect(THEMES[id].sides.flat().some((name) => own.includes(name))).toBe(true);
  });
});

it("gives the oasis its own full-size camp and dune features", () => {
  const kit = KITS.oasis!;
  expect(kit.features!.caravanCamp).not.toBe(kit.scenes.caravansary);
  expect(kit.features!.duneSea).not.toBe(kit.scenes.dunes);
});
