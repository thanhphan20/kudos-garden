import type { RimTheme } from "./rim";
import { waterRingGround } from "./rim-water";

export const LIGHTHOUSE_RIM: RimTheme = {
  ground: waterRingGround({
    lawn: "#8fa6a0", sand: "#b9b9af", shallows: "#5f95b8", deep: "#2f6f9e", foam: "#ffffff",
  }),
  draw: {},
};
