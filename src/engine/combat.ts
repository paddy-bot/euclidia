import {prismatic,type PatternContext} from './spellPatterns';
import {wardCapacity,movementDistance} from './elementalLaws';
export function resolveClash(attack:number,defense:number){const net=Math.max(0,attack)-Math.max(0,defense);return {net,attackDice:Math.floor(Math.max(0,net)),remainingDefense:Math.max(0,-net),perfect:attack>0&&net===0};}
export function combatProfile(c:PatternContext,_name?:string){
 const empty={power:0,dice:0,type:'',condition:'',defense:0,mental:false,movement:0};if(c.effects.some(e=>e.warnings.length))return empty;
 const es=c.effects, linked=(a:number,b:number)=>c.links.some(l=>l.a.id===c.ids[a]&&l.b.id===c.ids[b]);
 const conditions=new Set<string>(), damage=new Map<string,number>();let defense=0,movement=0,mental=false;
 const add=(type:string,p:number)=>{if(p>0)damage.set(type,(damage.get(type)||0)+p);};
 const thermal=(i:number)=>{if(Math.abs(i)>=5)add(i<0?'cold':'fire',Math.abs(i));};
 if(prismatic(c)){const light=es.filter(e=>e.element==='light').reduce((s,e)=>s+Math.max(0,e.intensity),0);return {...empty,condition:light>=1?'Blinded while exposed':'Harmless spectral illumination'};}
 es.forEach((e,j)=>{const i=e.intensity;const neighbors=es.filter((_,k)=>linked(j,k)||linked(k,j));const psychic=neighbors.some(x=>x.element==='psychic');
 if(e.element==='force'){const targets=es.filter((_,k)=>linked(j,k));const ward=es.length===1||es.some((_,k)=>linked(k,j))||psychic;if(ward)defense+=wardCapacity(e.energy,c.angle);if(psychic)mental=true;if(!psychic&&(es.length===1||targets.length))movement+=movementDistance(e.projection);for(const t of targets){if(t.element==='water'&&i>=3)add('bludgeoning',i);if(t.element==='matter'&&i>=4)add('bludgeoning',i);if(t.element==='air'&&i>=3)add('thunder',i);if(t.element==='light'&&i>=4&&t.energy>0)add('radiant',Math.min(i,t.intensity));}return;}
 if(e.element==='psychic'){if(!neighbors.length)add('psychic',i);else if(neighbors.some(x=>x.element==='heat'&&Math.abs(x.intensity)>=5))add('psychic',i);return;}
 if(psychic)return;
 if(e.element==='heat'){if(!es.some((t,k)=>linked(j,k)&&['water','matter','air','light','psychic','force'].includes(t.element)))thermal(i);return;}
 const heat=es.filter((h,k)=>h.element==='heat'&&linked(k,j)).reduce((s,h)=>s+h.energy,0);
 if(['water','matter','air'].includes(e.element)&&e.energy>0&&Math.abs(heat/e.energy)>=5)thermal(heat/e.area);
 if(e.element==='light'){if(heat/e.area>=5&&i>0)add('radiant',heat/e.area);else if(heat/e.area<=-5)thermal(heat/e.area);if(i>=10)conditions.add('Blinded');if(i<=-3)conditions.add('Obscured');}
 if(e.element==='air'){const speed=i*5;const earth=neighbors.some(x=>x.element==='matter');if(earth&&speed>=30){add('slashing',i);conditions.add('Obscured');}else if(speed>=75)add('bludgeoning',i);if(speed>=50)conditions.add('Prone');if(speed>=30)conditions.add('Forced movement');if(neighbors.some(x=>x.element==='water')&&speed>=30)conditions.add('Obscured');}
 if(e.element==='matter'&&neighbors.some(x=>x.element==='water'))conditions.add('Potential difficult terrain');
 });
 const power=[...damage.values()].reduce((s,p)=>s+p,0);return {...empty,power,dice:Math.floor(power),type:[...damage.keys()].join(' + '),defense,mental,movement,condition:[...conditions].join('; ')};
}
