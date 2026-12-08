import {sigilEquilibriumAnalysis} from "./equilibrium";
import {sigilInk} from "./ink";
import { elementalFamily, elementalIntensity, materialConcentration, materialOutput, runicEnergy, netSpread } from "./elementalLaws";
import { modifierSaturation } from "./saturation";
import { sigilFootprint, targetsMaterialByFootprint } from "./sigilFootprint";
import {thermalNature,psychicNature,airNature,lightNature,matterEffect,matterNature,matterProperties,runeCanGoNegative,elementalEnergy,elementalConstant,movementDistance,relativeElementArea,type ElementConstants} from "./elementalLaws";
import {thermalColor} from "./thermalColor";
import type { RecognitionResult } from './recognition';
import type { Stroke } from './runes';

export const durations = ['Instantaneous','1 round','2 rounds','3 rounds','5 rounds','1 minute','5 minutes','10 minutes','30 minutes','1 hour','4 hours','8 hours','24 hours'];
export function evaluate(result:RecognitionResult,_strokes:Stroke[],index:number,_diameter:number,_feet:number,aperture=0,affinityElement="",affinityMultiplier=1,elementConstants?:ElementConstants){
 const elements=result.matches.filter(m=>m.rune.category==='Element');
 const modifierCounts = new Map<string, number>();
 for (const { rune } of result.matches) {
   if (rune.category !== "Modifier") continue;
   const name = rune.name.trim().toLowerCase().replace(/^projection$/, "displacement");
   modifierCounts.set(name, (modifierCounts.get(name) ?? 0) + 1);
 }
 const count = (name: string) => modifierCounts.get(name) ?? 0;
 const isLight=elements.length===1&&elements[0].rune.name.trim().toLowerCase()==='light';
 const isHeat=elements.length===1&&['heat','fire'].includes(elements[0].rune.name.trim().toLowerCase());
 const delta = runicEnergy(count("amplify"), count("attenuate"));
 const rune = elements[0]?.rune;
 const tier = rune?.tier ?? "Fundamental";
 const intrinsicEnergy = tier === "Great" && typeof rune?.intrinsicEnergy === "number" &&
   Number.isFinite(rune.intrinsicEnergy) ? rune.intrinsicEnergy : 0;
 const unmodifiedFundamental = elements.length === 1 && tier === "Fundamental" && modifierCounts.size === 0;
 const element=isHeat?"heat":(elements[0]?.rune.name.trim().toLowerCase()??"").replace(/^(earth|materia)$/,"matter");
 const canGoNegative = elements[0] ? runeCanGoNegative(elements[0].rune) : false;

 const affinity=elements.length===1&&element!=="vitality"&&element===affinityElement.replace(/^(earth|materia)$/,"matter")?affinityMultiplier:1;
 const equilibriumScores=sigilEquilibriumAnalysis(result,_strokes);
 const localEquilibrium=equilibriumScores.multiplier;
 const equilibrium=localEquilibrium;
 const sigilEnergy = elements.length ? elementalEnergy(runicEnergy(count("amplify"), count("attenuate"), intrinsicEnergy), canGoNegative) * affinity : 0;
 const outputConstant = elementalConstant(element, elementConstants);
 const spread=netSpread(count("disperse"), count("condense"));
 const area=relativeElementArea(spread);
 const energy = targetsMaterialByFootprint(element) ? materialOutput(sigilEnergy, outputConstant, unmodifiedFundamental) : sigilEnergy * outputConstant;
 const intensity = targetsMaterialByFootprint(element) ? materialConcentration(energy, spread, sigilFootprint(spread, element).hexCount) : elementalIntensity(sigilEnergy, spread);
 const mass = element === "matter" ? Math.abs(energy) : undefined;
 const nature=isLight?lightNature(intensity):isHeat?thermalNature(intensity):element==='water'&&energy<0?'Drying':element==='psychic'?psychicNature(intensity):element==='air'?airNature(energy):element==='force'?'Directed Force':element==='ward'?'Ward':element==='matter'?(energy>0?matterNature(matterProperties({energy,area,mass,spread}).density):matterEffect(energy)):(elements[0]?.rune.name??'');
 const projection=count("displacement");
 const warnings:string[]=[];
 if(result.unrecognizedStrokeIndices.length)warnings.push('Invalid Geometry');
 const saturation = modifierSaturation(modifierCounts);
 if(!elements.length)warnings.push('No elemental manifestation recognized.');
 if(elements.length>1)warnings.push('Multiple elements are not yet supported.');
 const inkBreakdown=sigilInk(_strokes,warnings.length ? 1 : equilibrium);
 return {element,saturation,runeFamily:elementalFamily(element),tier,intrinsicEnergy,unmodifiedFundamental,netAmplification:delta,canGoNegative,sigilEnergy,outputConstant,affinity,equilibrium,localEquilibrium,equilibriumScores,ink:inkBreakdown.total,inkBreakdown,center:elements[0]?.center??null,radial:0,angle:null,energy,area,mass,spread,intensity,range:movementDistance(projection),projection,aperture,color:isHeat?thermalColor(intensity):isLight&&energy<0?'#B36BFF':isLight&&energy===0?'#888888':(elements[0]?.color??'#C9B47D'),nature,duration:durations[index]??durations[0],warnings};
}
