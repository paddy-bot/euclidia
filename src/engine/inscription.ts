import type {Stroke} from './runes';
import type { TemporalMode } from "./temporal";
import type { ApertureConservation } from "./aperture";
export type Inscription={parts:{id:string;x?:number;y?:number;sigil:{diameter:number;strokes:Stroke[]}}[];links:{a:{id:string};b:{id:string};kind:string;stage?:number}[];family:string;time:number;angle:number;materialId?:string;apertureConservation?:ApertureConservation;temporalMode?:TemporalMode};
function sigilKey(s:Inscription['parts'][number]['sigil']){
 const keys=Array.from({length:18},(_,k)=>{const a=k*Math.PI/9,c=Math.cos(a),d=Math.sin(a);const point=(p:{x:number;y:number})=>`${Math.round((p.x*c-p.y*d)*10000)},${Math.round((p.x*d+p.y*c)*10000)}`;return [...new Set(s.strokes.flatMap(line=>line.slice(1).map((p,i)=>[point(line[i]),point(p)].sort().join(':'))))].sort().join(';')});return JSON.stringify([s.diameter,keys.sort()[0]]);
}
export function legacyInscriptionKey(s:Inscription){const n=s.parts.length;if(!n)return '';const ring=n===7?6:n;const keys=s.parts.map(p=>sigilKey(p.sigil));return Array.from({length:ring},(_,k)=>{const order=Array.from({length:n},(_,i)=>i===6&&n===7?6:(i+k)%ring);const ids=order.map(i=>s.parts[i].id);return JSON.stringify([s.family,s.angle,s.time,order.map(i=>keys[i]),s.links.map(l=>[ids.indexOf(l.a.id),ids.indexOf(l.b.id),l.kind].join(':')).sort()])}).sort()[0];}

export const DEFAULT_CONNECTION_STAGE_LIMIT = 3;
export const MAX_CONNECTION_STAGE = 7;
export const MAX_CIRCLE_SIGILS = 24;
export const connectionStage = (edge: { stage?: number }) => Math.max(1, edge.stage ?? 1);
export const orderedConnectionStages = (links: { stage?: number }[]) =>
  [...new Set(links.map(connectionStage))].sort((a, b) => a - b);

export function inscriptionKey(inscription: Inscription, legacySynthesis = false) {
  const { parts, links, family, angle, time } = inscription;
  if (!parts.length) return "";
  const keys = parts.map(part => sigilKey(part.sigil));
  const sorted = [...keys].sort();
  let best: string | undefined;

  function edgeSignature(order: number[]) {
    const slots = new Map(order.map((index, slot) => [parts[index].id, slot]));
    const edges = links.flatMap(link => {
      const a = slots.get(link.a.id), b = slots.get(link.b.id);
      const stage = connectionStage(link);
      if (link.kind !== "synthesis") return [`${a}:${b}:${stage}`];
      if (legacySynthesis) return [`${a}:${b}:${stage}`, `${b}:${a}:${stage}`];
      return [`s:${[a, b].sort().join(":")}:${stage}`];
    });
    return JSON.stringify([...new Set(edges)].sort());
  }

  function visit(order: number[], remaining: number[]) {
    if (!remaining.length) {
      const candidate = edgeSignature(order);
      if (best === undefined || candidate < best) best = candidate;
      return;
    }
    for (const index of remaining) {
      if (keys[index] === sorted[order.length]) {
        visit([...order, index], remaining.filter(other => other !== index));
      }
    }
  }

  const indices = parts.map((_, index) => index);
  if (parts.length <= 7) {
    visit([], indices);
  } else {
    // Large circles use the visible cyclic placement order to bound matching cost.
    for (const offset of indices) {
      const order = [...indices.slice(offset), ...indices.slice(0, offset)];
      // Include placement in the key so different rune orders cannot collide.
      const placement = JSON.stringify(order.map(index => keys[index]));
      const candidate = JSON.stringify([placement, edgeSignature(order)]);
      if (best === undefined || candidate < best) best = candidate;
    }
  }
  const key = [family, angle, time, sorted, best];
  if (inscription.apertureConservation === "radius") key.push("radius");
  if (time > 0 && inscription.temporalMode === "continuation") key.push("continuation");
  return JSON.stringify(key);
}


type DrawnConnection<Port> = { a: Port; b: Port; kind: "application" | "synthesis"; stage?: number };

export function drawConnection<Port extends { id: string }>(links: DrawnConnection<Port>[], source: Port, target: Port) {
  if (source.id === target.id || links.some(link =>
    (link.a.id === source.id && link.b.id === target.id) ||
    (link.a.id === target.id && link.b.id === source.id))) return links;
  return [...links, { a: source, b: target, kind: "synthesis" as const, stage: 1 }];
}

export function advanceConnection<Port>(link: DrawnConnection<Port>, stageLimit: number): DrawnConnection<Port> {
  const stage = connectionStage(link);
  if (link.kind === "synthesis") return { ...link, kind: "application", stage: 1 };
  return stage >= stageLimit ? { ...link, kind: "synthesis", stage: 1 } : { ...link, stage: stage + 1 };
}
