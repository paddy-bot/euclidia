import { generateMatrixPoints } from "./geometry";
import type { RunePoint, Stroke } from "./runes";

const vertices = generateMatrixPoints(5);
const innerCircleCost = 12;
const outerCircleCost = 48;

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

export function spellRingInk(aperture: number, temporalIndex: number): number {
  const enclosingCircle = 54;
  const apertureInk = 3.5 * (aperture / 30);
  const temporalInk = 3 * 4.25 * temporalIndex;
  return enclosingCircle + apertureInk + temporalInk;
}

export function sigilInk(strokes: Stroke[], equilibrium = 1) {
  const lines = strokes.reduce((total, stroke) => total +
    stroke.slice(1).reduce((sum, b, index) => sum + connectionInk(stroke[index], b), 0), 0);
  const innerCircle = lines > 0 ? innerCircleCost : 0;
  const outerCircle = lines > 0 ? outerCircleCost : 0;
  const discountPercent = Math.max(0, Math.min(20, Math.round((equilibrium - 1) * 20)));
  const discount = lines * discountPercent / 100;
  return { lines, innerCircle, outerCircle, discount, discountPercent, total: lines + innerCircle + outerCircle - discount };
}
