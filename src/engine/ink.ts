import { generateMatrixPoints } from "./geometry";
import type { RunePoint, Stroke } from "./runes";
import type { Inscription } from "./inscription";
import { secondsIn, SECONDS_PER_ROUND, temporalLensStops } from "./temporal";
import { castingCircleLayout } from "./castingCircleLayout";

const vertices = generateMatrixPoints(5);
const innerCircleCost = Math.floor(2 * Math.PI * 1.5);
const outerCircleCost = Math.floor(2 * Math.PI * 3);
export const minimumSigilInk = innerCircleCost + outerCircleCost;

function vertexId(point: RunePoint): string | undefined {
  return vertices.find(vertex => Math.hypot(vertex.x - point.x, vertex.y - point.y) < 1e-5)?.id;
}

function modifierSteps(from: string, to: string): number {
  return Math.max(1, Math.abs(Number(from[1]) - Number(to[1])));
}

export function modifierConnectionInk(a: RunePoint, b: RunePoint): number {
  const from = vertexId(a);
  const to = vertexId(b);
  return from?.startsWith("m") && to?.startsWith("m") && from !== to ? modifierSteps(from, to) : 0;
}

function connectionInk(a: RunePoint, b: RunePoint): number {
  if (a.x === b.x && a.y === b.y) return 0;
  const from = vertexId(a);
  const to = vertexId(b);
  if (!from || !to) return 1;
  if (from.startsWith("m") && to.startsWith("m")) return modifierSteps(from, to);
  if (from.startsWith("e") && to.startsWith("e")) {
    const gap = Math.abs(Number(from.split(":")[1]) - Number(to.split(":")[1]));
    // A diameter takes two spokes through the center.
    return Math.min(gap, 6 - gap, 2);
  }
  return 1;
}

export type InkBalance = { durationMultiplier: number; inkCostDivisor: number };
export const DEFAULT_INK_BALANCE: InkBalance = { durationMultiplier: 20, inkCostDivisor: 10 };

export const fmtInk = (value: number) => value.toLocaleString("en-US", { maximumFractionDigits: 2 });

export function temporalInkCost(temporalIndex: number, multiplier = DEFAULT_INK_BALANCE.durationMultiplier) {
  const duration = temporalLensStops[temporalIndex]?.[1];
  const rounds = duration ? secondsIn(duration) / SECONDS_PER_ROUND : 0;
  return { rounds, cost: multiplier * Math.log10(1 + rounds) ** 2 };
}

export function spellRingInk(aperture: number, temporalIndex: number, multiplier?: number) {
  return 54 + 3.5 * (aperture / 30) + temporalInkCost(temporalIndex, multiplier).cost;
}

export function spellInkBreakdown(
  { parts, links, angle, time }: Inscription, sigilCosts: number[], balance: InkBalance = DEFAULT_INK_BALANCE,
) {
  const temporal = temporalInkCost(parts.length ? time : 0, balance.durationMultiplier);
  if (!parts.length) return { inscription: 0, temporal, total: 0 };
  const { route } = castingCircleLayout(parts);
  const ids = new Set(parts.map(part => part.id));
  const connectedPairs = new Set<string>();
  let connectionInk = 0;
  for (const { a, b } of links) {
    if (a.id === b.id || !ids.has(a.id) || !ids.has(b.id)) continue;
    const [first, second] = [a.id, b.id].sort();
    const pair = JSON.stringify([first, second]);
    if (connectedPairs.has(pair)) continue;
    connectedPairs.add(pair);
    connectionInk += (route({ id: a.id, target: b.id }, { id: b.id, target: a.id }).length + 8) / 100;
  }
  const inscription = spellRingInk(angle, 0) + connectionInk + sigilCosts.reduce((total, cost) => total + cost, 0);
  return { inscription, temporal, total: (inscription + temporal.cost) / balance.inkCostDivisor };
}

export function spellInk(drawing: Inscription, sigilCosts: number[], balance?: InkBalance) {
  return spellInkBreakdown(drawing, sigilCosts, balance).total;
}

export function sigilInk(strokes: Stroke[], equilibrium = 1) {
  const lines = strokes.reduce((total, stroke) => total +
    stroke.slice(1).reduce((sum, b, index) => sum + connectionInk(stroke[index], b), 0), 0);
  const innerCircle = lines > 0 ? innerCircleCost : 0;
  const outerCircle = lines > 0 ? outerCircleCost : 0;
  const discountPercent = Math.max(0, Math.min(20, Math.round((equilibrium - 1) * 20)));
  const subtotal = lines + innerCircle + outerCircle;
  const multiplier = 1 - discountPercent / 100;
  return { lines, innerCircle, outerCircle, discountPercent, multiplier, total: subtotal * multiplier };
}
