import type {ElementEffect} from './interpretation';
export const thermalNature=(i:number)=>i>=8?'Intense Fire':i>=5?'Fire':i>=3?'Hot':i>0?'Warm':i===0?'Comfortable':i>-3?'Cool':i>-5?'Chilled':i>-8?'Freezing':'Frigid';
export const waterNature=(r:number)=>r>=8?'Superheated Steam':r>=5?'Boiling Water':r>0?'Warm Water':r===0?'Water':r>-3?'Cool Water':r>-5?'Chilled Water':r>-8?'Ice':'Deep Freeze';
export const airNature=(mph:number)=>mph<5?'Gentle Airflow':mph<15?'Breeze':mph<30?'Wind':mph<50?'Gale':mph<75?'Storm':'Hurricane';
export const lightNature=(i:number)=>i>=10?'Blinding Light':i>=6?'Intense Light':i>=3?'Bright Light':i>=1?'Light':i>0?'Dim Light':i===0?'Neutral':i>-3?'Shadow':i>-10?'Darkness':'Complete Darkness';
export const matterNature=(density:number)=>density<.25?'Extremely Light Matter':density<.5?'Light Matter':density<1?'Low-density Matter':density<3?'Ordinary Matter':density<5?'Dense Matter':density<7?'Heavy Matter':density<9?'Very Dense Matter':'Extremely Dense Matter';
export const matterMass=(density:number)=>5*density;
export const thermalDice=(i:number)=>Math.abs(i)>=5?Math.floor(Math.abs(i)):0;
export const fmt=(n:number)=>Number(n.toPrecision(5)).toLocaleString('en-US');
const whole=(n:number)=>Math.round(n).toLocaleString("en-US");
const power=(n:number)=>whole(n===0?0:Math.max(1,Math.abs(n)));
export const isSelfWard=(aperture:number,origin:number,travel=0)=>aperture===0 && origin===0 && travel===0;
export const DISPLACEMENT_FEET = 15;
export const movementDistance = (runes: number) => Math.max(0, runes) * DISPLACEMENT_FEET;
export const originDistance = (effects: ElementEffect[]) =>
  movementDistance(effects.reduce((total, effect) => total + (effect.element === "force" ? 0 : effect.projection), 0));
export function elementalOutput(e:ElementEffect){if(e.warnings.length)return '';const n=e.energy,i=e.intensity;switch(e.element){case 'water':return `${fmt(n)} gal water`;case 'matter':return `${matterNature(n)} · ${fmt(matterMass(n))} lb · ${fmt(matterMass(n))} lb/ft³ (1 ft³ material)`;case 'air':return `${airNature(i*5)} · ${fmt(i*5)} mph wind${i*5>=75?` · ${power(i)} Power · Bludgeoning`:''}`;case 'light':return `${lightNature(i)} · ${fmt(Math.abs(n)*100)} lumens ${n<0?'suppressed':'generated'}`;case 'force':return `${fmt(movementDistance(e.projection))} ft potential movement`;case 'ward':return `${power(n)} Power`;case 'psychic':return i>0?`${power(i)} Power · Psychic`:'';case 'heat':return `${thermalNature(i)}${Math.abs(i)>=5?` · ${power(i)} Power · ${i<0?'Cold':'Fire'}`:''}`;default:return '';}}
