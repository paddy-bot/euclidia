export const apertureModes = ["area", "radius"] as const;
export type ApertureConservation = typeof apertureModes[number];

export function apertureModeLabel(mode: ApertureConservation = "area") {
  return mode === "radius" ? "Focusing · Counterclockwise" : "Channeling · Clockwise";
}

export function apertureSweep(sweep: number, previousMode: ApertureConservation = "area") {
  const angle = Math.round(Math.min(360, Math.abs(sweep)) / 30) * 30;
  const mode = angle === 0 ? previousMode : sweep < 0 ? "radius" : "area";
  return { angle, mode } as const;
}


export function apertureChevronAngles(aperture: number, mode: ApertureConservation) {
  const direction = mode === "radius" ? -1 : 1;
  return Array.from({ length: Math.floor(Math.min(360, aperture) / 30) },
    (_, index) => direction * (index + 1) * 30);
}
