import { describe, expect, it } from "vitest";
import { LOT, PATH_W } from "./layout";
import { buildModel } from "./model";
import { countrysideReserved, FIELD_HALF, isField, lotLayout } from "./placement";
import { BANK_MARGIN, planRiver, TRACK_W } from "./river";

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

  it("clears the plaza, plot lots, signs, the farm, and the windmill", () => {
    const obstacles = island.lots.flatMap((lot) => {
      const x = lot.a * LOT, z = lot.b * LOT;
      if (isField(lot.feature)) return [{ x, z, hw: FIELD_HALF, hd: FIELD_HALF }];
      if (lot.kind === "plaza") return [{ x, z, hw: LOT / 2, hd: LOT / 2 }];
      if (lot.kind !== "plot") return [];
      const sign = lotLayout(lot.beds ?? 1).sign;
      return [{ x, z, hw: LOT / 2, hd: LOT / 2 }, { ...sign, x: x + sign.x, z: z + sign.z }];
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
    // The outermost east/west tracks run parallel to the channel. Its bends
    // must clear their entire width, including the approaches to the falls.
    for (const p of route.points) {
      expect(p.z + p.width + BANK_MARGIN).toBeLessThan(-span - TRACK_W / 2);
    }
    for (let k = -island.ring; k <= island.ring + 1; k++) {
      const x = (k - 0.5) * LOT;
      const bridge = route.bridges.find((b) => b.x === x)!;
      for (const offset of [-TRACK_W / 2, 0, TRACK_W / 2]) {
        const p = route.at(x + offset);
        expect(p.z - p.width - BANK_MARGIN).toBeGreaterThan(-route.trackEnd);
        expect(p.z + p.width + BANK_MARGIN).toBeLessThan(-span - PATH_W / 2);
        expect(bridge.start).toBeLessThan(p.z - p.width - BANK_MARGIN);
        expect(bridge.end).toBeGreaterThan(p.z + p.width + BANK_MARGIN);
        expect(route.blocked(p.x, p.z)).toBe(false);
        expect(route.deckHeight(p.x, p.z)).toBeGreaterThan(0.1);
      }
    }
    for (const p of route.points) {
      expect(route.blocked(p.x, p.z)).toBe(!route.onBridge(p.x, p.z));
    }
  });
});
