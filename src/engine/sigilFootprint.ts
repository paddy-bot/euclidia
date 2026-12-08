export const targetsMaterialByFootprint = (element?: string) => element === "water" || element === "matter" || element === "air";

export function sigilFootprint(netSpread: number, element?: string) {
  const spread = element === "ward" || targetsMaterialByFootprint(element) ? netSpread + 1 : netSpread;
  const radius = Math.max(0, spread - 1);
  const hexCount = spread > 0 ? 1 + 3 * radius * (radius + 1) : 0;
  const hexLabel = hexCount === 1 ? "1 hex" : `${hexCount} hexes`;
  return {
    radius,
    hexCount,
    hexLabel,
    label: hexCount === 0 ? targetsMaterialByFootprint(element) ? "Touch" : "Caster only" : hexLabel,
  };
}

export function wardBarrierLabel(spread: number, displacement = 0) {
  const { hexCount, hexLabel } = sigilFootprint(spread, "ward");
  return hexCount === 0 ? displacement > 0 ? "Point" : "Self" : `Encloses ${hexLabel}`;
}
