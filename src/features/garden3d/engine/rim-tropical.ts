import { ball } from "./kit";
import type { RimTheme } from "./rim";
import { waterRingGround } from "./rim-water";
import { tree } from "./scenery";
import { colored } from "./styles";

const rockStyle = colored("#a8a08a", "#7f7866");

export const TROPICAL_RIM: RimTheme = {
  ground: waterRingGround({
    lawn: "#efd98f", sand: "#f4e1ae", shallows: "#9fe0d8", deep: "#58c7c9", foam: "#ffffff",
  }),
  draw: {
    rock: (sheet, _trees, { x, z, r, h, rot }) => {
      const height = Math.min(h, r * 0.9);
      sheet.addStatic(ball(r, { x, y: height * 0.25, z, sx: 0.85, sy: height * 0.75 / r, sz: 0.65, ry: rot }, 9, 6), rockStyle);
    },
    palm: (_sheet, trees, { x, z, h }, rng) => tree(trees, "palm", x, z, h / 4.4, rng),
  },
};
