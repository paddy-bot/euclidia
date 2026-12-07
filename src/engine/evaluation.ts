import {sigilEquilibriumAnalysis} from "./equilibrium";
import {sigilInk} from "./ink";
import {thermalNature,airNature,lightNature,matterNature,matterProperties,matterWeight,movementDistance,waterVolume} from "./elementalLaws";
import {thermalColor} from "./thermalColor";
import type { RecognitionResult } from './recognition';
import type { Stroke } from './runes';

export const durations = ['Instantaneous','1 round','2 rounds','3 rounds','5 rounds','1 minute','5 minutes','10 minutes','30 minutes','1 hour','4 hours','8 hours','24 hours'];
export function evaluate(result:RecognitionResult,_strokes:Stroke[],index:number,_diameter:number,_feet:number,aperture=0,affinityElement="",affinityMultiplier=1){
 const elements=result.matches.filter(m=>m.rune.category==='Element');
 const count=(name:string)=>result.matches.filter(m=>m.rune.category==='Modifier'&&m.rune.name.toLowerCase()===name).length;
 const isLight=elements.length===1&&elements[0].rune.name.trim().toLowerCase()==='light';
 const isHeat=elements.length===1&&['heat','fire'].includes(elements[0].rune.name.trim().toLowerCase());
 const isPsychic=elements.length===1&&elements[0].rune.name.trim().toLowerCase()==='psychic';
 const delta=count("amplify")-count("attenuate");
 const element=isHeat?"heat":(elements[0]?.rune.name.trim().toLowerCase()??"").replace(/^(earth|materia)$/,"matter");
 const baseEnergy=elements.length?(isHeat?delta:element==="vitality"?2*delta:isLight?1+delta:isPsychic?Math.max(0,1+delta):element==="water"?waterVolume(delta):element==="air"?Math.max(0,1+2*delta):element==="matter"?(delta<0?2**delta:1+2*delta):element==="ward"?Math.max(0,1+delta):2**delta):0;

 const affinity=elements.length===1&&element!=="vitality"&&element===affinityElement.replace(/^(earth|materia)$/,"matter")?affinityMultiplier:1;
 const equilibriumScores=sigilEquilibriumAnalysis(result,_strokes);
 const localEquilibrium=equilibriumScores.multiplier;
 const equilibrium=localEquilibrium;
 const energy=baseEnergy*affinity;
 const spread=count('disperse')-count('condense');
 const radius=spread>=0?5*(1+spread):5*2**spread;
 const area=(radius/5)**2;
 const mass = element === "matter" ? matterWeight(delta) * affinity : undefined;
 const nature=isLight?lightNature(energy/area):isHeat?thermalNature(energy/area):element==='air'?airNature(5*energy/area):element==='force'?'Directed Force':element==='ward'?'Ward':element==='matter'?matterNature(matterProperties({energy,area,mass,spread}).density):(elements[0]?.rune.name??'');
 const projection=count('projection')+count('displacement');
 const warnings:string[]=[];
 if(result.unrecognizedStrokeIndices.length)warnings.push('Invalid Geometry');
 if(!elements.length)warnings.push('No elemental manifestation recognized.');
 if(elements.length>1)warnings.push('Multiple elements are not yet supported.');
 const inkBreakdown=sigilInk(_strokes,warnings.length ? 1 : equilibrium);
 return {element,baseEnergy,affinity,equilibrium,localEquilibrium,equilibriumScores,ink:inkBreakdown.total,inkBreakdown,center:elements[0]?.center??null,radial:0,angle:null,energy,area,mass,spread,intensity:energy/area,range:movementDistance(projection),projection,aperture,color:isHeat?thermalColor(energy/area):isLight&&energy<0?'#B36BFF':isLight&&energy===0?'#888888':(elements[0]?.color??'#C9B47D'),nature,duration:durations[index]??durations[0],warnings};
}
