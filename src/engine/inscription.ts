import type {Stroke} from './runes';
export type Inscription={parts:{id:string;sigil:{diameter:number;strokes:Stroke[]}}[];links:{a:{id:string};b:{id:string};kind:string;stage?:number}[];family:string;time:number;angle:number};
function sigilKey(s:Inscription['parts'][number]['sigil']){
 const keys=Array.from({length:18},(_,k)=>{const a=k*Math.PI/9,c=Math.cos(a),d=Math.sin(a);const point=(p:{x:number;y:number})=>`${Math.round((p.x*c-p.y*d)*10000)},${Math.round((p.x*d+p.y*c)*10000)}`;return [...new Set(s.strokes.flatMap(line=>line.slice(1).map((p,i)=>[point(line[i]),point(p)].sort().join(':'))))].sort().join(';')});return JSON.stringify([s.diameter,keys.sort()[0]]);
}
export function legacyInscriptionKey(s:Inscription){const n=s.parts.length;if(!n)return '';const ring=n===7?6:n;const keys=s.parts.map(p=>sigilKey(p.sigil));return Array.from({length:ring},(_,k)=>{const order=Array.from({length:n},(_,i)=>i===6&&n===7?6:(i+k)%ring);const ids=order.map(i=>s.parts[i].id);return JSON.stringify([s.family,s.angle,s.time,order.map(i=>keys[i]),s.links.map(l=>[ids.indexOf(l.a.id),ids.indexOf(l.b.id),l.kind].join(':')).sort()])}).sort()[0];}

export const DEFAULT_CONNECTION_STAGE_LIMIT = 3;
export const MAX_CONNECTION_STAGE = 7;
export const connectionStage = (edge: { stage?: number }) => Math.max(1, edge.stage ?? 1);
export const orderedConnectionStages = (links: { stage?: number }[]) =>
  [...new Set(links.map(connectionStage))].sort((a, b) => a - b);

export function inscriptionKey(inscription: Inscription) {
  const { parts, links, family, angle, time } = inscription;
  if (!parts.length) return "";
  const keys = parts.map(part => sigilKey(part.sigil));
  const sorted = [...keys].sort();
  let best: string | undefined;

  function visit(order: number[], remaining: number[]) {
    if (!remaining.length) {
      const slots = new Map(order.map((index, slot) => [parts[index].id, slot]));
      const edges = links.flatMap(link => {
        const a = slots.get(link.a.id), b = slots.get(link.b.id);
        const stage = connectionStage(link);
        return link.kind === "synthesis" ? [`${a}:${b}:${stage}`, `${b}:${a}:${stage}`] : [`${a}:${b}:${stage}`];
      });
      const candidate = JSON.stringify([...new Set(edges)].sort());
      if (best === undefined || candidate < best) best = candidate;
      return;
    }
    for (const index of remaining) {
      if (keys[index] === sorted[order.length]) {
        visit([...order, index], remaining.filter(other => other !== index));
      }
    }
  }

  visit([], parts.map((_, index) => index));
  return JSON.stringify([family, angle, time, sorted, best]);
}
