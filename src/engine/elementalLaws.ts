import type {ElementEffect} from './interpretation';
export type Threshold = readonly [name: string, minimum?: number, exclusive?: boolean];
export const iceRatio = -1;
export const thresholds = {
  heat: [
    ["Intense Fire",8],
    ["Fire",5],
    ["Hot",3],
    ["Warm",0,true],
    ["Comfortable",0],
    ["Cool",-3,true],
    ["Chilled",-5,true],
    ["Freezing",-8,true],
    ["Frigid"],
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
  air: [
    ["Hurricane",75],
    ["Storm",50],
    ["Gale",30],
    ["Wind",15],
    ["Breeze",5],
    ["Gentle Airflow"],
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
export const thermalNature = (value: number) => thresholdName(value, thresholds.heat);
export const waterNature = (value: number) => thresholdName(value, thresholds.water);
export const airNature = (value: number) => thresholdName(value, thresholds.air);
export const lightNature = (value: number) => thresholdName(value, thresholds.light);
export const matterNature = (value: number) => thresholdName(value, thresholds.matter);
export const waterVolume = (netAmplify: number) => netAmplify === 0 ? 1 : Math.max(0, 5 * netAmplify);
export const matterWeight = (netAmplify: number) =>
  netAmplify > 0 ? 5 * netAmplify : 2 ** netAmplify;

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
export const thermalDice=(i:number)=>Math.abs(i)>=5?Math.floor(Math.abs(i)):0;
export const fmt = (n: number) => n !== 0 && Math.abs(n) < 0.001
  ? n.toExponential(4)
  : n.toLocaleString('en-US', { maximumSignificantDigits: 5 });
const whole=(n:number)=>Math.round(n).toLocaleString("en-US");
const power=(n:number)=>whole(n===0?0:Math.max(1,Math.abs(n)));
export const isSelfWard=(aperture:number,origin:number,travel=0)=>aperture===0 && origin===0 && travel===0;
export const DISPLACEMENT_FEET = 15;
export const movementDistance = (runes: number) => Math.max(0, runes) * DISPLACEMENT_FEET;
export const originDistance = (effects: ElementEffect[]) =>
  movementDistance(effects.reduce((total, effect) => total + (effect.element === "force" ? 0 : effect.projection), 0));
export function elementalOutput(e:ElementEffect){if(e.warnings.length)return '';const n=e.energy,i=e.intensity;switch(e.element){case 'water':return `${fmt(n)} gal water`;case 'matter':{const {mass,density}=matterProperties(e);return `${matterNature(density)} · ${fmt(mass)} lb`;}case 'air':return `${airNature(i*5)} · ${fmt(i*5)} mph wind${i*5>=75?` · ${power(i)} Power · Bludgeoning`:''}`;case 'light':return `${lightNature(i)} · ${fmt(Math.abs(n)*100)} lumens ${n<0?'suppressed':'generated'}`;case 'force':return `${fmt(movementDistance(e.projection))} ft potential movement`;case 'vitality':return n===0?'Vitality':`${power(n)} Power${n<0?', Necrotic':''}`;case 'ward':return `${power(n)} Power`;case 'psychic':return i>0?`${power(i)} Power · Psychic`:'';case 'heat':return `${thermalNature(i)}${Math.abs(i)>=5?` · ${power(i)} Power · ${i<0?'Cold':'Fire'}`:''}`;default:return '';}}
