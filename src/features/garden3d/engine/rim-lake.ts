import type { RimTheme } from "./rim";
import { waterRingGround } from "./rim-water";

export const LAKE_RIM: RimTheme = {
  ground: waterRingGround({
    lawn: "#8fc0a0", sand: "#cfe0c0", shallows: "#9fd6e0", deep: "#5aa6c8", foam: "#ffffff",
  }),
  draw: {},
};
