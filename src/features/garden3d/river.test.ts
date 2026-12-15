import { afterAll, describe, expect, it, vi } from "vitest";
import { LOT, PATH_W } from "./layout";
import { buildModel } from "./model";
import { countrysideReserved, FIELD_HALF, isField, lotLayout, ROOM } from "./placement";
import { BANK_MARGIN, planRiver } from "./river";
import { NavGrid } from "./engine/critters";

// The critter module reads motion preferences when imported. The grid itself
// runs without a renderer or DOM.
vi.hoisted(() => vi.stubGlobal("window", {}));
afterAll(() => vi.unstubAllGlobals());

const members = (count: number) => Array.from({ length: count }, (_, i) => ({
  id: `member-${i}`, display_name: `Member ${i}`, palette: ["#d9623b"], hidden: false,
}));

describe.each([1, 12, 30, 60])("river with %i members", (count) => {
  const island = buildModel(members(count), [], 0).islands[0]!;
  const route = planRiver(island.ring, island.wild);

  it("flows continuously from the west face to the east face", () => {
    expect(route.points).toEqual(planRiver(island.ring, island.wild).points);
    expect(route.points[0]!.x).toBe(-island.half);
    expect(route.exit.x).toBe(island.half);
    for (const point of route.points) {
      // Check the rounded perimeter, with the full span of the banks.
      const corner = island.half - 9.5;
      const dx = Math.max(0, Math.abs(point.x) - corner);
      const dz = Math.max(0, Math.abs(point.z) + point.width + BANK_MARGIN - corner);
      expect(Math.hypot(dx, dz)).toBeLessThanOrEqual(9.5 + 1e-6);
    }
    for (const [i, p] of route.points.slice(1).entries()) {
      const previous = route.points[i]!;
      expect(p.x).toBeGreaterThan(previous.x);
      expect(Math.hypot(p.x - previous.x, p.z - previous.z)).toBeLessThan(1.5);
    }
  });

  it("passes beside the plaza, clearing the plot interiors, every sign, the fields and the windmill", () => {
    expect(route.corridor).toBe(-LOT / 2);
    expect(Math.abs(route.at(0).z - route.corridor)).toBeLessThan(PATH_W / 2);
    expect(route.exit.width).toBeGreaterThan(route.at(0).width);
    const obstacles = island.lots.flatMap((lot) => {
      const x = lot.a * LOT, z = lot.b * LOT;
      if (isField(lot.feature)) return [{ x, z, hw: FIELD_HALF, hd: FIELD_HALF }];
      if (lot.kind === "plaza") return [{ x, z, hw: ROOM, hd: ROOM }];
      if (lot.kind !== "plot") return [];
      const signs = [1, 2, 3, 4].map((beds) => {
        const sign = lotLayout(beds).sign;
        return { ...sign, x: x + sign.x, z: z + sign.z };
      });
      return [{ x, z, hw: ROOM, hd: ROOM }, ...signs];
    });
    const mill = countrysideReserved(island.tid, island.wild).at(-1)!;
    obstacles.push({ x: mill.x, z: mill.z, hw: mill.r, hd: mill.r });
    for (const q of obstacles) {
      const sections = [route.at(q.x - q.hw), route.at(q.x + q.hw),
        ...route.points.filter(({ x }) => Math.abs(x - q.x) <= q.hw)];
      for (const p of sections) expect(Math.abs(p.z - q.z)).toBeGreaterThan(q.hd + p.width + BANK_MARGIN);
    }
  });

  it("has a walkable bridge at every path crossing and blocks the channel elsewhere", () => {
    const span = (island.ring + 0.5) * LOT;
    expect(route.bridges).toHaveLength(2 * island.ring + 2);
    const lines = Array.from({ length: 2 * island.ring + 2 }, (_, i) => (i - island.ring - 0.5) * LOT);
    const longitudinal = lines.filter((z) => z !== route.corridor);
    const nav = new NavGrid(route.half);
    nav.each((x: number, z: number) => {
      if (route.blocked(x, z)) return 0;
      if (route.onBridge(x, z) || lines.some((line) => Math.abs(x - line) < PATH_W / 2) ||
        longitudinal.some((line) => Math.abs(z - line) < PATH_W / 2)) return 2;
      return 1;
    });
    for (let k = -island.ring; k <= island.ring + 1; k++) {
      const x = (k - 0.5) * LOT;
      const bridge = route.bridges.find((b) => b.x === x)!;
      for (const offset of [-0.5, 0, 0.5]) {
        const p = route.at(x + offset);
        expect(bridge.start).toBeLessThan(p.z - p.width - BANK_MARGIN);
        expect(bridge.end).toBeGreaterThan(p.z + p.width + BANK_MARGIN);
        expect(route.blocked(p.x, p.z)).toBe(false);
        expect(route.deckHeight(p.x, p.z)).toBeGreaterThan(0.1);
      }
      expect(nav.route(x, -span, x, span, [0, 3, 1], 2)).not.toBeNull();
    }
    for (const p of route.points) {
      expect(route.blocked(p.x, p.z)).toBe(!route.onBridge(p.x, p.z));
      if (Math.abs(p.x) <= span) {
        expect(Math.abs(p.z - route.corridor) + p.width + BANK_MARGIN).toBeLessThan(PATH_W / 2);
      }
    }
    expect(nav.route(0, route.corridor - LOT, 0, route.corridor + LOT, [0, 3, 1], 2)).not.toBeNull();
    expect(nav.sight(0, route.corridor - 2, 0, route.corridor + 2)).toBe(false);
  });
});
