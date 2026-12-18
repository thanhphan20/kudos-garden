/**
 * Landmarks for the island themes, by theme id. A landmark stands where the windmill does, and is built by
 * `build(seed, wild)`. A theme with no entry here keeps the windmill. Each landmark is added on its own line.
 */
import type * as THREE from "three";
import type { Sheet } from "../sheet";

export type Landmark = {
  group: THREE.Group;
  sheets: Sheet[];
  /** Lights that shine after dark: [x, y, z, radius, strength?] in island space. */
  glows: [number, number, number, number, number?][];
  /** Where animals cannot walk: [x, z, r] in island space. */
  blocks: [number, number, number][];
  /** Moves what moves, and only when there is motion (not `calm`). */
  update(dt: number, t: number, calm: boolean): void;
  /** Frees what the sheets do not: the sheets themselves are disposed by the island. */
  dispose(): void;
};

import { buildGreenhouseLandmark } from "./greenhouse";
import { buildLighthouseLandmark } from "./lighthouse";
import { buildOasisLandmark } from "./oasis";
import { buildSnowLandmark } from "./snow";
import { buildTropicalLandmark } from "./tropical";
import { buildZenLandmark } from "./zen";

export const LANDMARKS: Record<string, (seed: string, wild: number) => Landmark> = {
  greenhouse: buildGreenhouseLandmark,
  lighthouse: buildLighthouseLandmark,
  oasis: buildOasisLandmark,
  snow: buildSnowLandmark,
  tropical: buildTropicalLandmark,
  zen: buildZenLandmark,
};
