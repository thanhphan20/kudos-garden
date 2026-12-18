import { buildGreenhouseLandmark } from "./greenhouse";
import { buildSnowLandmark } from "./snow";
import { buildTropicalLandmark } from "./tropical";
import { buildZenLandmark } from "./zen";

export const LANDMARKS = {
  greenhouse: buildGreenhouseLandmark,
  snow: buildSnowLandmark,
  tropical: buildTropicalLandmark,
  zen: buildZenLandmark,
};
