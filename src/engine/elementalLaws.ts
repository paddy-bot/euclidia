import type {ElementEffect} from './interpretation';
import { targetsMaterialByFootprint } from "./sigilFootprint";
export type Threshold = readonly [name: string, minimum?: number, exclusive?: boolean];
export const iceRatio = -1;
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
    ["Psychic Damage", DIRECT_DAMAGE_THRESHOLD],
    ["Mental Influence", 0, true],
    ["No Psychic Effect"],
  ],
  water: [
    ["Superheated Steam",8],
    ["Boiling Water",5],
    ["Warm Water",0,true],
    ["Water",0],
    ["Cool Water",-0.5,true],
    ["Chilled Water",iceRatio,true],
    ["Ice",-8,true],
    ["Deep Freeze"],
  ],
  light: [
    ["Blinding Light",10],
    ["Intense Light",6],
    ["Bright Light",3],
    ["Light",1],
    ["Dim Light",0,true],
    ["Neutral",0],
    ["Shadow",-3,true],
    ["Darkness",-10,true],
    ["Complete Darkness"],
  ],
  matter: [
    ["Extremely Dense Matter",9],
    ["Very Dense Matter",7],
    ["Heavy Matter",5],
    ["Dense Matter",3],
    ["Ordinary Matter",1],
    ["Low-density Matter",0.5],
    ["Light Matter",0.25],
    ["Extremely Light Matter"],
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
export const psychicNature = (intensity: number) => thresholdName(Math.abs(intensity), thresholds.psychic);
export const thermalNature = (value: number) => thresholdName(value, thresholds.heat);
export const thermalEffect = (intensity: number) => ({
  nature: thermalNature(intensity),
  power: thermalPower(intensity),
  type: intensity < 0 ? "cold" : "fire",
});
export const waterNature = (value: number) => thresholdName(value, thresholds.water);
export const waterEffect = (gallons: number) =>
  gallons > 0 ? "Create Water" : gallons < 0 ? "Destroy Water" : "No Water Effect";
export const airNature = (value: number) => value > 0 ? "Create Air" : value < 0 ? "Destroy Air" : "No Air Effect";
export const airAmountLabel = (value: number) => `${value < 0 ? "Up to " : ""}${fmt(Math.abs(value))} ft³`;
export const airVolumeLabel = (value: number) => `${airAmountLabel(value)} of air ${value < 0 ? "removed" : "created"}`;
export const lightNature = (value: number) => thresholdName(value, thresholds.light);
export const matterEffect = (mass: number) => mass > 0 ? "Create Matter" : mass < 0 ? "Destroy Matter" : "No Matter Effect";
export const matterMassLabel = (mass: number) => `${mass < 0 ? "Up to " : ""}${fmt(Math.abs(mass))} lb`;
export const matterNature = (value: number) => thresholdName(value, thresholds.matter);
export function runicEnergy(amplify: number, attenuate: number, intrinsic = 0) {
  return intrinsic + (amplify - attenuate);
}

export const netSpread = (disperse: number, condense: number) => disperse - condense;

export function elementalEnergy(netAmplify: number, canGoNegative: boolean) {
  return canGoNegative ? netAmplify : Math.max(0, netAmplify);
}
export function runeCanGoNegative(rune: { name: string; canGoNegative?: boolean }) {
  const element = rune.name.trim().toLowerCase();
  if (["water", "matter", "earth", "materia", "air", "psychic"].includes(element)) return true;
  return rune.canGoNegative ?? ["heat", "fire", "light", "vitality", "air"].includes(element);
}

export const CORE_ELEMENTS = ["Heat", "Water", "Matter", "Air", "Light", "Force", "Ward", "Psychic", "Void", "Vitality"] as const;
const elementalFamilies = {
  heat: "Power", force: "Power", psychic: "Power",
  water: "Creation", matter: "Creation", air: "Creation",
  light: "Influence", void: "Influence", vitality: "Influence",
  ward: "Protection",
} as const satisfies Record<Lowercase<typeof CORE_ELEMENTS[number]>, string>;

export function elementalFamily(element: string) {
  return Object.hasOwn(elementalFamilies, element)
    ? elementalFamilies[element as keyof typeof elementalFamilies] : undefined;
}

export type ElementConstants = Readonly<Record<string, number>>;

export function elementalConstant(element: string, constants: ElementConstants = {}) {
  if (element === "ward") return 1;
  return constants[element] ?? (element === "vitality" ? 2 : targetsMaterialByFootprint(element) ? 3 : 1);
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
export function elementalBaseEnergy(element: string, netAmplify: number, canGoNegative = runeCanGoNegative({ name: element }), constants?: ElementConstants, unmodifiedFundamental = false) {
  const constant = elementalConstant(element, constants);
  const energy = elementalEnergy(netAmplify, canGoNegative);
  return targetsMaterialByFootprint(element.toLowerCase().replace(/^(earth|materia)$/, "matter")) ? materialOutput(energy, constant, unmodifiedFundamental) : energy * constant;
}

export function matterProperties(effect: Pick<ElementEffect, "energy" | "area" | "mass" | "spread">) {
  const mass = effect.mass ?? Math.max(0, effect.energy);
  const netCondense = Math.max(0, -(effect.spread ?? 0));
  const volume = netCondense > 0 ? 1 / (1 + netCondense) : Math.sqrt(effect.area) ** 3;
  const density = volume > 0 ? mass / volume : 0;
  // Neutral Matter has density 1 lb/ft³ and applies its Force intensity at full strength.
  const rawMultiplier = 2 / (1 + 1 / density);
  const impactMultiplier = Math.min(2, Math.max(0, Math.ceil(rawMultiplier * 20 - Number.EPSILON * 20) / 20));
  return { mass, volume, density, impactMultiplier };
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
export const wardDirectionCount = (aperture: number) => Math.ceil(aperture / 60);
export const wardDefensivePower = (energy: number, concentration = 1) =>
  Math.round(Math.max(0, energy) * concentration);
export const DISPLACEMENT_FEET = 5;
export const movementDistance = (runes: number) => Math.max(0, runes) * DISPLACEMENT_FEET;
export const originDistance = (effects: ElementEffect[]) =>
  movementDistance(effects.reduce((total, effect) => total + (effect.element === "force" ? 0 : effect.projection), 0));
export function elementalOutput(e:ElementEffect){if(e.warnings.length)return '';const n=e.energy,i=e.intensity;switch(e.element){case 'water':return waterVolumeLabel(n);case 'matter':{if(n<=0)return `${matterEffect(n)} · ${matterMassLabel(n)}`;const {mass,density}=matterProperties(e);return `${matterNature(density)} · ${fmt(mass)} lb`;}case 'air':return airVolumeLabel(n);case 'light':return `${lightNature(i)} · ${fmt(Math.abs(n)*100)} lumens ${n<0?'suppressed':'generated'}`;case 'force':return `${fmt(movementDistance(e.projection))} ft potential movement`;case 'vitality':return n===0?'Vitality':`${power(n)} Power${n<0?', Necrotic':''}`;case 'ward':return `${power(n)} Power`;case 'psychic':return Math.abs(i)>=DIRECT_DAMAGE_THRESHOLD?`${power(i)} Power · Psychic`:'Psychic';case 'heat':return `${thermalNature(i)}${thermalPower(i)>0?` · ${fmt(thermalPower(i))} Power · ${i<0?'Cold':'Fire'}`:''}`;default:return '';}}
