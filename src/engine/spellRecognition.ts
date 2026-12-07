import { movementDistance } from "./elementalLaws";
import {inscriptionKey,type Inscription} from "./inscription";
import {combatProfile} from "./combat";
import type {PatternContext} from './spellPatterns';
export type Rule={label:string;key:string;value:string;op:'='|'>='|'<='|'>'};
export type RegisteredSpell={id:string;name:string;description:string;active:boolean;rules:Rule[];facts?:Rule[];source?:"dm"|"player";submissionId?:string;inscription?:Inscription};
export const SPELL_REGISTRY_KEY='euclidia.spellRegistry.v1';
export function loadRegistry():RegisteredSpell[]{try{return JSON.parse(localStorage.getItem(SPELL_REGISTRY_KEY)||'[]')}catch{return []}}
export function saveRegistry(items:RegisteredSpell[]){localStorage.setItem(SPELL_REGISTRY_KEY,JSON.stringify(items))}
export function facts(c:PatternContext):Record<string,string>{const f:Record<string,string>={elements:c.effects.map(e=>e.element).sort().join(' + '),connections:c.links.map(l=>`${c.effects[c.ids.indexOf(l.a.id)].element}${l.kind==='application'?' → ':' ↔ '}${c.effects[c.ids.indexOf(l.b.id)].element}`).sort().join(', '),family:c.family,angle:String(c.angle),duration:String(c.duration??0),origin:String(c.projection),travel:String(movementDistance(c.effects.filter(e=>e.element==='force').reduce((s,e)=>s+e.projection,0)))}; const combat=combatProfile(c); f.effect=c.effects.map(e=>e.element+":"+(e.element==="heat"?(e.intensity>=5?"Fire":e.intensity<=-5?"Freezing":e.nature):e.nature)).sort().join(" + "); f.damage=combat.type; f.condition=combat.condition; f["offensive power"]=String(combat.power); f["defensive power"]=String(combat.defense); f.area=c.effects.map(e=>e.area).sort((a,b)=>a-b).join(", "); for(const e of c.effects){if(c.effects.filter(x=>x.element===e.element).length===1){f[e.element+' intensity']=String(e.intensity);f[e.element+' energy']=String(e.energy)}}return f}
export function candidateRules(c:PatternContext):Rule[]{return Object.entries(facts(c)).map(([key,value])=>({key,label:key,value,op:'='}))}
export function recognizeSpell(c:PatternContext, inscription:Inscription){if(c.effects.some(e=>e.warnings.length))return undefined;const signature=inscriptionKey(inscription);const matches=loadRegistry().filter(p=>p.active&&p.inscription&&inscriptionKey(p.inscription)===signature);return matches.length===1?matches[0]:undefined}
