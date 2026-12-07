import type {Stroke} from './runes';
export type Inscription={parts:{id:string;sigil:{diameter:number;strokes:Stroke[]}}[];links:{a:{id:string};b:{id:string};kind:string}[];family:string;time:number;angle:number};
function sigilKey(s:Inscription['parts'][number]['sigil']){
 const keys=Array.from({length:18},(_,k)=>{const a=k*Math.PI/9,c=Math.cos(a),d=Math.sin(a);const point=(p:{x:number;y:number})=>`${Math.round((p.x*c-p.y*d)*10000)},${Math.round((p.x*d+p.y*c)*10000)}`;return [...new Set(s.strokes.flatMap(line=>line.slice(1).map((p,i)=>[point(line[i]),point(p)].sort().join(':'))))].sort().join(';')});return JSON.stringify([s.diameter,keys.sort()[0]]);
}
export function inscriptionKey(s:Inscription){const n=s.parts.length;if(!n)return '';const ring=n===7?6:n;const keys=s.parts.map(p=>sigilKey(p.sigil));return Array.from({length:ring},(_,k)=>{const order=Array.from({length:n},(_,i)=>i===6&&n===7?6:(i+k)%ring);const ids=order.map(i=>s.parts[i].id);return JSON.stringify([s.family,s.angle,s.time,order.map(i=>keys[i]),s.links.map(l=>[ids.indexOf(l.a.id),ids.indexOf(l.b.id),l.kind].join(':')).sort()])}).sort()[0];}
