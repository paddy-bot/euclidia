import { temporalLensStops } from "./temporal";
import {sigilEquilibriumAnalysis} from "./equilibrium";
import {sigilInk} from "./ink";
import { canonicalElement, runeMagicalFamily, manifestationInterpretation, elementalIntensity, materialConcentration, materialOutput, runicEnergy, netSpread, defaultIntrinsicEnergy, lifeInfluence, spatialNature, temporalNature } from "./elementalLaws";
import { modifierSaturation } from "./saturation";
import { matterFootprintBudget, sigilFootprint, targetsMaterialByFootprint } from "./sigilFootprint";
import {thermalNature,waterEffect,psychicNature,lightNature,matterEffect,elementalConstant,movementDistance,relativeElementArea,type ElementConstants} from "./elementalLaws";
import { airProperties, matterIdentity } from "./materialAlchemy";
import {thermalColor} from "./thermalColor";
import type { RecognitionResult } from './recognition';
import type { Rune, Stroke } from './runes';

export const durations = temporalLensStops.map(([label]) => label);
export function evaluateRune(
 rune: Pick<Rune, "name" | "tier" | "intrinsicEnergy" | "magicalFamily" | "elementId"> | undefined,
 modifierCounts: ReadonlyMap<string, number>, affinityElement = "", affinityMultiplier = 1,
 elementConstants?: ElementConstants, runeCount = rune ? 1 : 0,
) {
 const count = (name: string) => modifierCounts.get(name) ?? 0;
 const element = rune ? canonicalElement(rune) : "";
 const isLight = runeCount === 1 && element === "light";
 const isHeat = runeCount === 1 && element === "heat";
 const counts = { amplify: count("amplify"), attenuate: count("attenuate"), condense: count("condense"), disperse: count("disperse") };
 const delta = runicEnergy(counts.amplify, counts.attenuate);
 const tier = element === "time" || element === "vitality" || element === "space" ? "Great" : rune?.tier ?? "Fundamental";
 const intrinsicEnergy = typeof rune?.intrinsicEnergy === "number" && Number.isFinite(rune.intrinsicEnergy)
   ? rune.intrinsicEnergy : defaultIntrinsicEnergy(element, tier);
 const unmodifiedFundamental = runeCount === 1 && tier === "Fundamental" && intrinsicEnergy === 0 && modifierCounts.size === 0;

 const affinity=runeCount === 1&&element!=="vitality"&&element===affinityElement.replace(/^(earth|materia)$/,"matter")?affinityMultiplier:1;
 const rawEnergy = runicEnergy(counts.amplify, counts.attenuate, intrinsicEnergy);
 const sigilEnergy = rune ? rawEnergy * affinity : 0;
 const outputConstant = elementalConstant(element, elementConstants);
 const spread=netSpread(count("disperse"), count("condense"));
 const area=relativeElementArea(spread);
 const energy = targetsMaterialByFootprint(element) ? materialOutput(rawEnergy, outputConstant, unmodifiedFundamental)
   : element === "force" || element === "vitality" || element === "space" ? sigilEnergy : sigilEnergy * outputConstant;
 const material = element === "matter" ? matterIdentity(spread) : undefined;
 const footprintHexCount = element === "matter" ? matterFootprintBudget(energy, spread) : undefined;
 const footprint = sigilFootprint(spread, element, footprintHexCount);
 const intensity = targetsMaterialByFootprint(element) ? materialConcentration(energy, spread, footprint.hexCount) : elementalIntensity(sigilEnergy, spread);
 const mass = element === "matter" ? Math.abs(energy) : undefined;
 const nature=isLight?lightNature(intensity):isHeat?thermalNature(intensity):element==='water'&&energy<0?'Drying':element==='psychic'?psychicNature(intensity):element==='air'?airProperties(energy, spread).label:element==='force'?'Directed Force':element==='ward'?'Ward':element==='matter'?(energy>0?material ?? "Matter outside the material spectrum":matterEffect(energy)):(rune?.name??'');
 const projection=count("displacement");
 const interpretationStatus = manifestationInterpretation(element, sigilEnergy);
 const descriptor = interpretationStatus === "undefined" ? "Undefined interpretation" : element === "water" ? waterEffect(energy)
   : element === "vitality" ? lifeInfluence(intensity, outputConstant).label
   : element === "space" ? spatialNature(intensity) : element === "time" ? temporalNature(intensity) : nature;
 return { element, runeFamily: rune ? runeMagicalFamily(rune) : undefined, tier, intrinsicEnergy, unmodifiedFundamental,
   counts, saturation: modifierSaturation(modifierCounts), rawEnergy, netAmplification: delta,
   interpretationStatus, sigilEnergy, outputConstant, affinity, energy, area, mass, spread, intensity, footprint,
   range: movementDistance(projection), projection, nature: interpretationStatus === "undefined" || ["vitality", "space", "time"].includes(element) ? descriptor : nature, descriptor, isHeat, isLight,
   material, footprintHexCount, balance: elementConstants };
}

export function evaluate(result:RecognitionResult,_strokes:Stroke[],index:number,_diameter:number,_feet:number,aperture=0,affinityElement="",affinityMultiplier=1,elementConstants?:ElementConstants){
 const elements=result.matches.filter(m=>m.rune.category==='Element');
 const modifierCounts = new Map<string, number>();
 for (const { rune } of result.matches) {
   if (rune.category !== "Modifier") continue;
   const name = rune.name.trim().toLowerCase().replace(/^projection$/, "displacement");
   modifierCounts.set(name, (modifierCounts.get(name) ?? 0) + 1);
 }
 const properties = evaluateRune(elements[0]?.rune, modifierCounts, affinityElement, affinityMultiplier, elementConstants, elements.length);
 const equilibriumScores = sigilEquilibriumAnalysis(result, _strokes);
 const equilibrium = equilibriumScores.multiplier;
 const { isHeat, isLight, intensity, energy } = properties;
 const warnings:string[]=[];
 if(result.unrecognizedStrokeIndices.length)warnings.push('Invalid Geometry');
 if(!elements.length)warnings.push('No elemental manifestation recognized.');
 if(elements.length>1)warnings.push('Multiple elements are not yet supported.');
 const inkBreakdown=sigilInk(_strokes,warnings.length ? 1 : equilibrium);
 return { ...properties, equilibrium, localEquilibrium: equilibrium, equilibriumScores, ink: inkBreakdown.total, inkBreakdown,
   center: elements[0]?.center ?? null, radial: 0, angle: null, aperture,
   color: isHeat ? thermalColor(intensity) : isLight && energy < 0 ? '#B36BFF'
     : isLight && energy === 0 ? '#888888' : elements[0]?.color ?? '#C9B37D',
   duration: durations[index] ?? durations[0], warnings };
}
