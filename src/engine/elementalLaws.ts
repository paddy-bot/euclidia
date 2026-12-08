import type {ElementEffect} from './interpretation';
import { targetsMaterialByFootprint } from "./sigilFootprint";
export type Threshold = readonly [name: string, minimum?: number, exclusive?: boolean];
export const DIRECT_DAMAGE_THRESHOLD = 5;
export const INTENSE_THERMAL_THRESHOLD = 30;

export function thermalPower(intensity: number) {
  const magnitude = Math.abs(intensity);
  if (magnitude < DIRECT_DAMAGE_THRESHOLD) return 0;
  return magnitude >= INTENSE_THERMAL_THRESHOLD ? 2 * magnitude : magnitude;
}
export const thresholds = {
  heat: [
    ["Intense Fire",INTENSE_THERMAL_THRESHOLD],
    ["Fire",5],
    ["Hot",3],
    ["Warm",0,true],
    ["Comfortable",0],
    ["Cool",-3,true],
    ["Chilled",-5,true],
    ["Freezing",-INTENSE_THERMAL_THRESHOLD,true],
    ["Frigid"],
  ],
  psychic: [
    ["Enchantment", 9], ["Charm", 6], ["Affinity", 3], ["Comfort", 0, true],
    ["Neutral", 0], ["Apprehension", -3, true], ["Unease", -6, true],
    ["Fear", -9, true], ["Terror"],
  ],
  light: [
    ["Brilliant Light",9],
    ["Intense Light",6],
    ["Bright Light",3],
    ["Dim Light",0,true],
    ["No illumination change",0],
    ["Dimming",-1,true],
    ["Darkness",-3,true],
    ["Magical Darkness"],
  ],
  waterPropulsion: [
    ["Pressurized Jet",8],
    ["Water Jet",3],
    ["Current"],
  ],
} satisfies Record<string, Threshold[]>;
export function thresholdName(value: number, bands: readonly Threshold[]) {
  return bands.find(([, minimum, exclusive]) => minimum !== undefined &&
    (exclusive ? value > minimum : value >= minimum))?.[0] ?? bands.at(-1)![0];
}
export const psychicNature = (intensity: number) => thresholdName(intensity, thresholds.psychic);
export const thermalNature = (value: number) => thresholdName(value, thresholds.heat);
export const thermalEffect = (intensity: number) => ({
  nature: thermalNature(intensity),
  power: thermalPower(intensity),
  type: intensity < 0 ? "cold" : "fire",
});
export const waterEffect = (gallons: number) =>
  gallons > 0 ? "Create Water" : gallons < 0 ? "Destroy Water" : "No Water Effect";
export const airNature = (value: number) => value > 0 ? "Create Air" : value < 0 ? "Destroy Air" : "No Air Effect";
export const airAmountLabel = (value: number) => `${value < 0 ? "Up to " : ""}${fmt(Math.abs(value))} ft³`;
export const airVolumeLabel = (value: number) => `${airAmountLabel(value)} of air ${value < 0 ? "removed" : "created"}`;
export const lightNature = (value: number) => thresholdName(value, thresholds.light);
export const matterEffect = (mass: number) => mass > 0 ? "Create Matter" : mass < 0 ? "Destroy Matter" : "No Matter Effect";
export const matterMassLabel = (mass: number) => `${mass < 0 ? "Up to " : ""}${fmt(Math.abs(mass))} lb`;
export function runicEnergy(amplify: number, attenuate: number, intrinsic = 0) {
  return intrinsic + (amplify - attenuate);
}

export const netSpread = (disperse: number, condense: number) => disperse - condense;

export function canonicalElement(rune: { name: string; elementId?: string }) {
  const name = rune.elementId ?? rune.name.trim().toLowerCase();
  if (name === "life") return "vitality";
  return name === "fire" || name === "entropy" ? "heat" : name === "earth" || name === "materia" ? "matter" : name;
}

export const CORE_ELEMENTS = ["Heat", "Water", "Matter", "Air", "Light", "Force", "Ward", "Psychic", "Space", "Life"] as const;
export type ElementId = Lowercase<typeof CORE_ELEMENTS[number]> | "time" | "void" | "vitality";
export const ELEMENT_IDS: readonly ElementId[] = [...CORE_ELEMENTS.map(name => name.toLowerCase() as Lowercase<typeof CORE_ELEMENTS[number]>), "time", "void", "vitality"];
export const MAGICAL_FAMILIES = ["Power", "Creation", "Influence", "Protection"] as const;
export type MagicalFamily = typeof MAGICAL_FAMILIES[number];
const elementalFamilies = {
  heat: "Power", force: "Power", psychic: "Influence",
  water: "Creation", matter: "Creation", air: "Creation",
  light: "Influence", life: "Influence", space: "Influence", void: "Influence", vitality: "Influence", time: "Influence",
  ward: "Protection",
} as const satisfies Record<ElementId, string>;

export function elementalFamily(element: string) {
  return Object.hasOwn(elementalFamilies, element)
    ? elementalFamilies[element as keyof typeof elementalFamilies] : undefined;
}

export function runeMagicalFamily(rune: { name: string; elementId?: string; magicalFamily?: MagicalFamily }) {
  return elementalFamily(canonicalElement(rune)) ?? rune.magicalFamily;
}

export function manifestationInterpretation(element: string, energy: number) {
  return energy < 0 && !["heat", "psychic", "water", "matter", "air", "light", "vitality", "space", "time"].includes(element)
    ? "undefined" : "resolved";
}

export type ElementConstants = Readonly<Record<string, number>>;

export function elementalConstant(element: string, constants: ElementConstants = {}) {
  if (element === "ward") return 1;
  if (element === "space") return constants["space.scale"] ?? 15;
  if (element === "time") return 1;
  return constants[element] ?? (element === "vitality" ? constants.life ?? 2 : targetsMaterialByFootprint(element) ? 3 : 1);
}

export const LIFE_INTRINSIC_ENERGY = 3;
export const SPACE_INTRINSIC_ENERGY = -3;
export const DEFAULT_PRIMORDIAL_GROWTH = 1 / 3;

export function defaultIntrinsicEnergy(element: string, tier: "Fundamental" | "Great") {
  return tier === "Fundamental" ? 0 : element === "space" ? SPACE_INTRINSIC_ENERGY
    : ["vitality", "time"].includes(element) ? 3 : 2;
}

export function spatialInfluence(intensity: number, coefficient: number, growth = DEFAULT_PRIMORDIAL_GROWTH) {
  const exponent = growth * Math.abs(intensity);
  const magnitude = exponent < 1 ? Math.expm1(Math.LN2 * exponent) : 2 ** exponent - 1;
  const alteration = intensity === 0 || coefficient === 0 ? 0 : coefficient * Math.sign(intensity) * magnitude;
  return { coefficient, growth, alteration: Number.isFinite(alteration) ? alteration : undefined };
}

export function temporalInfluence(intensity: number, growth = DEFAULT_PRIMORDIAL_GROWTH) {
  const rate = 2 ** (growth * intensity);
  return { growth, rate: Number.isFinite(rate) && rate > 0 ? rate : undefined };
}

export function temporalNature(intensity: number) {
  return intensity > 0 ? "Accelerated time" : intensity < 0 ? "Decelerated time" : "Normal passage of time";
}

export function spatialNature(intensity: number) {
  return intensity > 0 ? "Spatial expansion" : intensity < 0 ? "Spatial contraction" : "No spatial alteration";
}

export function lifeInfluence(intensity: number, coefficient: number) {
  const power = coefficient * Math.abs(intensity);
  const restorative = intensity > 0;
  return {
    power,
    restorative,
    label: restorative ? "Restorative biological influence" : intensity < 0
      ? "Deteriorating biological influence" : "No biological influence",
  };
}

export function forceLiftingCapacity(intensity: number, constants?: ElementConstants) {
  const coefficient = elementalConstant("force", constants);
  return { coefficient, weight: coefficient * Math.abs(intensity) };
}

export function elementDisplayName(element: string) {
  if (element === "heat" || element === "Heat") return "Entropy";
  if (element === "vitality" || element === "life") return "Life";
  return element ? element[0].toUpperCase() + element.slice(1) : "";
}

export function relativeElementArea(spread: number) {
  return spread < 0 ? 1 / Math.abs(spread) : Math.max(1, spread);
}

export function elementalIntensity(energy: number, spread: number) {
  if (energy === 0) return 0;
  if (spread < 0) return energy * Math.abs(spread);
  if (spread === 0) return energy;
  return energy / spread;
}

export const sigilPower = (intensity: number) => Math.round(Math.abs(intensity));

export function materialOutput(energy: number, constant: number, unmodifiedFundamental = false) {
  if (unmodifiedFundamental) return 1;
  return energy === 0 || constant === 0 ? 0 : energy * constant;
}

export function materialConcentration(amount: number, spread: number, hexCount: number) {
  if (hexCount > 0) return amount / hexCount;
  return amount * Math.max(1, -spread);
}
export function elementalBaseEnergy(element: string, netAmplify: number, constants?: ElementConstants, unmodifiedFundamental = false) {
  element = canonicalElement({ name: element });
  const constant = elementalConstant(element, constants);
  return targetsMaterialByFootprint(element) ? materialOutput(netAmplify, constant, unmodifiedFundamental)
    : element === "force" || element === "vitality" || element === "space" ? netAmplify : netAmplify * constant;
}

export function matterMass(effect: Pick<ElementEffect, "energy" | "mass">) {
  return effect.mass ?? Math.max(0, effect.energy);
}
export const fmt = (n: number) => n !== 0 && Math.abs(n) < 0.001
  ? n.toExponential(4)
  : n.toLocaleString('en-US', { maximumSignificantDigits: 5 });
export function waterVolumeLabel(gallons: number) {
  const amount = Math.abs(gallons);
  const volume = `${fmt(amount)} ${amount === 1 ? "gallon" : "gallons"} of water`;
  return gallons < 0 ? `Up to ${volume} destroyed` : `${volume} created`;
}
const whole=(n:number)=>Math.round(n).toLocaleString("en-US");
const power=(n:number)=>whole(n===0?0:Math.max(1,Math.abs(n)));
export const isSelfWard=(aperture:number,origin:number,travel=0)=>aperture===0 && origin===0 && travel===0;
export const wardDirectionCount = (aperture: number) => aperture <= 0 ? 6 : Math.min(6, Math.ceil(aperture / 60));
export const DISPLACEMENT_FEET = 5;
export const movementDistance = (runes: number) => Math.max(0, runes) * DISPLACEMENT_FEET;
export const originDistance = (effects: ElementEffect[]) =>
  movementDistance(effects.reduce((total, effect) => total + (effect.element === "force" ? 0 : effect.projection), 0));
export function elementalOutput(e:ElementEffect){if(e.warnings.length)return '';if(manifestationInterpretation(e.element, e.sigilEnergy ?? e.energy) === 'undefined')return 'Undefined interpretation';const n=e.energy,i=e.intensity;switch(e.element){case 'water':return waterVolumeLabel(n);case 'matter':{if(n<=0)return `${matterEffect(n)} · ${matterMassLabel(n)}`;return `${e.material ?? "Matter"} · ${fmt(matterMass(e))} lb`;}case 'air':return airVolumeLabel(n);case 'light':return lightNature(i);case 'force':return `${fmt(forceLiftingCapacity(i, e.balance).weight)} lb movable weight`;case 'vitality':return lifeInfluence(i, e.outputConstant ?? elementalConstant(e.element, e.balance)).label;case 'ward':return `${power(n)} Power`;case 'psychic':return psychicNature(i);case 'heat':return `${thermalNature(i)}${thermalPower(i)>0?` · ${fmt(thermalPower(i))} Power · ${i<0?'Cold':'Fire'}`:''}`;default:return '';}}
