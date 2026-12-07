import type { RecognitionResult } from './recognition';
import type { Stroke } from './runes';
import {getGridSpacing,getRingLayout} from './geometry';
type Point={x:number;y:number};
const rotate=(p:Point,a:number)=>({x:p.x*Math.cos(a)-p.y*Math.sin(a),y:p.x*Math.sin(a)+p.y*Math.cos(a)});
const key=(p:Point)=>`${Math.round(p.x*10000)},${Math.round(p.y*10000)}`;
function shape(strokes:Stroke[],a=0){return strokes.flatMap(s=>s.slice(1).map((p,i)=>[key(rotate(s[i],a)),key(rotate(p,a))].sort().join(':'))).sort().join(';');}
function multiplier(balance:number,symmetry:number){return .5+1.5*(balance+symmetry)/2;}
export function sigilEquilibrium(result:RecognitionResult,strokes:Stroke[]){
 const mods=result.matches.filter(m=>m.rune.category==='Modifier');
 if(!mods.length)return 1;
 const items=mods.map(m=>({id:m.rune.id,center:m.center,lines:m.strokeIndices.map(i=>strokes[i]).filter(Boolean)}));
 const sum=items.reduce((p,m)=>({x:p.x+m.center.x,y:p.y+m.center.y}),{x:0,y:0});
 const total=items.reduce((s,m)=>s+Math.hypot(m.center.x,m.center.y),0);
 const balance=total?Math.max(0,1-Math.hypot(sum.x,sum.y)/total):1;
 let best=0;
 for(let i=1;i<18;i++){const a=i*Math.PI/9;const remaining=items.map(m=>m.id+'|'+shape(m.lines));let matched=0;for(const m of items){const j=remaining.indexOf(m.id+'|'+shape(m.lines,a));if(j>=0){matched++;remaining.splice(j,1);}}best=Math.max(best,matched/items.length);}
 return best===1?2:multiplier(balance,best);
}
export function spellEquilibrium(parts:{id:string;x:number;y:number;signature:string}[],links:{a:{id:string};b:{id:string}}[]){
 if(parts.length<2)return 1;
 const items=parts.map(p=>({...p,x:p.x-220,y:p.y-220}));const total=items.reduce((s,p)=>s+Math.hypot(p.x,p.y),0);const sum=items.reduce((s,p)=>({x:s.x+p.x,y:s.y+p.y}),{x:0,y:0});const balance=total?Math.max(0,1-Math.hypot(sum.x,sum.y)/total):1;
 let best=0;const n=parts.length===7?6:parts.length;
 for(let k=1;k<n;k++){const a=k*2*Math.PI/n;const map=new Map<string,string>();for(const p of items){const q=rotate(p,a);const match=items.find(t=>t.signature===p.signature&&Math.hypot(t.x-q.x,t.y-q.y)<.01);if(match)map.set(p.id,match.id);}const edges=links.filter(l=>links.some(t=>t.a.id===map.get(l.a.id)&&t.b.id===map.get(l.b.id))).length;best=Math.max(best,(map.size+edges)/(items.length+links.length));}
 return multiplier(balance,best);
}
export function inkLength(strokes:Stroke[]){return strokes.reduce((sum,s)=>sum+s.slice(1).reduce((v,p,i)=>v+Math.hypot(p.x-s[i].x,p.y-s[i].y),0),0);}
// One ink unit = 100 canonical drawing units, independent of screen zoom.
export function sigilInk(strokes:Stroke[],diameter:number,time=0,aperture=0){if(!strokes.length)return 0;const b=getRingLayout(diameter).boundary;return (inkLength(strokes)*getGridSpacing(diameter)+2*Math.PI*(178+b*(aperture?aperture/360:1)+5*186*time/12))/100;}
export function embeddedInk(strokes:Stroke[],diameter:number,radius:number){return (inkLength(strokes)*getGridSpacing(diameter)*radius/178+2*Math.PI*radius*(1+getRingLayout(diameter).boundary/178))/100;}
