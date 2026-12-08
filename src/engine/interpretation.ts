import { resolveWaterInteractions, waterPropulsion } from "./spellResolution";
import {prismatic,type SpellEdge} from './spellPatterns';
import { manifestationInterpretation } from "./elementalLaws";
export type ElementEffect={element:string;runeFamily?: import("./elementalLaws").MagicalFamily;energy:number;sigilEnergy?:number;outputConstant?:number;unmodifiedFundamental?:boolean;area:number;intensity:number;projection:number;nature:string;warnings:string[];mass?:number;spread?:number;footprintHexCount?:number;
  material?: import("./materialAlchemy").MatterIdentity; balance?: import("./elementalLaws").ElementConstants};
export function connectedGroups(ids:string[],links:{a:{id:string};b:{id:string}}[]){
 const remaining=new Set(ids),groups:string[][]=[];
 while(remaining.size){const first=remaining.values().next().value!;remaining.delete(first);const group=[first];for(let i=0;i<group.length;i++)for(const l of links){const other=l.a.id===group[i]?l.b.id:l.b.id===group[i]?l.a.id:null;if(other&&remaining.delete(other))group.push(other);}groups.push(group);}return groups;
}
export function interpret(effects:ElementEffect[],ids:string[]=[],links:SpellEdge[]=[], water = resolveWaterInteractions({ effects, ids, links })){
 const results:{name:string;math:string}[]=[];const valid=effects.filter(e=>!e.warnings.length&&e.element&&e.energy!==0 &&
   manifestationInterpretation(e.element, e.sigilEnergy ?? e.energy) === "resolved");
 const add=(name:string,math:string)=>{if(!results.some(r=>r.name===name&&r.math===math))results.push({name,math});};
 const incoming=(target:ElementEffect,element:string)=>valid.filter(e=>e.element===element&&links.some(l=>l.a.id===ids[effects.indexOf(e)]&&l.b.id===ids[effects.indexOf(target)]));
 for(const event of water) if(event.kind==="thermal") {
   add(event.state, `Cumulative thermal intensity = ${event.heat}; q = ${event.heat / event.gallons}`);
 }
 for(let i=0;i<valid.length;i++)for(let j=i+1;j<valid.length;j++){
 const [a,b]=[valid[i],valid[j]].sort((a,b)=>a.element.localeCompare(b.element));if(a.element===b.element||[a,b].some(effect=>(effect.element==='air'&&effect.energy<=0)||(['water','matter'].includes(effect.element)&&effect.energy<0)))continue;
 const forward=links.some(l=>l.a.id===ids[effects.indexOf(a)]&&l.b.id===ids[effects.indexOf(b)]),reverse=links.some(l=>l.b.id===ids[effects.indexOf(a)]&&l.a.id===ids[effects.indexOf(b)]);if(!forward&&!reverse)continue;
 const x=a.energy,y=b.energy,key=a.element+'+'+b.element;let name='';const ratio=x/y,math=`${a.element} / ${b.element} = ${Number.isFinite(ratio)?ratio.toFixed(3):'undefined'}`;
 const force=a.element==='force'?a:b,forceOut=a.element==='force'?forward:reverse;
 switch(key){
 case 'heat+water':case 'heat+matter':case 'air+heat':break;
 case 'heat+light':name=y<0?'Thermal Darkness':x>=5?'Radiant Flame':x>0?'Radiant Heat':x<=-8?'Frigid Light':x<0?'Cool Light':'Light';break;
 case 'matter+water':{const p=y/(x+y);name=y===0?'Earth':x===0?'Water':p<.1?'Damp Earth':p<.3?'Saturated Earth':p<.65?'Mud':p<.9?'Slurry':'Muddy Water';break;}
 case 'air+water':{const density=b.intensity;name=density<.25?'Humidity':density<1?'Mist':density<3?'Fog':'Dense Fog';break;}
 case 'light+water':name=x<0?'Darkened Water':forward?'Refracted Light':'Illuminated Water';if(x>0&&incoming(b,'air').length)name='Scattered Light';break;
 case 'air+matter':{const d=b.intensity;name=d>=3?'Dense Dust Cloud':d>=1?'Dust Cloud':'Airborne Dust';break;}
 case 'light+matter':name=x<0?'Darkened Matter':forward?(a.intensity>=6?'Radiant Matter':'Luminous Matter'):'Illuminated Matter';break;
 case 'air+light':name=y<0?(b.intensity<=-3?'Atmospheric Darkness':'Dimmed Air'):b.intensity>=6?'Radiant Air':b.intensity>=3?'Luminous Air':'Atmospheric Glow';break;
 case 'force+heat':if(forceOut)name=force.intensity>=4?'Thermal Blast':'Directed Heat';break;
 case 'force+water':if(forceOut)name=waterPropulsion(force.intensity).name;break;
 case 'force+matter':if(forceOut)name=force.intensity>=4?'Matter Projectile':'Moving Matter';break;
 case 'air+force':if(forceOut)name='Directed Airflow';break;
 case 'force+light':if(forceOut)name=force.intensity>=4?'Focused Light Beam':'Directed Light';break;
 case 'heat+ward':name='Thermal Ward';break;
 case 'ward+water':name='Water Ward';break;
 case 'matter+ward':name='Reinforced Barrier';break;
 case 'air+ward':name='Wind Ward';break;
 case 'light+ward':name='Optical Ward';break;
 }
 if(name)add(name,math);
 }
 if(valid.some(m=>m.element==='matter'&&m.energy>0&&incoming(m,'water').some(w=>w.energy>0)&&incoming(m,'light').some(l=>l.energy>0)))add('Vegetation','Matter + Water + Light');
 if(prismatic({ids,effects,links,angle:0,family:'radial',projection:0}, water))add('Prismatic Light','Ice + positive Light');
 if(water.some(event=>event.kind==="propel"&&event.state==="Superheated steam"))add('Pressurized Steam','Steam + Force');
 return {results,ambiguous:effects.some(e=>e.warnings.length>0)||(!results.length&&valid.length>1)};
}
