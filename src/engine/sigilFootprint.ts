export const matterFootprintBudget = (quantity: number, spread: number) => quantity !== 0 && spread <= 0 ? 1 : undefined;

export const targetsMaterialByFootprint = (element?: string) => element === "water" || element === "matter" || element === "air";

export function sigilFootprint(netSpread: number, element?: string, budget?: number) {
  const spread = element === "ward" || targetsMaterialByFootprint(element) || (["light", "vitality", "space", "time"].includes(element ?? "") && netSpread > 0)
    ? netSpread + 1 : netSpread;
  const radius = budget === undefined ? Math.max(0, spread - 1)
    : budget === 0 ? 0 : Math.ceil((Math.sqrt(12 * budget - 3) - 3) / 6);
  const hexCount = budget ?? (spread > 0 ? 1 + 3 * radius * (radius + 1) : 0);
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
