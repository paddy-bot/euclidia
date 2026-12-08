import type { RecognitionResult } from './recognition';
import type { Stroke } from './runes';
import { modifierConnectionInk } from './ink';
type Point={x:number;y:number};
const rotate=(p:Point,a:number)=>({x:p.x*Math.cos(a)-p.y*Math.sin(a),y:p.x*Math.sin(a)+p.y*Math.cos(a)});
function multiplier(balance:number,symmetry:number){return .5+1.5*(balance+symmetry)/2;}

const pointKey = (point: Point) => `${Math.round(point.x * 1e5)},${Math.round(point.y * 1e5)}`;
function connectionKey(a: Point, b: Point) {
  return [pointKey(a), pointKey(b)].sort().join(":");
}
type InkLine = { a: Point; b: Point; ink: number };

function inkSymmetry(lines: InkLine[], totalInk: number): number {
  function weights(transform: (point: Point) => Point) {
    const counts = new Map<string, number>();
    for (const { a, b, ink } of lines) {
      const key = connectionKey(transform(a), transform(b));
      counts.set(key, (counts.get(key) ?? 0) + ink);
    }
    return counts;
  }

  const original = weights(point => point);
  function overlap(transform: (point: Point) => Point) {
    let matchingInk = 0;
    for (const [key, ink] of weights(transform)) matchingInk += Math.min(ink, original.get(key) ?? 0);
    return matchingInk / totalInk;
  }

  let best = 0;
  for (let step = 0; step < 18; step++) {
    const rotation = step * Math.PI / 9;
    // Reflect across an axis at half this angle, or rotate by this angle.
    best = Math.max(best, overlap(({ x, y }) => rotate({ x, y: -y }, rotation)));
    if (step > 0) best = Math.max(best, overlap(point => rotate(point, rotation)));
    if (best === 1) break;
  }
  return best;
}

export function sigilEquilibriumAnalysis(result: RecognitionResult, strokes: Stroke[]) {
  const indices = new Set(result.matches
    .filter(match => match.rune.category === "Modifier")
    .flatMap(match => match.strokeIndices));

  const lines: InkLine[] = [];
  let xMoment = 0;
  let yMoment = 0;
  let totalMoment = 0;
  let totalInk = 0;
  for (const index of indices) {
    const stroke = strokes[index];
    for (let i = 1; i < stroke.length; i++) {
      const a = stroke[i - 1];
      const b = stroke[i];
      const ink = modifierConnectionInk(a, b);
      if (!ink) continue;
      const x = (a.x + b.x) / 2;
      const y = (a.y + b.y) / 2;
      lines.push({ a, b, ink });
      totalInk += ink;
      xMoment += x * ink;
      yMoment += y * ink;
      totalMoment += Math.hypot(x, y) * ink;
    }
  }
  if (!totalInk) return { multiplier: 1, score: 0, balance: null, symmetry: null, midpoint: null };

  const balance = totalMoment ? Math.max(0, 1 - Math.hypot(xMoment, yMoment) / totalMoment) : 1;
  const symmetry = inkSymmetry(lines, totalInk);
  const combined = .75 * balance + .25 * symmetry;
  const cap = balance >= .95 - 1e-9 && symmetry >= .95 - 1e-9 ? 40 : 39;
  const steps = Math.min(cap, Math.ceil(10 + 30 * combined - 1e-9));
  return { multiplier: steps / 20, score: combined, balance, symmetry,
    midpoint: { x: xMoment / totalInk, y: yMoment / totalInk } };
}

export function sigilEquilibrium(result: RecognitionResult, strokes: Stroke[]): number {
  return sigilEquilibriumAnalysis(result, strokes).multiplier;
}

export function spellEquilibrium(parts:{id:string;x:number;y:number;signature:string}[],links:{a:{id:string};b:{id:string}}[]){
 if(parts.length<2)return 1;
 const items=parts.map(p=>({...p,x:p.x-220,y:p.y-220}));const total=items.reduce((s,p)=>s+Math.hypot(p.x,p.y),0);const sum=items.reduce((s,p)=>({x:s.x+p.x,y:s.y+p.y}),{x:0,y:0});const balance=total?Math.max(0,1-Math.hypot(sum.x,sum.y)/total):1;
 let best=0;const n=parts.length===7?6:parts.length;
 for(let k=1;k<n;k++){const a=k*2*Math.PI/n;const map=new Map<string,string>();for(const p of items){const q=rotate(p,a);const match=items.find(t=>t.signature===p.signature&&Math.hypot(t.x-q.x,t.y-q.y)<.01);if(match)map.set(p.id,match.id);}const edges=links.filter(l=>links.some(t=>t.a.id===map.get(l.a.id)&&t.b.id===map.get(l.b.id))).length;best=Math.max(best,(map.size+edges)/(items.length+links.length));}
 return multiplier(balance,best);
}
