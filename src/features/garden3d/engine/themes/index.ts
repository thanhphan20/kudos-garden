import { buildGreenhouseLandmark } from "./greenhouse";
import { buildOasisLandmark } from "./oasis";
import { buildSnowLandmark } from "./snow";
import { buildTropicalLandmark } from "./tropical";
import { buildZenLandmark } from "./zen";

export const LANDMARKS = {
  greenhouse: buildGreenhouseLandmark,
  oasis: buildOasisLandmark,
  snow: buildSnowLandmark,
  tropical: buildTropicalLandmark,
  zen: buildZenLandmark,
};
