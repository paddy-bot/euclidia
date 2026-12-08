import { generateLegacyRuneTemplatePoints, generateMatrixPoints } from "./geometry";
import { recognizeRunes } from "./recognition";
import type { Rune, Stroke } from "./runes";
import type { RegisteredSpell } from "./spellRecognition";

type Drawing = { diameter: number; strokes: Stroke[]; temporalIndex?: number };
type RunePlacement = { runeId: string; angularShift: number; radialShift: number; strokeIndices: number[]; template: string };
type Binding = { placements: RunePlacement[]; complete: boolean; reason?: string };
export type SpellDependencies = { parts: Record<string, Binding>; complete: boolean; reason?: string };

export function bindSigil(drawing: Drawing, registry: Rune[]): Binding {
  const recognized = recognizeRunes(drawing.strokes, registry.map(rune => ({ ...rune, active: true })), drawing.temporalIndex ?? 0);
  const matchedAmbiguities = new Set(recognized.ambiguousRunes?.flat());
  const placements = recognized.matches.filter(match => !matchedAmbiguities.has(match.rune.name)).map(match => ({
    runeId: match.rune.id, strokeIndices: match.strokeIndices, template: JSON.stringify(match.rune.strokes),
    angularShift: Math.round(match.rotation * (match.rune.category === "Element" ? 6 : 36) / (2 * Math.PI)),
    radialShift: match.radialShift ?? 0,
  }));
  const complete = !!placements.length && !recognized.unrecognizedStrokeIndices.length && !matchedAmbiguities.size;
  return { placements, complete, ...(complete ? {} : { reason: matchedAmbiguities.size
    ? `Ambiguous rune geometry (${[...matchedAmbiguities].join(", ")}).`
    : "Some strokes could not be identified in the current rune registry." }) };
}

export function bindSpell(spell: RegisteredSpell, registry: Rune[]): SpellDependencies {
  if (!spell.inscription) return { parts: {}, complete: false, reason: "No saved inscription." };
  const parts = Object.fromEntries(spell.inscription.parts.map(part => [part.id, bindSigil(part.sigil, registry)]));
  return { parts, complete: Object.values(parts).every(part => part.complete) };
}

function coordinates(id: string, elemental: boolean) {
  if (id === "0,0") return { ring: 0, angle: 0 };
  const [radial, angular] = id.split(":");
  const ring = Number(radial.slice(1));
  return { ring, angle: elemental ? Number(angular) : 2 * Number(angular) + (ring - 1) % 2 };
}

function placedStrokes(rune: Rune, placement: RunePlacement, diameter: number): Stroke[] | undefined {
  const elemental = rune.category === "Element";
  const group = elemental ? "e" : "m";
  const period = elemental ? 6 : 36;
  const source = (elemental ? generateMatrixPoints(rune.diameter) : generateLegacyRuneTemplatePoints(rune.diameter))
    .filter(point => point.id.startsWith(group) || elemental && point.id === "0,0");
  const target = new Map(generateMatrixPoints(diameter)
    .filter(point => point.id.startsWith(group) || elemental && point.id === "0,0")
    .map(point => {
      const { ring, angle } = coordinates(point.id, elemental);
      return [`${ring}:${angle}`, { x: point.x, y: point.y }];
    }));
  const result: Stroke[] = [];
  for (const line of rune.strokes) {
    const next: Stroke = [];
    for (const point of line) {
      const origin = source.find(vertex => Math.hypot(vertex.x - point.x, vertex.y - point.y) < 1e-5);
      if (!origin) return undefined;
      const { ring, angle } = coordinates(origin.id, elemental);
      const destination = target.get(ring === 0 ? "0:0" :
        `${ring + placement.radialShift}:${(angle + placement.angularShift + period) % period}`);
      if (!destination) return undefined;
      next.push(destination);
    }
    result.push(next);
  }
  return result;
}

export function resolveBoundSigil<T extends Drawing>(drawing: T, binding: Binding, registry: Rune[]) {
  const byId = new Map(registry.map(rune => [rune.id, rune]));
  if (!binding.complete) return { drawing, reason: binding.reason ?? "Rune dependencies need review." };
  const replacements = new Map<number, Stroke[]>();
  const removed = new Set<number>();
  for (const placement of binding.placements) {
    const rune = byId.get(placement.runeId);
    if (!rune) return { drawing, reason: `Missing rune ID ${placement.runeId}.` };
    if (JSON.stringify(rune.strokes) === placement.template) continue;
    const strokes = placedStrokes(rune, placement, drawing.diameter);
    if (!strokes) return { drawing, reason: `Updated ${rune.name} no longer fits its saved placement.` };
    replacements.set(placement.strokeIndices[0], strokes);
    for (const index of placement.strokeIndices) removed.add(index);
  }
  if (!removed.size) return { drawing };
  const next = { ...drawing, strokes: drawing.strokes.flatMap((stroke, index) =>
    replacements.get(index) ?? (removed.has(index) ? [] : [stroke])) };
  const verified = bindSigil(next, registry);
  const identities = (item: Binding) => item.placements.map(placement => placement.runeId).sort().join("|");
  if (!verified.complete || identities(binding) !== identities(verified)) {
    return { drawing, reason: "Updated rune geometry overlaps or changes recognition in its saved placement." };
  }
  return { drawing: next };
}

export function resolveBoundSpell(spell: RegisteredSpell, dependencies: SpellDependencies, registry: Rune[]): RegisteredSpell {
  if (!spell.inscription || !dependencies.complete) {
    const reasons = [dependencies.reason, ...Object.values(dependencies.parts).map(part => part.reason)].filter(Boolean);
    return { ...spell, dependencyReview: [...new Set(reasons)].join(" ") || "Rune dependencies need review." };
  }
  const parts = spell.inscription.parts.map(part => {
    const result = resolveBoundSigil(part.sigil, dependencies.parts[part.id], registry);
    return { part: { ...part, sigil: result.drawing }, reason: result.reason };
  });
  const reason = parts.find(part => part.reason)?.reason;
  if (reason) return { ...spell, dependencyReview: reason };
  return { ...spell, inscription: { ...spell.inscription, parts: parts.map(({ part }) => part) } };
}
