import { islandHalf, LOT, PATH_W, WILD } from "./layout";

export const TRACK_W = 1.1;
export const WATER_Y = -0.13;
export const BANK_MARGIN = 0.16;
export const BRIDGE_HALF_WIDTH = PATH_W / 2 + 0.13;
export const BRIDGE_RISE = 0.13;
export const BRIDGE_PLANK = 0.085;
export const bridgeDeck = (t: number) => 0.031 + Math.sin(t * Math.PI) * BRIDGE_RISE;
export type RiverPoint = { x: number; z: number; width: number };
export type RiverBridge = { x: number; z: number; start: number; end: number };

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => {
  const k = Math.max(0, Math.min(1, t));
  return k * k * (3 - 2 * k);
};

/** Replace the east-west path immediately north of the plaza. The banks stay
 * inside the path easement until the last bridge, then widen in the countryside. */
export function planRiver(ring: number, wild = ring + WILD) {
  const half = islandHalf(wild - WILD);
  const corridor = -LOT / 2;
  const span = (ring + 0.5) * LOT;
  const trackEnd = half - 1.6 - (half - 1.6 - span) % 0.5;
  function section(x: number): RiverPoint {
    const outside = Math.max(0, Math.abs(x) - span - 1.2);
    const widening = smooth(outside / (half - span - 1.2));
    const bend = Math.sin(x * 0.42 + 0.6);
    return {
      x,
      z: corridor + mix(0.055 * bend, x > 0 ? 1.4 * Math.sin(x * 0.31) : 0.65 * Math.sin(x * 0.42), widening),
      width: mix(0.52, x > 0 ? 1.95 : 1.38, widening),
    };
  }
  const count = Math.ceil(half * 2 / 0.65);
  const points = Array.from({ length: count + 1 }, (_, i) => section(mix(-half, half, i / count)));
  // Use the same piecewise-linear section for geometry, path gaps and nav.
  function at(x: number): RiverPoint {
    const i = Math.min(count - 1, Math.max(0, Math.floor(((x + half) / (2 * half)) * count)));
    const a = points[i]!, b = points[i + 1]!;
    const t = Math.max(0, Math.min(1, (x - a.x) / (b.x - a.x)));
    return { x, z: mix(a.z, b.z, t), width: mix(a.width, b.width, t) };
  }
  const bridges: RiverBridge[] = Array.from({ length: 2 * ring + 2 }, (_, i) => {
    const x = (i - ring - 0.5) * LOT;
    const { z } = at(x);
    const left = x - BRIDGE_HALF_WIDTH, right = x + BRIDGE_HALF_WIDTH;
    const banks = [at(left), at(right), ...points.filter((p) => p.x > left && p.x < right)];
    return {
      x, z,
      start: Math.min(...banks.map((p) => p.z - p.width - BANK_MARGIN)) - 0.65,
      end: Math.max(...banks.map((p) => p.z + p.width + BANK_MARGIN)) + 0.65,
    };
  });
  const bridgeAt = (x: number, z: number) => bridges.find((b) =>
    Math.abs(x - b.x) <= BRIDGE_HALF_WIDTH - 0.25 && z >= b.start && z <= b.end);
  const onBridge = (x: number, z: number) => bridgeAt(x, z) !== undefined;
  function deckHeight(x: number, z: number) {
    const bridge = bridgeAt(x, z);
    return bridge ? bridgeDeck((z - bridge.start) / (bridge.end - bridge.start)) + BRIDGE_PLANK / 2 : 0;
  }
  function blocked(x: number, z: number, margin = 0.25) {
    const p = at(x);
    return Math.abs(z - p.z) < p.width + BANK_MARGIN + margin && !onBridge(x, z);
  }

  const millX = half - 5;
  const pool = at(-half + 3.2);
  const exit = points.at(-1)!;
  return {
    half, corridor, points, bridges, at, onBridge, deckHeight, blocked, trackEnd, exit,
    mill: { x: millX, z: at(millX).z - at(millX).width - 1.36, r: 1.4 },
    habitat: { x: pool.x, z: pool.z, a: 1.65, b: 0.92, dy: WATER_Y - 0.06 },
  };
}

export type RiverPlan = ReturnType<typeof planRiver>;
