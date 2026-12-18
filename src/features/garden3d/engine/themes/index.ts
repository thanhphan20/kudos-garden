import { buildGreenhouseLandmark } from "./greenhouse";
import { buildLighthouseLandmark } from "./lighthouse";
import { buildOasisLandmark } from "./oasis";
import { buildSnowLandmark } from "./snow";
import { buildTropicalLandmark } from "./tropical";
import { buildZenLandmark } from "./zen";

export const LANDMARKS = {
  greenhouse: buildGreenhouseLandmark,
  lighthouse: buildLighthouseLandmark,
  oasis: buildOasisLandmark,
  snow: buildSnowLandmark,
  tropical: buildTropicalLandmark,
  zen: buildZenLandmark,
};
