/** The shape of a hub bridge between two islands that stand at different heights and bob. */
import * as THREE from "three";

/** The deck's height from one shore (t = 0, at yA) to the other (t = 1, at yB): a slope between the islands' heights, sagging. */
export const bridgeDeck = (yA: number, yB: number, sag: number) => (t: number) => yA + (yB - yA) * t - Math.sin(Math.PI * t) * sag;
/**
 * As the islands bob, a bridge leans with them: a shear that lifts a point by dA at the shore P0 ([x, z]) and by dB at
 * P1, in between by how far along it is. One matrix a frame, no new geometry.
 */
export function bridgeShear(P0: readonly number[], P1: readonly number[], dA: number, dB: number, m = new THREE.Matrix4()) {
  const [x0 = 0, z0 = 0] = P0, [x1 = 0, z1 = 0] = P1;
  const ex = x1 - x0, ez = z1 - z0, k = (dB - dA) / (ex * ex + ez * ez || 1);
  return m.set(1, 0, 0, 0, k * ex, 1, k * ez, dA - k * (ex * x0 + ez * z0), 0, 0, 1, 0, 0, 0, 0, 1);
}
