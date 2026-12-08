import { DISPLACEMENT_FEET, wardDirectionCount } from "./elementalLaws";
import { hexWidth, wardHexBoundary } from "./hexGrid";
import { manifestationHexes } from "./spellGeometry";
import { sigilFootprint } from "./sigilFootprint";
import type { ApertureConservation } from "./aperture";

const WARD_HEIGHT_FEET = 5;
const FEET_PER_EDGE = DISPLACEMENT_FEET / hexWidth;

type ChanneledBarrier = {
  originalLengthFeet: number;
  heightFeet: number;
  lengthFeet: number;
  areaSquareFeet: number;
};

export function wardBoundary(spread: number, aperture: number, mode: ApertureConservation) {
  if (spread < 0) return undefined;

  const { hexCount } = sigilFootprint(spread, "ward");
  const cells = manifestationHexes(hexCount, 360);
  const natural = wardHexBoundary(cells, 6);
  const originalLength = natural.length - 1;
  const sides = wardDirectionCount(aperture);
  const unrestricted = aperture === 0 || mode === "radius" && aperture === 360;
  const focused = mode === "radius";
  let points = natural;
  let length = originalLength;
  let channel: ChanneledBarrier | undefined;

  if (!unrestricted && focused) {
    points = wardHexBoundary(cells, sides);
    length = points.length - 1;
  } else if (!unrestricted) {
    const originalLengthFeet = originalLength * FEET_PER_EDGE;
    const heightFeet = WARD_HEIGHT_FEET * (aperture / 30);
    const areaSquareFeet = originalLengthFeet * WARD_HEIGHT_FEET;
    const lengthFeet = areaSquareFeet / heightFeet;
    channel = { originalLengthFeet, heightFeet, lengthFeet, areaSquareFeet };
    length = lengthFeet / FEET_PER_EDGE;
    points = [[-length / 2, 0], [length / 2, 0]];
  }

  return { points, length, originalLength, channel, enclosedHexes: unrestricted || focused && length === originalLength ? hexCount : 0,
    sides: spread === 0 && (unrestricted || focused) ? sides : undefined,
    concentration: focused && length > 0 ? originalLength / length : 1 };
}
