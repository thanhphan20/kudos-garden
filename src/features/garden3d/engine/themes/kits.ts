/**
 * Each theme's own island dressing: the little scenes on its bare lawn cells (and beside its countryside props),
 * and the piece standing in the middle of its square. A theme with no kit keeps the farm's: the scenes in
 * ../vignettes and the great tree in buildCentre (../scenery).
 *
 * A scene builder gets the same context as the farm's (see BUILD in ../vignettes):
 *   { S, P, Tr, x, z, at, block, rng, lights, scale } — draw within VIGNETTE_BASE_R (3 m) of (x, z) at scale 1.
 * A centre builder draws into the square's own sheet T at the origin (the square's middle), within SQUARE_R of it:
 *   centre(T, { colour, thanks, g, rng }) — `thanks` is this month's count, `g` grows 0.92 → 1.2 with it.
 *   Push [x, y, z, r] into T.glows for anything that shines after dark.
 * A prop builder is a scene builder for one small thing (a lantern, a crate, a snowball pile): drawn within 1 m of
 *   (x, z) at scale 1. Props dress the free corners of lawn cells and countryside lots instead of the farm dressing.
 * A feature builder fills a whole countryside lot (like the farm's woods, pond or orchard): the same context as a
 *   scene, drawn within `room` (about 5 m) of (x, z). Its name goes in the theme's `sides` in ../../themes.
 */
import type { ThemeId } from "../../themes";
import { lighthouseKit } from "./lighthouse-kit";
import { greenhouseKit } from "./greenhouse-kit";
import { lakeKit } from "./lake-kit";
import { fairyKit } from "./fairy-kit";
import { orchardKit } from "./orchard-kit";
import { meadowKit } from "./meadow-kit";
import { campKit } from "./camp-kit";
import { OASIS_KIT } from "./oasis-kit";
import { SNOW_KIT } from "./snow-kit";
import { TROPICAL_KIT } from "./tropical-kit";
import { ZEN_KIT } from "./zen-kit";

/* eslint-disable @typescript-eslint/no-explicit-any */
export type SceneBuilder = (ctx: any) => void;
export type CentreBuilder = (T: any, ctx: { colour: string; thanks: number; g: number; rng: any }) => void;
export type Kit = {
  /** Scene name → builder. The names are what bare cells cycle through. */
  scenes: Record<string, SceneBuilder>;
  /** The square's centrepiece, in place of the farm's great tree. */
  centre?: CentreBuilder;
  /** false drops the farm dressing (stepping stones, fence run, bushes) round each scene. */
  dressing?: boolean;
  /** Small themed props scattered in the free corners of cells, in place of the farm dressing. */
  props?: SceneBuilder[];
  /** Countryside lot features by name, referenced from the theme's `sides`. */
  features?: Record<string, SceneBuilder>;
};

export const KITS: Partial<Record<ThemeId, Kit>> = {
  orchard: orchardKit, meadow: meadowKit, camp: campKit,
  lighthouse: lighthouseKit, greenhouse: greenhouseKit, lake: lakeKit, fairy: fairyKit,
  zen: ZEN_KIT,
  snow: SNOW_KIT,
  tropical: TROPICAL_KIT,
  oasis: OASIS_KIT,
};
