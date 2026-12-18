import { buildGreenhouseLandmark } from "./greenhouse";
import { buildSnowLandmark } from "./snow";
import { buildZenLandmark } from "./zen";

export const LANDMARKS = { greenhouse: buildGreenhouseLandmark, snow: buildSnowLandmark, zen: buildZenLandmark };
