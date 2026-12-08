import { resolveRefractingCloak, resolveWaterInteractions } from "./spellResolution";
import {prismatic,type PatternContext} from './spellPatterns';
import {DIRECT_DAMAGE_THRESHOLD,thermalEffect,elementalIntensity,isSelfWard,matterProperties,movementDistance,wardDefensivePower,wardDirectionCount} from './elementalLaws';
import { creationConcentration, effectApertureConcentration, pooledManifestation, thermalManifestation } from './spellGeometry';
import { sigilFootprint } from './sigilFootprint';
export function resolveClash(attack:number,defense:number){const net=Math.max(0,attack)-Math.max(0,defense);return {net,remainingAttack:Math.max(0,net),remainingDefense:Math.max(0,-net),perfect:attack>0&&net===0};}
export function combatProfile(c:PatternContext,_name?:string, water = resolveWaterInteractions(c)){
 const empty={power:0,type:'',condition:'',defense:0,wardPower:0,wardIntensity:0,wardDirections:0,healing:0,mental:false,movement:0};if(c.effects.some(e=>e.warnings.length))return empty;
 const pooled = pooledManifestation(c.effects, c.ids, c.links);
 if(pooled) return combatProfile({ ...c, effects: [pooled], ids: [c.ids[0]], links: [] });
 if(resolveRefractingCloak(c, water))return {...empty,condition:'Invisible'};
 const es = c.effects.map(effect => creationConcentration(effect, c.angle, c.apertureConservation));
 const linked=(a:number,b:number)=>es[a].energy !== 0 && es[b].energy !== 0 && c.links.some(l=>l.a.id===c.ids[a]&&l.b.id===c.ids[b]);
 const conditions=new Set<string>(), damage=new Map<string,number>();let movement=0;
 const wards=es.filter(effect => effect.element==="ward" && effect.energy>0);
 const hasWardFootprint = wards.some(ward => (ward.footprintHexCount ?? sigilFootprint(ward.spread ?? 0, ward.element).hexCount) > 0);
 const wardDirections = wardDirectionCount(c.angle);
 const wardPower = wards.reduce((sum, ward) => sum + ward.energy, 0);
 const wardIntensity = wards.reduce((sum, ward) =>
   sum + ward.energy * effectApertureConcentration(ward, c.angle, c.apertureConservation), 0);
 const defense = wardDefensivePower(wardIntensity);
 const healing=es.reduce((sum,effect)=>sum+(effect.element==="vitality"?Math.max(0,effect.energy):0),0);
 const linkedMental=wards.some(ward => {
   const index=es.indexOf(ward);
   return es.some((effect,j)=>effect.element==="psychic"&&(linked(index,j)||linked(j,index)));
 });
 const mental=(travel: number) => linkedMental || (wards.length > 0 && !hasWardFootprint && isSelfWard(c.angle,c.projection,travel));
 const add=(type:string,p:number)=>{if(p>0)damage.set(type,(damage.get(type)||0)+p);};
 const thermal = (intensity: number) => {
   const result = thermalEffect(intensity);
   add(result.type, result.power);
 };
 if(prismatic(c, water)){const light=es.filter(e=>e.element==='light').reduce((s,e)=>s+Math.max(0,e.intensity),0);return {...empty,defense,wardPower,wardIntensity,wardDirections,mental:mental(0),condition:light>=1?'Blinded while exposed':'Harmless spectral illumination'};}
 es.forEach((e,j)=>{if(e.energy===0)return;const i=e.intensity;const neighbors=es.filter((_,k)=>linked(j,k)||linked(k,j));const psychic=neighbors.some(x=>x.element==='psychic');
 if(e.element==='vitality'){if(e.energy<0)add('necrotic',-e.energy);return;}
 if(e.element==='force'){const targets=es.filter((_,k)=>linked(j,k));if(!psychic&&(es.length===1||targets.length))movement+=movementDistance(e.projection);for(const t of targets){if(t.element==='water'){const jet=water.find(event=>event.kind==='propel'&&event.source===c.ids[j]&&event.target===c.ids[es.indexOf(t)]);if(jet?.kind==='propel')add('bludgeoning',jet.power);}if(t.element==='matter'&&t.energy>0&&i>=4)add('bludgeoning',i*matterProperties(t).impactMultiplier);if(t.element==='air'&&t.energy>0&&i>=3)add('thunder',i);if(t.element==='light'&&i>=4&&t.energy>0)add('radiant',Math.min(i,t.intensity));}return;}
 if(e.element==='psychic'){if(!neighbors.length&&Math.abs(i)>=DIRECT_DAMAGE_THRESHOLD)add('psychic',Math.abs(i));else if(neighbors.some(x=>x.element==='heat'&&Math.abs(x.intensity)>=DIRECT_DAMAGE_THRESHOLD))add('psychic',i);return;}
 if(psychic)return;
 if(e.element==='heat'){
   if (!es.some((t,k)=>linked(j,k)&&['water','matter','air','light','psychic','force'].includes(t.element))) {
     const result = thermalManifestation(e, c.angle, c.apertureConservation);
     add(result.type, result.power);
   }
   return;
 }
 const heatSources=es.filter((h,k)=>h.element==='heat'&&linked(k,j));
 const heat=heatSources.reduce((s,h)=>s+h.energy,0);
 const heatIntensity=elementalIntensity(heatSources.reduce((s,h)=>s+(h.sigilEnergy ?? h.energy),0),e.spread ?? 0);
 if(['water','matter','air'].includes(e.element)&&e.energy>0&&Math.abs(heat/e.energy)>=5)thermal(heatIntensity * effectApertureConcentration(e, c.angle, c.apertureConservation));
 if(e.element==='light'){if(heatIntensity>=5&&i>0)add('radiant',heatIntensity);else if(heatIntensity<=-5)thermal(heatIntensity * effectApertureConcentration(e, c.angle, c.apertureConservation));if(i>=10)conditions.add('Blinded');if(i<=-3)conditions.add('Obscured');}
 if(e.element==='air'&&neighbors.length>0){const speed=i*5;const earth=neighbors.some(x=>x.element==='matter'&&x.energy>0);if(earth&&speed>=30){add('slashing',i);conditions.add('Obscured');}else if(speed>=75)add('bludgeoning',i);if(speed>=50)conditions.add('Prone');if(speed>=30)conditions.add('Forced movement');if(neighbors.some(x=>x.element==='water')&&speed>=30)conditions.add('Obscured');}
 if(e.element==='matter'&&e.energy>0&&neighbors.some(x=>x.element==='water'))conditions.add('Potential difficult terrain');
 });
 const power=[...damage.values()].reduce((s,p)=>s+p,0);return {...empty,power,type:[...damage.keys()].join(' + '),defense,wardPower,wardIntensity,wardDirections,healing,mental:mental(movement),movement,condition:[...conditions].join('; ')};
}
