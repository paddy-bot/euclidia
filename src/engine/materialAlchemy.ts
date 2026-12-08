import type { ElementConstants } from "./elementalLaws";

export const matterSpectrum = [
  "Crystal", "Refined metal", "Metal", "Stone", "Clay", "Compacted earth", "Loose earth",
  "Gravelly soil", "Coarse sand", "Fine sand", "Silt", "Powder", "Fine dust",
] as const;
export type MatterIdentity = typeof matterSpectrum[number];

export const waterThresholds = [
  ["extremeIce", -2, "Extremely cold ice"], ["frozen", -1, "Completely frozen water"],
  ["partialIce", -.5, "Partially frozen water"], ["freeze", -.2, "Water reaches freezing point"],
  ["ambient", 0, "Ambient-temperature water"], ["warm", .4, "Warm water"],
  ["boil", .8, "Water reaches boiling point"], ["partialSteam", 3, "Partially vaporized water"],
  ["vaporized", 6, "Completely vaporized water"], ["superheat", 8, "Superheated steam"],
] as const;

export const balancingDefaults: ElementConstants = {
  ...Object.fromEntries(waterThresholds.map(([key, value]) => [`thermal.water.${key}`, value])),
  "thermal.Wood.char": 2, "thermal.Wood.ignite": 3, "thermal.Clay.harden": 4,
  "thermal.Metal.soft": 5, "thermal.Metal.melt": 8, "thermal.Stone.melt": 10, "thermal.Crystal.melt": 12,
  "force.distance": 5,
  "air.pressure": 1, "graph.maxEdges": 128,
  "temporal.applicationSeconds": 6,
};

export function balanceValue(key: string, settings?: ElementConstants) {
  return settings?.[key] ?? balancingDefaults[key];
}

export const WATER_POUNDS_PER_GALLON = 8.34;

export function forceMovement(intensity: number, target: "nonmaterial" | "material", mass?: number, settings?: ElementConstants) {
  const coefficient = balanceValue("force.distance", settings);
  const signed = Number.isFinite(intensity) ? intensity : 0;
  if (target === "nonmaterial") return { travel: coefficient * Math.abs(signed), coefficient };
  if (mass === undefined || !Number.isFinite(mass) || mass <= 0) return { coefficient };
  const specificForce = signed / mass;
  return { travel: coefficient * Math.abs(specificForce), specificForce, coefficient };
}

export function matterIdentity(spread: number): MatterIdentity | undefined {
  return matterSpectrum[spread + 6];
}

export function specificThermalInfluence(intensity: number, quantity: number) {
  return quantity === 0 ? undefined : intensity / Math.abs(quantity);
}

export function configuredWaterThresholds(settings?: ElementConstants) {
  const configured = waterThresholds.map(([key]) => balanceValue(`thermal.water.${key}`, settings));
  return configured.every((value, index) => index === 0 || value > configured[index - 1])
    ? configured : waterThresholds.map(([, value]) => value);
}

export function waterPhases(q: number, settings?: ElementConstants) {
  const thresholds = configuredWaterThresholds(settings);
  const [extreme, frozen, partialIce, freeze, , warm, boil, partialSteam, vaporized, superheat] = thresholds;
  const fraction = (value: number) => Math.max(0, Math.min(1, value));
  const ice = fraction((freeze - q) / (freeze - frozen));
  const steam = fraction((q - boil) / (vaporized - boil));
  const label = q <= extreme ? waterThresholds[0][2] : q <= frozen ? waterThresholds[1][2]
    : q <= partialIce || ice > 0 ? waterThresholds[2][2] : q <= freeze ? waterThresholds[3][2]
      : q >= superheat ? waterThresholds[9][2] : q >= vaporized ? waterThresholds[8][2]
        : q >= partialSteam || steam > 0 ? waterThresholds[7][2] : q >= boil ? waterThresholds[6][2]
          : q >= warm ? waterThresholds[5][2] : waterThresholds[4][2];
  return { ice, liquid: 1 - ice - steam, steam, label };
}

const materialThermalResponses: Record<string, readonly (readonly [string, string, boolean])[]> = {
  Wood: [["ignite", "Ignition possible under suitable conditions", false], ["char", "Charred wood", true]],
  Clay: [["harden", "Fired clay", true]],
  Metal: [["melt", "Molten metal", false], ["soft", "Softened metal", false]],
  Stone: [["melt", "Molten stone", false]],
  Crystal: [["melt", "Molten crystal", false]],
};

export function materialThermalResponse(material: string, q: number, settings?: ElementConstants) {
  const key = material === "Refined metal" ? "Metal" : material;
  const response = materialThermalResponses[key]?.find(([id]) => q >= balanceValue(`thermal.${key}.${id}`, settings));
  return response ? { label: response[1], permanent: response[2] } : undefined;
}

export function airProperties(quantity: number, spread: number) {
  const compression = Math.max(0, -spread);
  const label = quantity < 0 ? "Air removed" : quantity === 0 ? "No air change"
    : compression > 0 ? "Compressed air" : spread > 0 ? "Dispersed air" : "Created air";
  return { compression, label };
}
